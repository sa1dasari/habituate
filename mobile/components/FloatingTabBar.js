import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { useAppTheme } from '../hooks/useAppTheme';
import {
  FLOATING_BAR_BOTTOM_MARGIN,
  FLOATING_BAR_HEIGHT,
  FLOATING_BAR_RADIUS,
  FLOATING_BAR_SIDE_MARGIN,
  useFloatingTabBar,
} from '../hooks/useFloatingTabBar';
import useReduceMotion from '../hooks/useReduceMotion';
import { fonts } from '../theme';

const DOCKED_HEIGHT = 58;
const PILL_HEIGHT = 48;
const GLIDE_MS = 280;
const REDUCE_MOTION_FADE_MS = 75;
const GLIDE_EASING = Easing.out(Easing.cubic);
const cubicOut = (t) => 1 - (1 - t) ** 3;

// Board 101/102: plain fill, no blur, no new dependency — exact rgba/hex
// values from the owner-approved spec, not theme tokens, since these are
// specific to this one surface and don't belong in the shared palette.
// Board 102 (owner-approved 2026-12-04): only `fill` changes between glass
// and solid — border, activeColor and inactiveColor are identical either
// way. `activePill` (the old static amber-tinted background) is gone as of
// board 130 (owner-approved 2026-12-18) — the glide's glass pill replaces
// it; active state now lives entirely in the icon/label colour crossfade.
const FLOATING_COLORS = {
  dark: {
    glassFill: 'rgba(22,27,33,0.82)',
    solidFill: '#161B21',
    border: 'rgba(255,255,255,0.08)',
    activeColor: '#F2C14E',
    inactiveColor: '#A3ADB8',
  },
  light: {
    glassFill: 'rgba(255,255,255,0.84)',
    solidFill: '#FFFFFF',
    border: 'rgba(15,23,42,0.1)',
    activeColor: '#B45309',
    inactiveColor: '#5B6B7A',
  },
};

// Board 130's glass pill: no amber fill, just a frosted window onto the bar
// behind it. Exact gradient/border/shadow values from the board, ported the
// same way as FLOATING_COLORS above (a one-off surface spec, not theme
// tokens). `blurIntensity` is this file's own translation of the board's
// "8dp background blur" into expo-blur's 0-100 scale — there's no exact
// dp-to-intensity mapping, 30 is the closest visual match tried against the
// mockup.
const PILL_COLORS = {
  dark: {
    gradient: ['rgba(255,255,255,0.22)', 'rgba(255,255,255,0.07)'],
    border: 'rgba(255,255,255,0.3)',
    topHighlight: 'rgba(255,255,255,0.4)',
    shadowColor: '#000000',
    shadowOpacity: 0.25,
    blurTint: 'dark',
    blurIntensity: 30,
  },
  light: {
    gradient: ['rgba(255,255,255,0.85)', 'rgba(255,255,255,0.35)'],
    border: 'rgba(255,255,255,0.95)',
    topHighlight: '#FFFFFF',
    shadowColor: '#15202B',
    shadowOpacity: 0.18,
    blurTint: 'light',
    blurIntensity: 30,
  },
};

