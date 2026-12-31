import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Modal, Pressable, Share, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import FlameIcon from './FlameIcon';
import { useAppTheme } from '../hooks/useAppTheme';
import { gradients, radii, shadowLg, spacing } from '../theme';

const VARIANT = {
  checkin: { icon: 'star-four-points', duration: 2800 },
  milestone: { icon: 'trophy', duration: 4200 },
};

/**
 * Big centered card shown on every check-in (progress + streak) and, more
 * emphatically, when a habit or goal's period target is actually hit. Auto-
 * dismisses so rapid successive check-ins (e.g. tapping +1 several times on
 * a count habit) never stack up requiring a manual close each time — Close
 * and Share are there for whoever wants to act sooner.
 */
export default function CheckInCelebration({ payload, onDismiss }) {
  const { colors, typography, effectiveMode } = useAppTheme();
  const styles = useMemo(() => makeStyles(colors, typography, effectiveMode), [colors, typography, effectiveMode]);
  const scale = useRef(new Animated.Value(0.9)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useEffect(() => {
    if (!payload) return undefined;

    scale.setValue(0.9);
    opacity.setValue(0);
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
      Animated.timing(scale, {
        toValue: 1,
        duration: 220,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
    ]).start();

    const { duration } = VARIANT[payload.variant] || VARIANT.checkin;
    const timer = setTimeout(() => close(), duration);
    return () => clearTimeout(timer);

    function close() {
      Animated.timing(opacity, { toValue: 0, duration: 160, useNativeDriver: true }).start(() => {
        if (dismissRef.current) dismissRef.current();
      });
    }
  }, [payload, scale, opacity]);

  if (!payload) return null;

  const { icon } = VARIANT[payload.variant] || VARIANT.checkin;
  const isMilestone = payload.variant === 'milestone';
  // Board 145: the richer layout (tiles, progress bar, Got it + Share) only
  // applies to buildCheckInCelebration/buildHabitMilestone's payloads —
  // buildStreakMilestone/buildAllDoneCelebration keep the older simple
  // headline/progressLine/streakLine + single Share button look unchanged.
  const isRich = Boolean(payload.rich);
  const iconGlyph = isRich ? (payload.iconGlyph === 'trophy' ? 'trophy' : 'check-bold') : icon;
  const iconColors = isRich ? gradients[payload.iconGradient] || gradients.safe : isMilestone ? gradients.warm : gradients.safe;

  const handleShare = () => {
    Share.share({ message: payload.shareText }).catch(() => {});
  };

  return (
    <Modal visible transparent animationType="none" onRequestClose={onDismiss}>
      <Pressable style={styles.backdrop} onPress={onDismiss}>
        <Animated.View
          style={[styles.cardWrap, { opacity, transform: [{ scale }] }]}
        >
          <Pressable style={styles.card} onPress={() => {}}>
            <Pressable
              style={styles.closeBtn}
              onPress={onDismiss}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <MaterialCommunityIcons name="close" size={18} color={colors.textMuted} />
            </Pressable>

            <LinearGradient
              colors={iconColors}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.iconCircle}
            >
              <MaterialCommunityIcons name={iconGlyph} size={30} color="#FFFFFF" />
            </LinearGradient>

            <Text style={styles.headline}>{payload.headline}</Text>

            {isRich ? (
              <>
                {payload.message ? <Text style={styles.line}>{payload.message}</Text> : null}

                {payload.tiles && payload.tiles.length ? (
                  <View style={styles.tileRow} testID="celebration-tiles">
                    {payload.tiles.map((tile) => (
                      <View key={tile.label} style={styles.tile}>
                        <Text style={styles.tileValue}>{tile.value} {tile.unit}</Text>
                        <Text style={styles.tileLabel}>{tile.label}</Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {payload.showBar && payload.bar ? (
                  <View style={styles.barBlock} testID="celebration-bar">
                    <View style={styles.barLabelRow}>
                      <Text style={styles.barDoneLabel}>{payload.bar.doneLabel}</Text>
                      <Text style={styles.barPercent}>{payload.bar.percent}%</Text>
                    </View>
                    <View style={styles.barTrack}>
                      <LinearGradient
                        colors={gradients.safe}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                        style={[styles.barFill, { width: `${payload.bar.percent}%` }]}
                      />
                    </View>
                    <View style={styles.barCaptionRow}>
                      <Text style={styles.barCaption}>{payload.bar.leftCaption}</Text>
                      <Text style={styles.barCaption}>{payload.bar.rightCaption}</Text>
                    </View>
                  </View>
                ) : null}

                <View style={styles.buttonRow}>
                  <Pressable
                    style={styles.gotItBtn}
                    onPress={onDismiss}
                    accessibilityRole="button"
                    accessibilityLabel="Got it"
                    testID="celebration-got-it"
                  >
                    <Text style={styles.gotItBtnText}>Got it</Text>
                  </Pressable>
                  <Pressable style={styles.shareBtnWrap} onPress={handleShare} accessibilityRole="button" accessibilityLabel="Share" testID="celebration-share">
                    <LinearGradient
                      colors={gradients.accent}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={styles.shareBtnRich}
                    >
                      <MaterialCommunityIcons name="share-variant-outline" size={16} color="#FFFFFF" />
                      <Text style={styles.shareBtnText}>Share</Text>
                    </LinearGradient>
                  </Pressable>
                </View>
              </>
            ) : (
              <>
                {payload.subhead ? <Text style={styles.subhead}>{payload.subhead}</Text> : null}
                {payload.progressLine ? <Text style={styles.line}>{payload.progressLine}</Text> : null}
                {payload.streakLine ? (
                  <View style={styles.streakRow}>
                    <FlameIcon width={16} height={16} streak={payload.streak} />
                    <Text style={styles.streakText}>{payload.streakLine}</Text>
                  </View>
                ) : null}
                <Pressable onPress={handleShare} accessibilityRole="button" accessibilityLabel="Share">
                  <LinearGradient
                    colors={gradients.accent}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={styles.shareBtn}
                  >
                    <MaterialCommunityIcons name="share-variant-outline" size={16} color="#FFFFFF" />
                    <Text style={styles.shareBtnText}>Share</Text>
                  </LinearGradient>
                </Pressable>
              </>
            )}
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

function makeStyles(colors, typography, effectiveMode) {
  return StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: colors.backdrop,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  cardWrap: {
    width: '100%',
    maxWidth: 340,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg + 6,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.xl + spacing.sm,
    alignItems: 'center',
    ...shadowLg,
  },
  closeBtn: {
    position: 'absolute',
    top: spacing.md,
    right: spacing.md,
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    overflow: 'hidden',
  },
  headline: {
    ...typography.screenTitle,
    fontSize: 22,
    textAlign: 'center',
  },
  subhead: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
    marginTop: 2,
    textAlign: 'center',
  },
  line: {
    ...typography.body,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  streakRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  streakText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  shareBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: radii.pill,
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 2,
    marginTop: spacing.lg,
    overflow: 'hidden',
  },
    shareBtnText: {
      color: '#FFFFFF',
      fontWeight: '700',
      fontSize: 14,
    },
    tileRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginTop: spacing.md,
      width: '100%',
    },
    tile: {
      flex: 1,
      backgroundColor: colors.background,
      borderRadius: radii.md,
      paddingVertical: spacing.sm,
      alignItems: 'center',
    },
    tileValue: {
      fontSize: 16,
      fontWeight: '800',
      color: colors.textPrimary,
    },
    tileLabel: {
      fontSize: 12,
      color: colors.textMuted,
      marginTop: 2,
    },
    barBlock: {
      width: '100%',
      marginTop: spacing.md,
    },
    barLabelRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    barDoneLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textPrimary,
    },
    barPercent: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textSecondary,
    },
    barTrack: {
      height: 6,
      borderRadius: radii.pill,
      backgroundColor: colors.ringTrack,
      overflow: 'hidden',
      marginTop: spacing.xs,
    },
    barFill: {
      height: '100%',
      borderRadius: radii.pill,
    },
    barCaptionRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginTop: 4,
    },
    barCaption: {
      fontSize: 11,
      color: colors.textMuted,
    },
    buttonRow: {
      flexDirection: 'row',
      gap: spacing.sm,
      marginTop: spacing.lg,
      width: '100%',
    },
    gotItBtn: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radii.pill,
      paddingVertical: spacing.sm + 2,
      backgroundColor: colors.warning,
    },
    gotItBtnText: {
      color: effectiveMode === 'dark' ? '#1B1608' : '#FFFFFF',
      fontWeight: '700',
      fontSize: 14,
    },
    shareBtnWrap: {
      flex: 1,
    },
    shareBtnRich: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xs,
      borderRadius: radii.pill,
      paddingVertical: spacing.sm + 2,
      overflow: 'hidden',
    },
  });
}
