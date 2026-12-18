import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Live OS Reduce Motion setting — same check/subscribe pattern Toast.js
 * already used locally; pulled out here so other animated components
 * (FloatingTabBar's glide, board 130) can share it. */
export default function useReduceMotion() {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let cancelled = false;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (!cancelled) setReduceMotion(enabled);
      })
      .catch(() => {});
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => setReduceMotion(enabled));
    return () => {
      cancelled = true;
      sub?.remove?.();
    };
  }, []);

  return reduceMotion;
}