function mixHexColor(from, to, t) {
  const parse = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const [fr, fg, fb] = parse(from);
  const [tr, tg, tb] = parse(to);
  const clamp = (v) => Math.round(Math.min(255, Math.max(0, v)));
  const r = clamp(fr + (tr - fr) * t);
  const g = clamp(fg + (tg - fg) * t);
  const b = clamp(fb + (tb - fb) * t);
  return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

/**
 * Board 130's glass pill (owner-approved 2026-12-18): a clear frosted window
 * — the bar's own gradient/fill shows through it, no amber tint — that
 * glides under the focused tab. `GlideLayer` owns its position/size purely
 * via Reanimated shared values set from FloatingTabBar below, so the slide
 * runs on the UI thread regardless of what the JS thread is doing.
 */
function GlideLayer({ pillX, pillWidth, pillOpacity, pillHeight, pillTop, colors }) {
  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: pillX.value }],
    width: pillWidth.value,
    opacity: pillOpacity.value,
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        styles.pill,
        { top: pillTop, height: pillHeight, borderColor: colors.border, shadowColor: colors.shadowColor, shadowOpacity: colors.shadowOpacity },
        animatedStyle,
      ]}
    >
      <BlurView tint={colors.blurTint} intensity={colors.blurIntensity} style={StyleSheet.absoluteFillObject} />
      {/* expo-blur's BlurView doesn't take a gradient overlay directly —
          layering two flat tints (lighter on top, per the board's vertical
          gradient) on top of the blur approximates the board's white
          22%-to-7% (dark) / 85%-to-35% (light) wash without a third native
          view per frame. */}
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: colors.gradient[0] }, styles.pillTopHalf]} />
      <View style={[StyleSheet.absoluteFillObject, { backgroundColor: colors.gradient[1] }, styles.pillBottomHalf]} />
      <View style={[styles.pillTopHighlight, { backgroundColor: colors.topHighlight }]} />
    </Animated.View>
  );
}

/**
 * Custom `tabBar` render prop for App.js's Tab.Navigator (boards 97/98/101,
 * owner-approved 2026-11-26) — replaces React Navigation's default bar so it
 * can render either docked (today's look, an ordinary full-width in-flow
 * bar) or floating (a rounded, translucent, `position: absolute` bar with
 * margin on every side, so content scrolls behind it rather than stopping
 * above it) off one setting, `useFloatingTabBar`. Re-implements the default
 * bar's own press/listener wiring (the `navigation.emit('tabPress')` dance)
 * since replacing the whole bar means React Navigation no longer does that
 * for us.
 *
 * Board 130 (owner-approved 2026-12-18): the active tab is shown by one
 * glass pill gliding to the tapped tab (280ms, ease-out cubic) plus an
 * icon/label colour crossfade, instead of a static tinted background behind
 * whichever tab happens to be focused. Applies identically to floating and
 * docked bars. This is meant as the house pattern for any tab-style control
 * — see components/InsightsPeriodTabs.js for the Insights Weeks/Months/
 * Years selector built the same way.
 */
