import React from 'react';
import { ActivityIndicator, AccessibilityInfo, Pressable, StyleSheet, Text, View } from 'react-native';
import GradientIcon from './GradientIcon';
import { fonts, iconHues, radii, spacing } from '../theme';

/**
 * Board 117 (owner-approved via design-review, 2026-12-08): shown in place
 * of the list/scene — never alongside the real first-run state — whenever
 * the habits load failed and there's genuinely nothing cached to show
 * (SkylineScreen.js's loadFailed). One shared card for both the Daily and
 * Weekly & Monthly tabs, since the underlying condition is the same
 * screen-level state either way.
 */
export default function LoadFailedCard({ theme, mode, retrying, onRetry, testID }) {
  const hues = iconHues[mode];
  React.useEffect(() => {
    AccessibilityInfo.announceForAccessibility?.("Couldn't load your skyline.");
  }, []);

  return (
    <View style={[styles.card, { backgroundColor: theme.surfaceLow }]} testID={testID} accessible accessibilityLabel="Couldn't load your skyline. Your towers are safe, we just couldn't reach them.">
      <View style={[styles.iconCircle, { backgroundColor: mode === 'light' ? '#FBEBD3' : '#2B2717' }]}>
        <GradientIcon name="cloud-off" size={30} hue={hues.amber} />
      </View>
      <Text style={[styles.title, { color: theme.text }]}>Couldn't load your skyline</Text>
      <Text style={[styles.body, { color: theme.muted }]}>
        Your towers are safe. We just couldn't reach them. Check your connection and try again.
      </Text>
      <Pressable
        style={[styles.retryBtn, { backgroundColor: theme.amber, opacity: retrying ? 0.7 : 1 }]}
        onPress={onRetry}
        disabled={retrying}
        testID={testID ? `${testID}-retry` : undefined}
        accessibilityRole="button"
        accessibilityLabel={retrying ? 'Trying again' : 'Try again'}
      >
        {retrying ? (
          <View style={styles.retryingRow}>
            <ActivityIndicator size="small" color="#1A1300" />
            <Text style={styles.retryText}>Trying again</Text>
          </View>
        ) : (
          <Text style={styles.retryText}>Try again</Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 20,
    paddingHorizontal: 20,
    paddingVertical: 20,
    marginHorizontal: 20,
    alignItems: 'center',
  },
  iconCircle: { width: 56, height: 56, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  title: { fontFamily: fonts.extraBold, fontSize: 18, lineHeight: 24, textAlign: 'center' },
  body: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, textAlign: 'center', marginTop: spacing.xs, marginBottom: spacing.lg },
  retryBtn: { minHeight: 54, borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center', alignSelf: 'stretch' },
  retryingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  retryText: { fontFamily: fonts.bold, fontSize: 16, color: '#1A1300' },
});
