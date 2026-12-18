import React, { useMemo } from 'react';
import { Dimensions, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';
import { useOnboardingTour } from '../hooks/useOnboardingTour';
import TourIllustration from './TourIllustration';
import { fonts, spacing } from '../theme';

const HEADER_HEIGHT = 64;
const TEXT_HEIGHT = 96;
const FOOTER_HEIGHT = 84;
const CARD_HEIGHT = 628;
const SIDE_MARGIN = 20;
const MIN_PICTURE_HEIGHT = 140;
const MAX_CARD_WIDTH = 420;

// Board 129 (owner-approved 2026-12-18): a single centered popup replaces
// the old spotlight-cutout tour entirely — no real UI element is
// highlighted anymore. Exact colours/metrics ported from
// design/skyline/source/tour129.html, not theme.js tokens, since this is a
// one-off surface the board specifies independently (same convention as
// FloatingTabBar's board-101/102 colours).
const COLORS = {
  dark: {
    surface: '#161B21',
    text: '#F2F4F6',
    muted: '#A3ADB8',
    amber: '#F2C14E',
    border: '#2F3944',
    dot: '#3A4552',
    nextText: '#1B1608',
    backdrop: 'rgba(7,9,12,0.74)',
  },
  light: {
    surface: '#FFFFFF',
    text: '#15202B',
    muted: '#5B6B7A',
    amber: '#B45309',
    border: '#C5D0DC',
    dot: '#C5D0DC',
    nextText: '#FFFFFF',
    backdrop: 'rgba(21,32,43,0.5)',
  },
};

/**
 * Onboarding tour: one centered modal dialog (board 129), mounted once at
 * the app root (see App.js) — unlike the old per-scope TourHighlight, there
 * is only ever one of these now since nothing it shows depends on which
 * screen is behind it.
 */
export default function TourHighlight() {
  const { effectiveMode } = useAppTheme();
  const colors = COLORS[effectiveMode] || COLORS.dark;
  const insets = useSafeAreaInsets();
  const { active, currentStep, stepIndex, totalSteps, next, back, skip } = useOnboardingTour();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  if (!active || !currentStep) return null;

  const { height: winH, width: winW } = Dimensions.get('window');
  const cardWidth = Math.min(winW - SIDE_MARGIN * 2, MAX_CARD_WIDTH);
  const availableHeight = winH - insets.top - insets.bottom - SIDE_MARGIN * 2;
  const cardHeight = Math.min(CARD_HEIGHT, availableHeight);
  const fixedChrome = HEADER_HEIGHT + TEXT_HEIGHT + FOOTER_HEIGHT;
  const pictureHeight = Math.max(MIN_PICTURE_HEIGHT, cardHeight - fixedChrome);

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === totalSteps - 1;

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={skip}>
      <View style={[styles.backdrop, StyleSheet.absoluteFillObject]}>
        <View style={[styles.card, { width: cardWidth, height: cardHeight }]} testID="tour-card">
          <View style={styles.header}>
            <Text style={styles.eyebrow}>{currentStep.eyebrow}</Text>
            <Pressable
              onPress={skip}
              hitSlop={4}
              style={styles.closeBtn}
              testID="tour-close"
              accessibilityRole="button"
              accessibilityLabel="Close tour"
            >
              <MaterialCommunityIcons name="close" size={24} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.content}>
            <View style={[styles.picture, { height: pictureHeight }]}>
              <TourIllustration picture={currentStep.picture} mode={effectiveMode} />
            </View>
            <View style={styles.textBlock}>
              <Text
                style={styles.title}
                accessibilityRole="header"
                accessibilityLabel={`Step ${stepIndex + 1} of ${totalSteps}: ${currentStep.title}`}
              >
                {currentStep.title}
              </Text>
              <Text style={styles.body}>{currentStep.body}</Text>
            </View>
          </View>

          <View style={styles.footer}>
            <Pressable
              onPress={back}
              disabled={isFirst}
              hitSlop={4}
              style={[styles.previousBtn, isFirst && styles.previousBtnDisabled]}
              testID="tour-previous"
              accessibilityRole="button"
              accessibilityLabel="Previous"
              accessibilityState={{ disabled: isFirst }}
            >
              <Text style={styles.previousText}>Previous</Text>
            </Pressable>

            <View style={styles.dotsRow} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {Array.from({ length: totalSteps }).map((_, i) => (
                <View key={i} style={[styles.dot, i === stepIndex && styles.dotActive]} />
              ))}
            </View>

            <Pressable
              onPress={next}
              hitSlop={4}
              testID="tour-next"
              accessibilityRole="button"
              accessibilityLabel={isLast ? 'Done' : 'Next'}
            >
              <View style={styles.nextBtn}>
                <Text style={styles.nextBtnText}>{isLast ? 'Done' : 'Next'}</Text>
              </View>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

function makeStyles(colors) {
  return StyleSheet.create({
    backdrop: {
      backgroundColor: colors.backdrop,
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.lg,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 28,
      overflow: 'hidden',
      shadowColor: '#000',
      shadowOpacity: 0.45,
      shadowRadius: 60,
      shadowOffset: { width: 0, height: 20 },
      elevation: 14,
    },
    header: {
      height: HEADER_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingLeft: 24,
      paddingRight: 8,
    },
    eyebrow: {
      fontFamily: fonts.extraBold,
      fontSize: 13,
      letterSpacing: 0.9,
      color: colors.amber,
    },
    closeBtn: {
      width: 48,
      height: 48,
      borderRadius: 24,
      alignItems: 'center',
      justifyContent: 'center',
    },
    content: {
      flex: 1,
      paddingHorizontal: 16,
    },
    picture: {
      borderRadius: 20,
      overflow: 'hidden',
    },
    textBlock: {
      height: TEXT_HEIGHT,
      paddingTop: 10,
      paddingHorizontal: 8,
    },
    title: {
      fontFamily: fonts.extraBold,
      fontSize: 20,
      lineHeight: 24,
      color: colors.text,
    },
    body: {
      fontFamily: fonts.regular,
      fontSize: 14,
      lineHeight: 19,
      color: colors.muted,
      marginTop: 4,
    },
    footer: {
      height: FOOTER_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 16,
    },
    previousBtn: {
      height: 48,
      minWidth: 104,
      borderRadius: 24,
      borderWidth: 1.5,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.md,
    },
    previousBtnDisabled: { opacity: 0.38 },
    previousText: {
      fontFamily: fonts.bold,
      fontSize: 16,
      color: colors.text,
    },
    dotsRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
    dot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.dot,
    },
    dotActive: {
      backgroundColor: colors.amber,
      width: 24,
    },
    nextBtn: {
      height: 48,
      minWidth: 104,
      borderRadius: 24,
      backgroundColor: colors.amber,
      alignItems: 'center',
      justifyContent: 'center',
      paddingHorizontal: spacing.md,
    },
    nextBtnText: {
      fontFamily: fonts.extraBold,
      fontSize: 16,
      color: colors.nextText,
    },
  });
}
