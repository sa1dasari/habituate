import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fonts } from '../theme';

/**
 * First-hold hint (design-review board 36): shown over the real skyline
 * while the user has a tower but has never built a floor. The text never
 * takes touches (pointerEvents none), so the real hold gesture on the tower
 * underneath is what teaches the interaction. It disappears by itself the
 * moment the first floor exists — no stored flag.
 *
 * Board 36 predates boards 94/96 (the header card's sky-independent
 * legibility fix, owner-approved 2026-11-26) by ten days, so this never got
 * the same treatment and stayed on the app's light/dark MODE for its text
 * color — wrong axis, since the sky behind it varies by actual time of day,
 * independently of the app's theme setting. Fixed by taking the same
 * already-computed card background/text colors SkylineScreen.js's header
 * uses (sky-kind based, not mode-based) as props, instead of a `theme` prop
 * and no background at all.
 */
export default function FirstHoldHint({ cardColor, titleColor, textColor }) {
  return (
    <View pointerEvents="none" style={styles.top} testID="first-hold-hint">
      <View style={[styles.card, { backgroundColor: cardColor }]}>
        <Text style={[styles.title, { color: titleColor }]}>Build your first floor</Text>
        <Text style={[styles.body, { color: textColor }]}>
          Press and hold the top of your tower for about a second. Let go early and nothing is built.
        </Text>
        <Text style={[styles.note, { color: textColor }]}>
          Prefer a quick tap? Turn on Tap to build in Profile, Accessibility.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { position: 'absolute', top: 8, left: 20, right: 20 },
  card: { borderRadius: 24, paddingHorizontal: 16, paddingVertical: 14, gap: 8 },
  title: { fontFamily: fonts.extraBold, fontSize: 26 },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 23 },
  note: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22, marginTop: 6 },
});