export default function FloatingTabBar({ state, descriptors, navigation }) {
  const insets = useSafeAreaInsets();
  const { colors, effectiveMode } = useAppTheme();
  const { floatingTabBar, tabBarStyle } = useFloatingTabBar();
  const floatingColors = FLOATING_COLORS[effectiveMode] || FLOATING_COLORS.dark;
  const pillColors = PILL_COLORS[effectiveMode] || PILL_COLORS.dark;
  const fill = tabBarStyle === 'solid' ? floatingColors.solidFill : floatingColors.glassFill;
  const reduceMotion = useReduceMotion();

  const layoutsRef = useRef({});
  const [layoutVersion, setLayoutVersion] = useState(0);
  const onTabLayout = useCallback((index, e) => {
    const { x, width } = e.nativeEvent.layout;
    const prev = layoutsRef.current[index];
    if (prev && prev.x === x && prev.width === width) return;
    layoutsRef.current[index] = { x, width };
    setLayoutVersion((v) => v + 1);
  }, []);

  const pillX = useSharedValue(0);
  const pillWidth = useSharedValue(0);
  const pillOpacity = useSharedValue(0);
  const fromIndexRef = useRef(state.index);
  const [transition, setTransition] = useState({ from: state.index, to: state.index, t: 1 });
  const rafRef = useRef(null);

  useEffect(() => {
    const layout = layoutsRef.current[state.index];
    if (!layout) return undefined;
    const fromIndex = fromIndexRef.current;
    fromIndexRef.current = state.index;

    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (fromIndex === state.index) {
      // No tab switch in progress — just the focused tab's own layout
      // (re)settling: first measurement, or a later resize (rotation, font
      // scaling). Snap straight to it, no transition to animate from.
      if (pillX.value !== layout.x || pillWidth.value !== layout.width || pillOpacity.value === 0) {
        pillX.value = layout.x;
        pillWidth.value = layout.width;
        pillOpacity.value = 1;
        setTransition({ from: state.index, to: state.index, t: 1 });
      }
      return undefined;
    }

    if (reduceMotion) {
      // Old pill fades out, jumps, new pill fades in — no slide at all.
      pillOpacity.value = withTiming(0, { duration: REDUCE_MOTION_FADE_MS }, (finished) => {
        'worklet';
        if (finished) {
          pillX.value = layout.x;
          pillWidth.value = layout.width;
          pillOpacity.value = withTiming(1, { duration: REDUCE_MOTION_FADE_MS });
        }
      });
      // Tab content/colour still switches immediately — the glide never
      // delays navigation, same rule as the slide case below.
      setTransition({ from: fromIndex, to: state.index, t: 1 });
      return undefined;
    }

    pillX.value = withTiming(layout.x, { duration: GLIDE_MS, easing: GLIDE_EASING });
    pillWidth.value = withTiming(layout.width, { duration: GLIDE_MS, easing: GLIDE_EASING });

    const start = Date.now();
    const tick = () => {
      const elapsed = Date.now() - start;
      const t = Math.min(1, elapsed / GLIDE_MS);
      setTransition({ from: fromIndex, to: state.index, t: cubicOut(t) });
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = null;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.index, layoutVersion, reduceMotion]);

  const containerStyle = useMemo(
    () =>
      floatingTabBar
        ? [
            styles.floatingContainer,
            {
              left: FLOATING_BAR_SIDE_MARGIN,
              right: FLOATING_BAR_SIDE_MARGIN,
              bottom: FLOATING_BAR_BOTTOM_MARGIN + insets.bottom,
              height: FLOATING_BAR_HEIGHT,
              borderRadius: FLOATING_BAR_RADIUS,
              backgroundColor: fill,
              borderColor: floatingColors.border,
            },
          ]
        : [
            // Docked is always solid regardless of tabBarStyle — there's no
            // "glass" docked variant in the spec (board 102's point 2).
            styles.dockedContainer,
            {
              height: DOCKED_HEIGHT + insets.bottom,
              paddingBottom: insets.bottom,
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
            },
          ],
    [floatingTabBar, insets.bottom, floatingColors, fill, colors],
  );

  const pillTop = floatingTabBar ? (FLOATING_BAR_HEIGHT - PILL_HEIGHT) / 2 : (DOCKED_HEIGHT - PILL_HEIGHT) / 2;

  return (
    <View style={containerStyle} testID="tab-bar" pointerEvents="box-none">
      <GlideLayer
        pillX={pillX}
        pillWidth={pillWidth}
        pillOpacity={pillOpacity}
        pillHeight={PILL_HEIGHT}
        pillTop={pillTop}
        colors={pillColors}
      />
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label = options.tabBarLabel ?? options.title ?? route.name;
        const isFocused = state.index === index;

        const onPress = () => {
          const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!isFocused && !event.defaultPrevented) {
            navigation.navigate(route.name, route.params);
          }
        };
        const onLongPress = () => {
          navigation.emit({ type: 'tabLongPress', target: route.key });
        };

        // Colour crossfades between the two tabs actually involved in the
        // current transition (board 130); every other tab just sits at its
        // resting muted colour, same as before the glide existed.
        let iconColor = floatingColors.inactiveColor;
        let isBold = false;
        if (index === transition.to) {
          iconColor = mixHexColor(floatingColors.inactiveColor, floatingColors.activeColor, transition.t);
          isBold = transition.t >= 0.5;
        } else if (index === transition.from && transition.from !== transition.to) {
          iconColor = mixHexColor(floatingColors.activeColor, floatingColors.inactiveColor, transition.t);
          isBold = transition.t < 0.5;
        }

        const icon = options.tabBarIcon?.({ focused: isFocused, color: iconColor, size: 24 });

        const content = floatingTabBar ? (
          <View style={styles.floatingTabInner}>
            {icon}
            <Text style={[styles.floatingLabel, { color: iconColor, fontFamily: isBold ? fonts.extraBold : fonts.semiBold }]}>
              {label}
            </Text>
          </View>
        ) : (
          <View style={styles.dockedTabInner}>
            {icon}
            <Text style={[styles.dockedLabel, { color: iconColor, fontFamily: isBold ? fonts.extraBold : fonts.semiBold }]}>
              {label}
            </Text>
          </View>
        );

        const buttonProps = {
          onPress,
          onLongPress,
          onLayout: (e) => onTabLayout(index, e),
          style: floatingTabBar ? styles.floatingTabButton : styles.dockedTabButton,
          accessibilityRole: 'button',
          accessibilityState: isFocused ? { selected: true } : {},
          accessibilityLabel: options.tabBarAccessibilityLabel ?? label,
          testID: options.tabBarTestID ?? `tab-${route.name}`,
          children: content,
        };

        // `key` is a reserved JSX attribute — React warns (and can misbehave)
        // if it rides along inside a spread object, so it's passed directly
        // here rather than living in `buttonProps` above.
        return (
          <React.Fragment key={route.key}>
            {options.tabBarButton ? options.tabBarButton(buttonProps) : <Pressable {...buttonProps} />}
          </React.Fragment>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  dockedContainer: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
  },
  dockedTabButton: { flex: 1, minHeight: 48 },
  dockedTabInner: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  dockedLabel: { fontSize: 11, lineHeight: 14 },
  floatingContainer: {
    position: 'absolute',
    // A custom `tabBar` render prop (unlike React Navigation's own default
    // bar) gets no special compositing help staying above a nested
    // native-stack screen (ProfileStack) — elevation alone (Android) isn't
    // read on iOS, which uses zIndex for sibling stacking instead.
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    // Buttons size to their own content (floatingTabButton/Inner below), not
    // flex:1 — space-evenly spreads the 4 of them across the bar instead,
    // leaving real gaps of just-the-translucent-background between them.
    // Those gaps are what let `pointerEvents="box-none"` on this container
    // actually pass taps through to scrolled content behind the bar; with
    // flex:1 buttons tiling edge to edge, there were no gaps at all, so
    // nothing behind the bar's full width was ever reachable.
    justifyContent: 'space-evenly',
    borderWidth: 1,
    paddingHorizontal: 6,
    shadowColor: '#000',
    shadowOpacity: 0.25,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 10,
  },
  // borderRadius + overflow:'hidden' here (not just on floatingTabInner
  // below) — Android's native press feedback draws against this outer
  // Pressable's own bounds, not its rounded child, so without clipping it
  // here too the persistent active pill looked rounded at rest but flashed
  // as a sharp rectangle the moment you actually tapped a tab.
  floatingTabButton: {
    minWidth: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    overflow: 'hidden',
  },
  floatingTabInner: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 2,
    height: 48,
    paddingHorizontal: 12,
    borderRadius: 24,
  },
  floatingLabel: { fontSize: 12 },
  // The glide pill (board 130) — positioned absolutely under the tab row,
  // slid/resized purely via the Reanimated shared values passed in from
  // FloatingTabBar. `left:0` plus `transform:translateX` (not `left`) so the
  // slide runs on the UI thread without going through layout each frame.
  pill: {
    position: 'absolute',
    left: 0,
    borderRadius: 24,
    borderWidth: 1,
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 4 },
    shadowRadius: 14,
    elevation: 6,
  },
  pillTopHalf: { bottom: '50%' },
  pillBottomHalf: { top: '50%' },
  pillTopHighlight: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
  },
});
