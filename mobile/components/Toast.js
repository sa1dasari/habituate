import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, PanResponder, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useAppTheme } from '../hooks/useAppTheme';
import { fonts, shadowLg, spacing } from '../theme';

// Board 121 (owner-approved via design-review, 2026-12-15): errors get the
// longer read time, success/info share the shorter one.
const AUTO_HIDE_MS = { success: 3000, info: 3000, error: 5000 };
const SWIPE_DISMISS_DISTANCE = 24;
const SWIPE_DISMISS_VELOCITY = 0.6;

const TYPE_ICON = {
  success: 'check',
  error: 'exclamation',
  info: 'information',
};

// Amber for error, never red (CLAUDE.md section 1's anti-guilt rule extends
// to toast copy/color, not just streak visuals) — board 121's exact pairs,
// not theme.js tokens, since these are a one-off per-type chip look rather
// than a reusable semantic color.
const TYPE_COLORS = {
  success: { dark: { icon: '#14B8A6', bg: '#12302D' }, light: { icon: '#0B7A6D', bg: '#D8F3EE' } },
  error: { dark: { icon: '#F2C14E', bg: '#2B2717' }, light: { icon: '#B45309', bg: '#FBEBD3' } },
  info: { dark: { icon: '#8FB8D8', bg: '#1B2A38' }, light: { icon: '#2F6C9C', bg: '#DCEBF7' } },
};

/**
 * Board 121 (owner-approved via design-review, 2026-12-15 — supersedes the
 * original bottom-snackbar layout): a themed top banner replacing
 * Alert.alert, same reasoning as before (this app's own visual language,
 * never the OS's native dialog), now anchored just below the status bar
 * over the screen header instead of the bottom — the bottom position sat
 * behind the floating tab bar and was invisible there.
 *
 * Plain RN Animated + PanResponder (not react-native-reanimated/
 * react-native-gesture-handler) specifically so this never needs a
 * GestureHandlerRootView — unlike NotificationCenterModal's swipe gesture,
 * PanResponder is core RN and works unmodified inside a RN `<Modal>`'s own
 * surface, same constraint the original bottom version was built around.
 *
 * Render this once near the end of whichever screen/modal's own JSX calls
 * useToast() — see that hook's comment for why it can't be a single
 * app-root singleton.
 */
export default function Toast({ toast, onHide }) {
  const { colors, effectiveMode } = useAppTheme();
  const insets = useSafeAreaInsets();
  const translateY = useRef(new Animated.Value(-16)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const dragY = useRef(new Animated.Value(0)).current;
  const hideTimer = useRef(null);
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

  const dismissNow = () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (reduceMotion) {
      Animated.timing(opacity, { toValue: 0, duration: 120, useNativeDriver: true }).start(() => onHide());
      return;
    }
    Animated.parallel([
      Animated.timing(translateY, { toValue: -16, duration: 180, useNativeDriver: true }),
      Animated.timing(opacity, { toValue: 0, duration: 180, useNativeDriver: true }),
    ]).start(() => onHide());
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gesture) => Math.abs(gesture.dy) > 4 && gesture.dy < 0,
      onPanResponderMove: (_, gesture) => {
        if (gesture.dy < 0) dragY.setValue(gesture.dy);
      },
      onPanResponderRelease: (_, gesture) => {
        if (-gesture.dy > SWIPE_DISMISS_DISTANCE || gesture.vy < -SWIPE_DISMISS_VELOCITY) {
          dismissNow();
          return;
        }
        Animated.spring(dragY, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 300 }).start();
      },
      onPanResponderTerminate: () => {
        Animated.spring(dragY, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 300 }).start();
      },
    }),
  ).current;

  useEffect(() => {
    if (!toast) return undefined;
    dragY.setValue(0);

    if (reduceMotion) {
      opacity.setValue(0);
      Animated.timing(opacity, { toValue: 1, duration: 150, useNativeDriver: true }).start();
    } else {
      translateY.setValue(-16);
      Animated.parallel([
        Animated.timing(translateY, { toValue: 0, duration: 220, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 220, useNativeDriver: true }),
      ]).start();
    }

    hideTimer.current = setTimeout(dismissNow, AUTO_HIDE_MS[toast.type] || AUTO_HIDE_MS.success);

    return () => {
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast?.id, reduceMotion]);

  if (!toast) return null;

  const typeColors = (TYPE_COLORS[toast.type] || TYPE_COLORS.success)[effectiveMode];

  return (
    <View
      style={[styles.wrap, { top: insets.top + 6 }]}
      pointerEvents="box-none"
    >
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.toast,
          {
            backgroundColor: colors.surface,
            borderColor: effectiveMode === 'light' ? 'rgba(15,23,42,0.12)' : 'rgba(255,255,255,0.1)',
            opacity,
            transform: [{ translateY: Animated.add(translateY, dragY) }],
          },
        ]}
        accessibilityRole="alert"
        accessibilityLiveRegion={toast.type === 'error' ? 'assertive' : 'polite'}
        testID="toast"
      >
        <View style={[styles.iconTile, { backgroundColor: typeColors.bg }]}>
          <MaterialCommunityIcons name={TYPE_ICON[toast.type] || TYPE_ICON.success} size={18} color={typeColors.icon} />
        </View>
        <Text style={[styles.message, { color: colors.textPrimary }]}>{toast.message}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    zIndex: 1000,
    elevation: 1000,
  },
  toast: {
    width: '100%',
    maxWidth: 480,
    minHeight: 56,
    borderRadius: 28, // board 121 — no matching radii.* token (lg=16, pill=999)
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingVertical: 8,
    paddingLeft: 10,
    paddingRight: 20,
    ...shadowLg,
  },
  iconTile: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  message: { flex: 1, fontSize: 14, lineHeight: 20, fontFamily: fonts.semiBold },
});
