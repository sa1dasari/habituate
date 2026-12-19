import React, { useId } from 'react';
import Svg, { Circle, Defs, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { gradientIconStops } from '../theme';

// Board 139 (owner-approved 2026-12-19): one shared gradient-icon primitive
// for every concept glyph in the app, instead of a flat single-tint
// MaterialCommunityIcons/Ionicons glyph per file. Shapes ported 1:1 from the
// board's own generator (design/skyline/source/ico139.html) — open shapes
// (a plain outline ring, bars, a shackle) are redrawn here as closed fills
// since a gradient needs a fillable area, not a stroke. `active` picks the
// render: a top-lighter/bottom-darker gradient fill with a darker edge
// stroke (same ramp as FlameIcon.js, parameterized by `hue` instead of
// streak length) when true, or a flat single `mutedColor` fill — same
// shape, no gradient — when false (an inactive tab icon, board 139's "stays
// MUTED flat so the state still reads").
const SHAPES = {
  trophy: {
    fill: [
      { type: 'path', d: 'M7 4h10v6a5 5 0 0 1-10 0z' },
      { type: 'path', d: 'M10 15h4v3h-4zM8 19.5h8V21H8z' },
      { type: 'path', d: 'M7 6H4v2a3 3 0 0 0 3 3zM17 6h3v2a3 3 0 0 1-3 3z' },
    ],
    detail: [],
  },
  target: {
    fill: [{ type: 'circle', cx: 12, cy: 12, r: 9 }],
    detail: [
      { type: 'circle', cx: 12, cy: 12, r: 5.5, fill: '#fff', fillOpacity: 0.85 },
      { type: 'circle', cx: 12, cy: 12, r: 2.6, fill: 'HUE' },
    ],
  },
  shield: {
    fill: [{ type: 'path', d: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z' }],
    detail: [
      { type: 'path', d: 'M8.5 12l2.5 2.5L16 10', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' },
    ],
  },
  calendar: {
    fill: [{ type: 'rect', x: 3, y: 5, width: 18, height: 16, rx: 3.5 }],
    detail: [
      { type: 'path', d: 'M8 3v4M16 3v4', stroke: 'HUE', strokeWidth: 2, strokeLinecap: 'round' },
      { type: 'path', d: 'M8.5 14l2.5 2.5L16 12', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round', fill: 'none' },
    ],
  },
  crown: {
    fill: [{ type: 'path', d: 'M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z' }],
    detail: [{ type: 'circle', cx: 12, cy: 15, r: 1.6, fill: '#fff', fillOpacity: 0.85 }],
  },
  // Board 142 (owner-approved 2026-12-19, replaces the earlier plain-bars
  // version): three separate towers of different heights with a gap
  // between them, plus window dots, so it reads as a skyline rather than a
  // bar chart (which is exactly what it was being confused for).
  skyline: {
    fill: [
      { type: 'rect', x: 2.5, y: 11, width: 5, height: 10, rx: 0.8 },
      { type: 'rect', x: 9.5, y: 4, width: 5, height: 17, rx: 0.8 },
      { type: 'rect', x: 16.5, y: 8, width: 5, height: 13, rx: 0.8 },
    ],
    detail: [
      { type: 'path', d: 'M5 14.5h.01', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round' },
      { type: 'path', d: 'M5 18h.01', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round' },
      { type: 'path', d: 'M12 7.5h.01', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round' },
      { type: 'path', d: 'M12 11h.01', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round' },
      { type: 'path', d: 'M12 14.5h.01', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round' },
      { type: 'path', d: 'M12 18h.01', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round' },
      { type: 'path', d: 'M19 11.5h.01', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round' },
      { type: 'path', d: 'M19 15h.01', stroke: '#fff', strokeWidth: 2.2, strokeLinecap: 'round' },
    ],
  },
  insights: {
    fill: [
      { type: 'rect', x: 4, y: 12, width: 4.5, height: 8, rx: 1.4 },
      { type: 'rect', x: 9.8, y: 5, width: 4.5, height: 15, rx: 1.4 },
      { type: 'rect', x: 15.6, y: 9, width: 4.5, height: 11, rx: 1.4 },
    ],
    detail: [],
  },
  community: {
    fill: [
      { type: 'circle', cx: 9, cy: 8, r: 3.4 },
      { type: 'path', d: 'M2.5 20c0-3.8 2.9-6.5 6.5-6.5s6.5 2.7 6.5 6.5z' },
      { type: 'circle', cx: 17, cy: 9, r: 2.6 },
      { type: 'path', d: 'M16.5 14c2.8 0 5 2 5 5.5h-4.2' },
    ],
    detail: [],
  },
  profile: {
    fill: [
      { type: 'circle', cx: 12, cy: 8, r: 4.2 },
      { type: 'path', d: 'M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7z' },
    ],
    detail: [],
  },
  bell: {
    fill: [
      { type: 'path', d: 'M6 17v-6a6 6 0 0 1 12 0v6l2 2H4z' },
      { type: 'circle', cx: 12, cy: 21, r: 1.6 },
    ],
    detail: [],
  },
  lock: {
    fill: [{ type: 'rect', x: 5, y: 11, width: 14, height: 10, rx: 3 }],
    detail: [
      { type: 'path', d: 'M8 11V8a4 4 0 0 1 8 0v3', stroke: 'HUE', strokeWidth: 2.2, strokeLinecap: 'round', fill: 'none' },
      { type: 'circle', cx: 12, cy: 16, r: 1.6, fill: '#fff' },
    ],
  },
  access: {
    fill: [
      { type: 'circle', cx: 12, cy: 5, r: 2.6 },
      { type: 'path', d: 'M4.5 9l7.5 1.5L19.5 9v2.2l-5 1.5v3l2 5H14.6L12 15.5 9.4 20.7H7.5l2-5v-3l-5-1.5z' },
    ],
    detail: [],
  },
  sky: {
    fill: [
      { type: 'circle', cx: 9, cy: 9, r: 4 },
      { type: 'path', d: 'M8 20a4.5 4.5 0 0 1 .5-9 6 6 0 0 1 11 2.5 3.3 3.3 0 0 1-.8 6.5z' },
    ],
    detail: [],
  },
  // Board 141 (owner-approved 2026-12-19): Insights' tab icon, a rising
  // trend line, picked so it no longer reads as a duplicate of Skyline's
  // own bar-tower glyph. An open stroked line, not a fillable closed shape
  // like every other glyph here — `strokeShape` tells the renderer to apply
  // the gradient/muted colour to `stroke` with `fill="none"` instead.
  trend: {
    strokeShape: true,
    fill: [
      { type: 'path', d: 'M4 16l5.5-5.5 4 4L20 7', strokeLinecap: 'round', strokeLinejoin: 'round' },
      { type: 'path', d: 'M14.5 7H20v5.5', strokeLinecap: 'round', strokeLinejoin: 'round' },
    ],
    detail: [],
  },
};

function renderShape(el, key) {
  if (el.type === 'path') {
    return (
      <Path
        key={key}
        d={el.d}
        fill={el.fill}
        fillOpacity={el.fillOpacity}
        stroke={el.stroke}
        strokeWidth={el.strokeWidth}
        strokeLinecap={el.strokeLinecap}
        strokeLinejoin={el.strokeLinejoin}
      />
    );
  }
  if (el.type === 'circle') {
    return <Circle key={key} cx={el.cx} cy={el.cy} r={el.r} fill={el.fill} fillOpacity={el.fillOpacity} />;
  }
  if (el.type === 'rect') {
    return <Rect key={key} x={el.x} y={el.y} width={el.width} height={el.height} rx={el.rx} fill={el.fill} fillOpacity={el.fillOpacity} />;
  }
  return null;
}

/** `name`: one of SHAPES' keys. `hue`: the concept's full hex (iconHues[mode].<concept>),
 * required when `active`. `mutedColor`: flat fill used when `active` is false. */
export default function GradientIcon({ name, size = 22, active = true, hue, mutedColor = '#A3ADB8' }) {
  const gradientId = `gi-${useId()}`;
  const shape = SHAPES[name];
  if (!shape) return null;

  const strokeShape = Boolean(shape.strokeShape);

  if (!active) {
    const groupProps = strokeShape
      ? { fill: 'none', stroke: mutedColor, strokeWidth: 2.2 }
      : { fill: mutedColor, stroke: mutedColor, strokeWidth: 0.8, strokeLinejoin: 'round' };
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <G {...groupProps}>{shape.fill.map((el, i) => renderShape(el, `f${i}`))}</G>
        {shape.detail.map((el, i) =>
          renderShape(
            {
              ...el,
              fill: el.fill === 'HUE' || el.fill === '#fff' ? mutedColor : el.fill,
              stroke: el.stroke === 'HUE' || el.stroke === '#fff' ? mutedColor : el.stroke,
            },
            `d${i}`,
          ),
        )}
      </Svg>
    );
  }

  const [top, bottom, edge] = gradientIconStops(hue);
  const groupProps = strokeShape
    ? { fill: 'none', stroke: `url(#${gradientId})`, strokeWidth: 2.2 }
    : { fill: `url(#${gradientId})`, stroke: edge, strokeWidth: 0.8, strokeLinejoin: 'round' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={top} />
          <Stop offset="1" stopColor={bottom} />
        </LinearGradient>
      </Defs>
      <G {...groupProps}>{shape.fill.map((el, i) => renderShape(el, `f${i}`))}</G>
      {shape.detail.map((el, i) =>
        renderShape({ ...el, fill: el.fill === 'HUE' ? hue : el.fill, stroke: el.stroke === 'HUE' ? hue : el.stroke }, `d${i}`),
      )}
    </Svg>
  );
}
