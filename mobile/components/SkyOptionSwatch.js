import React from 'react';
import Svg, { Circle, Defs, Ellipse, Line, LinearGradient, Rect, Stop } from 'react-native-svg';
import { skyGradients } from '../theme';
import { CLOUD_LAYER_COLORS, NIGHT_CLOUD_COLORS, gradientStopLocations } from './SkyBackdrop';

// Board 110: a 64-high mini painted sky for each pickable kind on the new
// "Your sky" settings card — the sky's own gradient, its one defining
// element (sun/moon+stars/rain/snow), one small cloud, a dark ground strip
// and three tiny towers (teal/coral/purple), so each option reads at a
// glance instead of as a plain text label.
export const SWATCH_W = 100;
export const SWATCH_H = 64;

const SUN_COLORS = { day: '#FFD873', dawn: '#F2A65A' };
const TOWER_COLORS = ['#2DBE9E', '#F2784E', '#9B6BD9'];
const TOWER_HEIGHTS = [14, 20, 17];
const STAR_DOTS = [
  [14, 10, 0.8], [30, 15, 0.6], [52, 8, 0.7], [70, 13, 0.6], [86, 18, 0.7], [8, 22, 0.6],
];
const RAIN_STREAKS = [[18, 20], [34, 28], [50, 18], [66, 30], [82, 22]];
const SNOW_DOTS = [[18, 22], [34, 30], [50, 18], [66, 28], [82, 22], [26, 38]];

export default function SkyOptionSwatch({ kind, mode }) {
  const stops = skyGradients[mode]?.[kind] || skyGradients.dark.day;
  const gradId = `sky-swatch-${kind}-${mode}`;
  const groundY = SWATCH_H - 14;
  const cloudColor =
    kind === 'night' ? (NIGHT_CLOUD_COLORS[mode] || NIGHT_CLOUD_COLORS.dark).back : CLOUD_LAYER_COLORS[kind] || CLOUD_LAYER_COLORS.day;
  const cloudOpacity = kind === 'night' ? 0.7 : 1;
  const stopLocations = gradientStopLocations(stops);

  return (
    <Svg width="100%" height={SWATCH_H} viewBox={`0 0 ${SWATCH_W} ${SWATCH_H}`}>
      <Defs>
        <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          {stops.map((color, i) => (
            <Stop key={i} offset={stopLocations[i]} stopColor={color} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={SWATCH_W} height={SWATCH_H} rx={10} fill={`url(#${gradId})`} />

      {kind === 'night' &&
        STAR_DOTS.map(([x, y, r], i) => <Circle key={i} cx={x} cy={y} r={r} fill="#FFFFFF" opacity={0.85} />)}
      {kind === 'night' && <Circle cx={78} cy={16} r={8} fill="#F4F1E8" />}
      {(kind === 'day' || kind === 'dawn') && (
        <Circle cx={78} cy={16} r={kind === 'day' ? 9 : 7} fill={SUN_COLORS[kind]} />
      )}
      {kind === 'rain' &&
        RAIN_STREAKS.map(([x, y], i) => (
          <Line key={i} x1={x} y1={y} x2={x - 4} y2={y + 10} stroke="#9FB2C7" strokeWidth={1.5} strokeLinecap="round" />
        ))}
      {kind === 'snow' && SNOW_DOTS.map(([x, y], i) => <Circle key={i} cx={x} cy={y} r={1.6} fill="#FFFFFF" />)}

      <Ellipse cx={28} cy={18} rx={13} ry={7} fill={cloudColor} opacity={cloudOpacity} />
      <Ellipse cx={40} cy={16} rx={9} ry={6} fill={cloudColor} opacity={cloudOpacity} />

      <Rect x={0} y={groundY} width={SWATCH_W} height={SWATCH_H - groundY} fill="#15202B" opacity={0.55} />
      {TOWER_COLORS.map((color, i) => (
        <Rect key={color} x={20 + i * 16} y={groundY - TOWER_HEIGHTS[i]} width={8} height={TOWER_HEIGHTS[i]} fill={color} rx={1} />
      ))}
    </Svg>
  );
}
