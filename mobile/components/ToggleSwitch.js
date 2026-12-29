import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View } from 'react-native';
import { useAppTheme } from '../hooks/useAppTheme';
import useReduceMotion from '../hooks/useReduceMotion';

const TRACK_WIDTH = 50;
const TRACK_HEIGHT = 30;
const THUMB_SIZE = 24;
const THUMB_MARGIN = 3;
const SLIDE_DISTANCE = TRACK_WIDTH - THUMB_SIZE - THUMB_MARGIN * 2; // 20
const SQUASH_SCALE_X = 30 / THUMB_SIZE; // 1.25 — squashes the 24-wide thumb to read as 30
const SLIDE_DURATION = 160;

// Board 146's header switch and the default amber everywhere else both use
// this same dark-on-amber pairing — not per-theme, a flat rule ("amber is
// the default... every switch is amber with a dark thumb unless a screen
// says otherwise").
const DEFAULT_ON_COLOR = '#F2C14E';
const DEFAULT_ON_THUMB_COLOR = '#1B1608';

/**
 * The one switch style for the whole app (board 148) — replaces every
 * React Native <Switch> call site (a native Switch can't be styled
 * identically on iOS and Android, which is exactly what board 148 is
 * asking for) and the bespoke one-off built locally in ArchivedTowersSheet.js
 * for board 146. Track 50x30/radius 15, thumb 24 round inset 3 from every
 * edge, press squashes the thumb to read ~30 wide (still 24 high) and it
 * slides the remaining 20px on release. Reduce Motion skips the squash and
 * jumps straight to the new position instead of sliding.
 *
 * `color`/`thumbColor` only ever need to change the ON state — OFF is
 * always the theme's neutral track color with a white thumb, per the board.
 * Accessibility name comes from the caller's own row label, not invented
 * here — callers must pass `accessibilityLabel`.
 */
export default function ToggleSwitch({
  value,
  onValueChange,
  disabled = false,
  color = DEFAULT_ON_COLOR,
  thumbColor = DEFAULT_ON_THUMB_COLOR,
  testID,
  accessibilityLabel,
}) {
  const { colors } = useAppTheme();
  const reduceMotion = useReduceMotion();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const slide = useRef(new Animated.Value(value ? 1 : 0)).current;
  const squash = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      slide.setValue(value ? 1 : 0);
      return;
    }
    Animated.timing(slide, {
      toValue: value ? 1 : 0,
      duration: SLIDE_DURATION,
      easing: Easing.out(Easing.ease),
      useNativeDriver: true,
    }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, reduceMotion]);

  const handlePressIn = () => {
    if (reduceMotion || disabled) return;
    Animated.timing(squash, { toValue: SQUASH_SCALE_X, duration: 70, useNativeDriver: true }).start();
  };

  const handlePressOut = () => {
    if (reduceMotion || disabled) return;
    Animated.timing(squash, { toValue: 1, duration: 90, useNativeDriver: true }).start();
  };

  const handlePress = () => {
    if (disabled) return;
    onValueChange(!value);
  };

  const translateX = slide.interpolate({ inputRange: [0, 1], outputRange: [0, SLIDE_DISTANCE] });

  return (
    <Pressable
      onPress={handlePress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      disabled={disabled}
      style={[styles.row, disabled && styles.rowDisabled]}
      hitSlop={4}
      testID={testID}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled }}
      accessibilityLabel={accessibilityLabel}
    >
      <View style={[styles.track, { backgroundColor: value ? color : colors.ringTrack }]}>
        <Animated.View
          style={[
            styles.thumb,
            {
              backgroundColor: value ? thumbColor : '#FFFFFF',
              transform: [{ translateX }, { scaleX: squash }],
            },
          ]}
        />
      </View>
    </Pressable>
  );
}

function makeStyles(colors) {
  return StyleSheet.create({
    row: {
      minWidth: TRACK_WIDTH + 16,
      minHeight: 44,
      paddingHorizontal: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowDisabled: { opacity: 0.45 },
    track: {
      width: TRACK_WIDTH,
      height: TRACK_HEIGHT,
      borderRadius: TRACK_HEIGHT / 2,
      padding: THUMB_MARGIN,
      justifyContent: 'center',
    },
    thumb: {
      width: THUMB_SIZE,
      height: THUMB_SIZE,
      borderRadius: THUMB_SIZE / 2,
    },
  });
}
