import React from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import GradientIcon from './GradientIcon';
import { useAppTheme } from '../hooks/useAppTheme';
import { fonts, iconHues } from '../theme';

/**
 * Bottom sheet for the two cap notices (design-review boards 52 and 55): a
 * crown tile, a title, a few lines of copy, an amber primary button and a
 * plain text secondary. The skyline stays visible (dimmed) above it.
 * Dismissing by tapping outside/back-button defaults to the secondary
 * action, so a swipe-away never leaves a notice half-handled — but when the
 * secondary button does more than dismiss (e.g. the top-out announcement's
 * "Change cap" also opens the Edit Tower form), pass `onDismiss` to give
 * tap-outside its own plain-dismiss behavior instead of also opening that
 * form, same as every other sheet in the app does for tap-outside.
 */
export default function TopOutNoticeSheet({
  visible,
  title,
  body,
  primaryLabel,
  secondaryLabel,
  onPrimary,
  onSecondary,
  onDismiss,
  busy,
  theme,
  testID,
}) {
  const { effectiveMode } = useAppTheme();
  const hues = iconHues[effectiveMode];
  const dismiss = onDismiss || onSecondary;
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={dismiss}>
      <Pressable style={styles.backdrop} onPress={dismiss} testID={`${testID}-backdrop`}>
        <Pressable style={[styles.sheet, { backgroundColor: theme.surfaceHigh }]} onPress={() => {}} testID={testID}>
          <View style={[styles.handle, { backgroundColor: theme.muted }]} />
          <View style={[styles.iconTile, { backgroundColor: `${theme.amber}26` }]}>
            <GradientIcon name="crown" size={30} hue={hues.amber} />
          </View>
          <Text style={[styles.title, { color: theme.text }]}>{title}</Text>
          <Text style={[styles.body, { color: theme.muted }]}>{body}</Text>

          <Pressable
            onPress={onPrimary}
            disabled={busy}
            style={[styles.primary, { backgroundColor: theme.amber, opacity: busy ? 0.6 : 1 }]}
            testID={`${testID}-primary`}
            accessibilityRole="button"
          >
            <Text style={styles.primaryText}>{primaryLabel}</Text>
          </Pressable>
          <Pressable
            onPress={onSecondary}
            disabled={busy}
            style={styles.secondary}
            testID={`${testID}-secondary`}
            accessibilityRole="button"
          >
            <Text style={[styles.secondaryText, { color: theme.text }]}>{secondaryLabel}</Text>
          </Pressable>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(4, 7, 18, 0.55)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 12, paddingBottom: 28 },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, marginBottom: 20 },
  iconTile: { width: 52, height: 52, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  title: { fontFamily: fonts.extraBold, fontSize: 26, lineHeight: 32 },
  body: { fontFamily: fonts.regular, fontSize: 17, lineHeight: 26, marginTop: 10, marginBottom: 22 },
  primary: { minHeight: 56, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  primaryText: { fontFamily: fonts.bold, fontSize: 18, color: '#1A1300' },
  secondary: { minHeight: 52, alignItems: 'center', justifyContent: 'center', marginTop: 6 },
  secondaryText: { fontFamily: fonts.bold, fontSize: 17 },
});
