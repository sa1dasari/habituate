import { useCallback, useEffect, useRef, useState } from 'react';
import { Easing, runOnJS, useAnimatedReaction, useSharedValue, withTiming } from 'react-native-reanimated';
import useReduceMotion from './useReduceMotion';

const GLIDE_MS = 280;
const REDUCE_MOTION_FADE_MS = 75;
const GLIDE_EASING = Easing.out(Easing.cubic);

/**
 * The shared "one pill glides to the tapped segment" primitive behind every
 * tab-style control in the app (board 130/131, owner-approved 2026-12-18):
 * FloatingTabBar's glass pill and GlideSegmentedControl's solid pill both
 * call this — it owns measuring each segment's on-screen rect and driving
 * the pill's position/size/opacity, the caller owns how the pill actually
 * looks (glass vs solid fill) and what each segment renders.
 *
 * Returns `onSegmentLayout(index, event)` to attach to each segment's own
 * `onLayout`, the three Reanimated shared values to animate the pill View
 * with (translateX from `pillX`, `width` from `pillWidth`, `opacity` from
 * `pillOpacity`), and `transition` — a plain JS-thread mirror of the same
 * progress (`{ from, to, t }`, t eased 0→1) for driving label colour
 * crossfade/weight, which can't be read off a Reanimated shared value
 * without forcing a render anyway.
 *
 * `transition.t` is pushed to JS via `useAnimatedReaction` watching the same
 * `progress` shared value the pill's own position/width animate from
 * (previously a separate JS-thread `requestAnimationFrame` + `Date.now()`
 * loop computed `t` independently — under any JS-thread load the two could
 * drift apart, so the label colour visibly lagged or led the pill's actual
 * position instead of tracking it. Reading the same shared value guarantees
 * they're always in lockstep, frame for frame.
 */
export default function useSegmentGlide(activeIndex) {
  const reduceMotion = useReduceMotion();
  const layoutsRef = useRef({});
  const [layoutVersion, setLayoutVersion] = useState(0);
  const onSegmentLayout = useCallback((index, e) => {
    const { x, width } = e.nativeEvent.layout;
    const prev = layoutsRef.current[index];
    if (prev && prev.x === x && prev.width === width) return;
    layoutsRef.current[index] = { x, width };
    setLayoutVersion((v) => v + 1);
  }, []);

  const pillX = useSharedValue(0);
  const pillWidth = useSharedValue(0);
  const pillOpacity = useSharedValue(0);
  const progress = useSharedValue(1);
  const fromIndexSV = useSharedValue(activeIndex);
  const toIndexSV = useSharedValue(activeIndex);
  const fromIndexRef = useRef(activeIndex);
  const [transition, setTransition] = useState({ from: activeIndex, to: activeIndex, t: 1 });

  useEffect(() => {
    const layout = layoutsRef.current[activeIndex];
    if (!layout) return;
    const fromIndex = fromIndexRef.current;
    fromIndexRef.current = activeIndex;

    if (fromIndex === activeIndex) {
      // No segment switch in progress — just this segment's own layout
      // (re)settling: first measurement, or a later resize. Snap straight to
      // it, no transition to animate from.
      if (pillX.value !== layout.x || pillWidth.value !== layout.width || pillOpacity.value === 0) {
        pillX.value = layout.x;
        pillWidth.value = layout.width;
        pillOpacity.value = 1;
        fromIndexSV.value = activeIndex;
        toIndexSV.value = activeIndex;
        progress.value = 1;
      }
      return;
    }

    fromIndexSV.value = fromIndex;
    toIndexSV.value = activeIndex;

    if (reduceMotion) {
      // Old pill fades out, jumps, new pill fades in — no slide at all.
      // Selection/content still switches immediately — the glide never
      // delays it, same rule as the slide case below.
      progress.value = 1;
      pillOpacity.value = withTiming(0, { duration: REDUCE_MOTION_FADE_MS }, (finished) => {
        'worklet';
        if (finished) {
          pillX.value = layout.x;
          pillWidth.value = layout.width;
          pillOpacity.value = withTiming(1, { duration: REDUCE_MOTION_FADE_MS });
        }
      });
      return;
    }

    pillX.value = withTiming(layout.x, { duration: GLIDE_MS, easing: GLIDE_EASING });
    pillWidth.value = withTiming(layout.width, { duration: GLIDE_MS, easing: GLIDE_EASING });
    progress.value = 0;
    progress.value = withTiming(1, { duration: GLIDE_MS, easing: GLIDE_EASING });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, layoutVersion, reduceMotion]);

  useAnimatedReaction(
    () => progress.value,
    (t) => {
      runOnJS(setTransition)({ from: fromIndexSV.value, to: toIndexSV.value, t });
    },
  );

  return { onSegmentLayout, pillX, pillWidth, pillOpacity, transition, reduceMotion };
}
