import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import AvatarImage from './AvatarImage';

const PICTURE_SIZE = 30;
const RING_WIDTH = 2;

/**
 * Board 141 (owner-approved 2026-12-19): the Profile tab's own icon, never
 * run through GradientIcon's concept-hue gradient (board 139 applies only
 * to the glyph icons — Skyline, Insights, Community). The user's own
 * picture in a plain circle when set; otherwise a dashed-outline circle
 * with a plain person glyph, muted when inactive and amber when active.
 * The active state's 2dp amber ring is the same colour either way, drawn
 * as an outer border so the inner picture/placeholder size never changes.
 */
export default function ProfileTabIcon({ photoURL, displayName, active, activeColor, mutedColor }) {
  const ringColor = active ? activeColor : 'transparent';
  const glyphColor = active ? activeColor : mutedColor;

  return (
    <View
      style={{
        width: PICTURE_SIZE + RING_WIDTH * 2,
        height: PICTURE_SIZE + RING_WIDTH * 2,
        borderRadius: (PICTURE_SIZE + RING_WIDTH * 2) / 2,
        borderWidth: RING_WIDTH,
        borderColor: ringColor,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}
    >
      {photoURL ? (
        <AvatarImage uri={photoURL} name={displayName} size={PICTURE_SIZE} />
      ) : (
        <Svg width={PICTURE_SIZE} height={PICTURE_SIZE} viewBox="0 0 24 24">
          <Circle cx={12} cy={12} r={10.5} stroke={glyphColor} strokeWidth={1.5} strokeDasharray="3 2.6" fill="none" />
          <Circle cx={12} cy={9.5} r={3.1} fill={glyphColor} />
          <Path d="M5.5 19.5c0-3.6 3-5.8 6.5-5.8s6.5 2.2 6.5 5.8" fill="none" stroke={glyphColor} strokeWidth={1.6} strokeLinecap="round" />
        </Svg>
      )}
    </View>
  );
}
