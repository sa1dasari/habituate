import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import useSegmentGlide from '../hooks/useSegmentGlide';
import { mixHexColor } from '../utils/colorMix';
import { fonts } from '../theme';

const ROW_HEIGHT = 48;
const PILL_HEIGHT = 40;
const ROW_PADDING = 4;

/**
 * House primitive for every segmented tab-style control in the app (board
 * 131, owner-approved 2026-12-18 — supersedes each control's own
 * per-segment active-background styling): one solid pill slides to the
 * tapped segment (280ms ease-out, resizing along the way if segments differ
 * in width) and the on-segment label crossfades between `onPillColor` and
 * `mutedColor`, weight flipping at the midpoint. Reduce Motion fades instead
 * of sliding. Used by InsightsScreen.js (Weeks/Months/Years), SkylineScreen.js
 * (Daily/Weekly & monthly) and ShareSheet.js (Square/Story/Clip) — reach for
 * this rather than a new bespoke tab row for any future one.
 *
 * Unlike FloatingTabBar's board-130 glass pill (icons, translucent bar), this
 * renders a solid pill in whatever flat colour the caller passes — each
 * control keeps its own fill, only the motion is shared (via
 * `useSegmentGlide`, the same hook FloatingTabBar itself uses).
 *
 * `equalWidth` (default true): true splits segments evenly via flex (Insights'
 * three equal-width segments); false sizes each segment to its own label
 * content (Skyline's "Daily" vs "Weekly and monthly", which are genuinely
 * different widths — the pill resizes while it slides to match).
 */
export default function GlideSegmentedControl({
  segments,
  activeIndex,
  onChange,
  trackColor,
  pillColor,
  onPillColor,
  mutedColor,
  badgeColor,
  badgeTextColor,
  equalWidth = true,
  style,
  testIDPrefix,
}) {
  const { onSegmentLayout, pillX, pillWidth, pillOpacity, transition } = useSegmentGlide(activeIndex);

  const animatedPillStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.value }],
    width: pillWidth.value,
    opacity: pillOpacity.value,
  }));

  return (
    <View style={[styles.track, { backgroundColor: trackColor }, style]}>
      <Animated.View
        pointerEvents="none"
        style={[styles.pill, { backgroundColor: pillColor }, animatedPillStyle]}
      />
      {segments.map((segment, index) => {
        const isFocused = index === activeIndex;
        let color = mutedColor;
        let isBold = false;
        if (index === transition.to) {
          color = mixHexColor(mutedColor, onPillColor, transition.t);
          isBold = transition.t >= 0.5;
        } else if (index === transition.from && transition.from !== transition.to) {
          color = mixHexColor(onPillColor, mutedColor, transition.t);
          isBold = transition.t < 0.5;
        }

        return (
          <Pressable
            key={segment.key}
            onPress={() => onChange(segment.key, index)}
            onLayout={(e) => onSegmentLayout(index, e)}
            style={[styles.segment, equalWidth && styles.segmentFlex]}
            accessibilityRole="tab"
            accessibilityState={{ selected: isFocused }}
            accessibilityLabel={segment.accessibilityLabel ?? segment.label}
            testID={segment.testID ?? (testIDPrefix ? `${testIDPrefix}-${segment.key}` : undefined)}
          >
            <Text
              style={[styles.label, { color, fontFamily: isBold ? fonts.extraBold : fonts.semiBold }]}
              numberOfLines={1}
            >
              {segment.label}
            </Text>
            {segment.badge != null && segment.badge !== 0 ? (
              <View style={[styles.badge, { backgroundColor: badgeColor }]}>
                <Text style={[styles.badgeText, { color: badgeTextColor }]}>{segment.badge}</Text>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    height: ROW_HEIGHT,
    borderRadius: ROW_HEIGHT / 2,
    padding: ROW_PADDING,
    alignItems: 'center',
  },
  pill: {
    position: 'absolute',
    left: ROW_PADDING,
    top: ROW_PADDING,
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
  },
  segment: {
    minHeight: 48,
    height: PILL_HEIGHT,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  segmentFlex: { flex: 1 },
  label: { fontSize: 14 },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.extraBold, fontSize: 11 },
});
