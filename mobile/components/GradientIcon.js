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
  // bar chart (which is exactly what it was being confused for). Board 143
  // (owner-approved 2026-12-23) made the active state multi-colour — each
  // rect gets its own hue via `hue` being an array (coral/teal/purple) — and
  // turned the window dots into actual filled circles (r 0.7, opacity .92)
  // in one light colour shared across all three towers, via the `detailColor`
  // prop ('WINDOW' sentinel below), not per-tower like the fills are.
  skyline: {
    fill: [
      { type: 'rect', x: 2.5, y: 11, width: 5, height: 10, rx: 0.8 },
      { type: 'rect', x: 9.5, y: 4, width: 5, height: 17, rx: 0.8 },
      { type: 'rect', x: 16.5, y: 8, width: 5, height: 13, rx: 0.8 },
    ],
    detail: [
      { type: 'circle', cx: 5, cy: 14.5, r: 0.7, fill: 'WINDOW', fillOpacity: 0.92 },
      { type: 'circle', cx: 5, cy: 18, r: 0.7, fill: 'WINDOW', fillOpacity: 0.92 },
      { type: 'circle', cx: 12, cy: 7.5, r: 0.7, fill: 'WINDOW', fillOpacity: 0.92 },
      { type: 'circle', cx: 12, cy: 11, r: 0.7, fill: 'WINDOW', fillOpacity: 0.92 },
      { type: 'circle', cx: 12, cy: 14.5, r: 0.7, fill: 'WINDOW', fillOpacity: 0.92 },
      { type: 'circle', cx: 12, cy: 18, r: 0.7, fill: 'WINDOW', fillOpacity: 0.92 },
      { type: 'circle', cx: 19, cy: 11.5, r: 0.7, fill: 'WINDOW', fillOpacity: 0.92 },
      { type: 'circle', cx: 19, cy: 15, r: 0.7, fill: 'WINDOW', fillOpacity: 0.92 },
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

// Board 139 addendum (owner-approved 2026-12-19): the rest of the app's
// rollout. Paths are MDI's own filled glyphs (design/skyline/source/
// mdi-paths.json, from @mdi/js 7.4.47, Apache-2.0 — path data only, no
// dependency added), one `<Path>` each, same gradient/muted rendering as
// every shape above. `flag-checkered` isn't here on purpose — its only
// caller (FeaturedTargetsSummaryCard.js) has no importers anywhere, so
// design-review's own mapping skipped it as dead code.
const MDI_SHAPES = {
  archive: 'M3,3H21V7H3V3M4,8H20V21H4V8M9.5,11A0.5,0.5 0 0,0 9,11.5V13H15V11.5A0.5,0.5 0 0,0 14.5,11H9.5Z',
  'hand-wave':
    'M23 17C23 20.31 20.31 23 17 23V21.5C19.5 21.5 21.5 19.5 21.5 17H23M1 7C1 3.69 3.69 1 7 1V2.5C4.5 2.5 2.5 4.5 2.5 7H1M8 4.32L3.41 8.92C.19 12.14 .19 17.37 3.41 20.59S11.86 23.81 15.08 20.59L22.15 13.5C22.64 13.03 22.64 12.24 22.15 11.75C21.66 11.26 20.87 11.26 20.38 11.75L15.96 16.17L15.25 15.46L21.79 8.92C22.28 8.43 22.28 7.64 21.79 7.15S20.5 6.66 20 7.15L14.19 13L13.5 12.27L20.37 5.38C20.86 4.89 20.86 4.1 20.37 3.61S19.09 3.12 18.6 3.61L11.71 10.5L11 9.8L16.5 4.32C17 3.83 17 3.04 16.5 2.55S15.22 2.06 14.73 2.55L7.11 10.17C8.33 11.74 8.22 14 6.78 15.45L6.07 14.74C7.24 13.57 7.24 11.67 6.07 10.5L5.72 10.15L9.79 6.08C10.28 5.59 10.28 4.8 9.79 4.31C9.29 3.83 8.5 3.83 8 4.32Z',
  'lock-reset':
    'M12.63,2C18.16,2 22.64,6.5 22.64,12C22.64,17.5 18.16,22 12.63,22C9.12,22 6.05,20.18 4.26,17.43L5.84,16.18C7.25,18.47 9.76,20 12.64,20A8,8 0 0,0 20.64,12A8,8 0 0,0 12.64,4C8.56,4 5.2,7.06 4.71,11H7.47L3.73,14.73L0,11H2.69C3.19,5.95 7.45,2 12.63,2M15.59,10.24C16.09,10.25 16.5,10.65 16.5,11.16V15.77C16.5,16.27 16.09,16.69 15.58,16.69H10.05C9.54,16.69 9.13,16.27 9.13,15.77V11.16C9.13,10.65 9.54,10.25 10.04,10.24V9.23C10.04,7.7 11.29,6.46 12.81,6.46C14.34,6.46 15.59,7.7 15.59,9.23V10.24M12.81,7.86C12.06,7.86 11.44,8.47 11.44,9.23V10.24H14.19V9.23C14.19,8.47 13.57,7.86 12.81,7.86Z',
  'file-document':
    'M13,9H18.5L13,3.5V9M6,2H14L20,8V20A2,2 0 0,1 18,22H6C4.89,22 4,21.1 4,20V4C4,2.89 4.89,2 6,2M15,18V16H6V18H15M18,14V12H6V14H18Z',
  'shield-lock':
    'M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1M12,7C13.4,7 14.8,8.1 14.8,9.5V11C15.4,11 16,11.6 16,12.3V15.8C16,16.4 15.4,17 14.7,17H9.2C8.6,17 8,16.4 8,15.7V12.2C8,11.6 8.6,11 9.2,11V9.5C9.2,8.1 10.6,7 12,7M12,8.2C11.2,8.2 10.5,8.7 10.5,9.5V11H13.5V9.5C13.5,8.7 12.8,8.2 12,8.2Z',
  'shield-check':
    'M10,17L6,13L7.41,11.59L10,14.17L16.59,7.58L18,9M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1Z',
  'office-building':
    'M5,3V21H11V17.5H13V21H19V3H5M7,5H9V7H7V5M11,5H13V7H11V5M15,5H17V7H15V5M7,9H9V11H7V9M11,9H13V11H11V9M15,9H17V11H15V9M7,13H9V15H7V13M11,13H13V15H11V13M15,13H17V15H15V13M7,17H9V19H7V17M15,17H17V19H15V17Z',
  'flag-variant': 'M6,3A1,1 0 0,1 7,4V4.88C8.06,4.44 9.5,4 11,4C14,4 14,6 16,6C19,6 20,4 20,4V12C20,12 19,14 16,14C13,14 13,12 11,12C8,12 7,14 7,14V21H5V4A1,1 0 0,1 6,3Z',
  'alert-circle': 'M13,13H11V7H13M13,17H11V15H13M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2Z',
  alert: 'M13 14H11V9H13M13 18H11V16H13M1 21H23L12 2L1 21Z',
  'cloud-off':
    'M19.8 22.6L17.15 20H6.5Q4.2 20 2.6 18.4T1 14.5Q1 12.58 2.19 11.08 3.38 9.57 5.25 9.15 5.33 8.95 5.4 8.76 5.5 8.57 5.55 8.35L1.4 4.2L2.8 2.8L21.2 21.2M21.6 18.75L8.05 5.23Q8.93 4.63 9.91 4.31 10.9 4 12 4 14.93 4 16.96 6.04 19 8.07 19 11 20.73 11.2 21.86 12.5 23 13.78 23 15.5 23 16.5 22.63 17.31 22.25 18.15 21.6 18.75Z',
  'account-group':
    'M12,5.5A3.5,3.5 0 0,1 15.5,9A3.5,3.5 0 0,1 12,12.5A3.5,3.5 0 0,1 8.5,9A3.5,3.5 0 0,1 12,5.5M5,8C5.56,8 6.08,8.15 6.53,8.42C6.38,9.85 6.8,11.27 7.66,12.38C7.16,13.34 6.16,14 5,14A3,3 0 0,1 2,11A3,3 0 0,1 5,8M19,8A3,3 0 0,1 22,11A3,3 0 0,1 19,14C17.84,14 16.84,13.34 16.34,12.38C17.2,11.27 17.62,9.85 17.47,8.42C17.92,8.15 18.44,8 19,8M5.5,18.25C5.5,16.18 8.41,14.5 12,14.5C15.59,14.5 18.5,16.18 18.5,18.25V20H5.5V18.25M0,20V18.5C0,17.11 1.89,15.94 4.45,15.6C3.86,16.28 3.5,17.22 3.5,18.25V20H0M24,20H20.5V18.25C20.5,17.22 20.14,16.28 19.55,15.6C22.11,15.94 24,17.11 24,18.5V20Z',
  'account-multiple':
    'M16 17V19H2V17S2 13 9 13 16 17 16 17M12.5 7.5A3.5 3.5 0 1 0 9 11A3.5 3.5 0 0 0 12.5 7.5M15.94 13A5.32 5.32 0 0 1 18 17V19H22V17S22 13.37 15.94 13M15 4A3.39 3.39 0 0 0 13.07 4.59A5 5 0 0 1 13.07 10.41A3.39 3.39 0 0 0 15 11A3.5 3.5 0 0 0 15 4Z',
  'account-multiple-plus':
    'M19 17V19H7V17S7 13 13 13 19 17 19 17M16 8A3 3 0 1 0 13 11A3 3 0 0 0 16 8M19.2 13.06A5.6 5.6 0 0 1 21 17V19H24V17S24 13.55 19.2 13.06M18 5A2.91 2.91 0 0 0 17.11 5.14A5 5 0 0 1 17.11 10.86A2.91 2.91 0 0 0 18 11A3 3 0 0 0 18 5M8 10H5V7H3V10H0V12H3V15H5V12H8Z',
  'account-plus':
    'M15,14C12.33,14 7,15.33 7,18V20H23V18C23,15.33 17.67,14 15,14M6,10V7H4V10H1V12H4V15H6V12H9V10M15,12A4,4 0 0,0 19,8A4,4 0 0,0 15,4A4,4 0 0,0 11,8A4,4 0 0,0 15,12Z',
  'chat-processing':
    'M12,3C17.5,3 22,6.58 22,11C22,15.42 17.5,19 12,19C10.76,19 9.57,18.82 8.47,18.5C5.55,21 2,21 2,21C4.33,18.67 4.7,17.1 4.75,16.5C3.05,15.07 2,13.13 2,11C2,6.58 6.5,3 12,3M17,12V10H15V12H17M13,12V10H11V12H13M9,12V10H7V12H9Z',
  delete: 'M19,4H15.5L14.5,3H9.5L8.5,4H5V6H19M6,19A2,2 0 0,0 8,21H16A2,2 0 0,0 18,19V7H6V19Z',
  'trash-can': 'M9,3V4H4V6H5V19A2,2 0 0,0 7,21H17A2,2 0 0,0 19,19V6H20V4H15V3H9M9,8H11V17H9V8M13,8H15V17H13V8Z',
  'account-off':
    'M12,4A4,4 0 0,1 16,8C16,9.95 14.6,11.58 12.75,11.93L8.07,7.25C8.42,5.4 10.05,4 12,4M12.28,14L18.28,20L20,21.72L18.73,23L15.73,20H4V18C4,16.16 6.5,14.61 9.87,14.14L2.78,7.05L4.05,5.78L12.28,14M20,18V19.18L15.14,14.32C18,14.93 20,16.35 20,18Z',
  restore:
    'M13,3A9,9 0 0,0 4,12H1L4.89,15.89L4.96,16.03L9,12H6A7,7 0 0,1 13,5A7,7 0 0,1 20,12A7,7 0 0,1 13,19C11.07,19 9.32,18.21 8.06,16.94L6.64,18.36C8.27,20 10.5,21 13,21A9,9 0 0,0 22,12A9,9 0 0,0 13,3Z',
  'code-json':
    'M5,3H7V5H5V10A2,2 0 0,1 3,12A2,2 0 0,1 5,14V19H7V21H5C3.93,20.73 3,20.1 3,19V15A2,2 0 0,0 1,13H0V11H1A2,2 0 0,0 3,9V5A2,2 0 0,1 5,3M19,3A2,2 0 0,1 21,5V9A2,2 0 0,0 23,11H24V13H23A2,2 0 0,0 21,15V19A2,2 0 0,1 19,21H17V19H19V14A2,2 0 0,1 21,12A2,2 0 0,1 19,10V5H17V3H19M12,15A1,1 0 0,1 13,16A1,1 0 0,1 12,17A1,1 0 0,1 11,16A1,1 0 0,1 12,15M8,15A1,1 0 0,1 9,16A1,1 0 0,1 8,17A1,1 0 0,1 7,16A1,1 0 0,1 8,15M16,15A1,1 0 0,1 17,16A1,1 0 0,1 16,17A1,1 0 0,1 15,16A1,1 0 0,1 16,15Z',
  table: 'M5,4H19A2,2 0 0,1 21,6V18A2,2 0 0,1 19,20H5A2,2 0 0,1 3,18V6A2,2 0 0,1 5,4M5,8V12H11V8H5M13,8V12H19V8H13M5,14V18H11V14H5M13,14V18H19V14H13Z',
  'calendar-range':
    'M9,10H7V12H9V10M13,10H11V12H13V10M17,10H15V12H17V10M19,3H18V1H16V3H8V1H6V3H5C3.89,3 3,3.9 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5A2,2 0 0,0 19,3M19,19H5V8H19V19Z',
  'calendar-month':
    'M9,10V12H7V10H9M13,10V12H11V10H13M17,10V12H15V10H17M19,3A2,2 0 0,1 21,5V19A2,2 0 0,1 19,21H5C3.89,21 3,20.1 3,19V5A2,2 0 0,1 5,3H6V1H8V3H16V1H18V3H19M19,19V8H5V19H19M9,14V16H7V14H9M13,14V16H11V14H13M17,14V16H15V14H17Z',
  clock: 'M12,2A10,10 0 0,0 2,12A10,10 0 0,0 12,22A10,10 0 0,0 22,12A10,10 0 0,0 12,2M16.2,16.2L11,13V7H12.5V12.2L17,14.9L16.2,16.2Z',
  email: 'M20,8L12,13L4,8V6L12,11L20,6M20,4H4C2.89,4 2,4.89 2,6V18A2,2 0 0,0 4,20H20A2,2 0 0,0 22,18V6C22,4.89 21.1,4 20,4Z',
  send: 'M2,21L23,12L2,3V10L17,12L2,14V21Z',
  'share-variant':
    'M18,16.08C17.24,16.08 16.56,16.38 16.04,16.85L8.91,12.7C8.96,12.47 9,12.24 9,12C9,11.76 8.96,11.53 8.91,11.3L15.96,7.19C16.5,7.69 17.21,8 18,8A3,3 0 0,0 21,5A3,3 0 0,0 18,2A3,3 0 0,0 15,5C15,5.24 15.04,5.47 15.09,5.7L8.04,9.81C7.5,9.31 6.79,9 6,9A3,3 0 0,0 3,12A3,3 0 0,0 6,15C6.79,15 7.5,14.69 8.04,14.19L15.16,18.34C15.11,18.55 15.08,18.77 15.08,19C15.08,20.61 16.39,21.91 18,21.91C19.61,21.91 20.92,20.61 20.92,19A2.92,2.92 0 0,0 18,16.08Z',
  repeat: 'M17,17H7V14L3,18L7,22V19H19V13H17M7,7H17V10L21,6L17,2V5H5V11H7V7Z',
  at: 'M12,15C12.81,15 13.5,14.7 14.11,14.11C14.7,13.5 15,12.81 15,12C15,11.19 14.7,10.5 14.11,9.89C13.5,9.3 12.81,9 12,9C11.19,9 10.5,9.3 9.89,9.89C9.3,10.5 9,11.19 9,12C9,12.81 9.3,13.5 9.89,14.11C10.5,14.7 11.19,15 12,15M12,2C14.75,2 17.1,3 19.05,4.95C21,6.9 22,9.25 22,12V13.45C22,14.45 21.65,15.3 21,16C20.3,16.67 19.5,17 18.5,17C17.3,17 16.31,16.5 15.56,15.5C14.56,16.5 13.38,17 12,17C10.63,17 9.45,16.5 8.46,15.54C7.5,14.55 7,13.38 7,12C7,10.63 7.5,9.45 8.46,8.46C9.45,7.5 10.63,7 12,7C13.38,7 14.55,7.5 15.54,8.46C16.5,9.45 17,10.63 17,12V13.45C17,13.86 17.16,14.22 17.46,14.53C17.76,14.84 18.11,15 18.5,15C18.92,15 19.27,14.84 19.57,14.53C19.87,14.22 20,13.86 20,13.45V12C20,9.81 19.23,7.93 17.65,6.35C16.07,4.77 14.19,4 12,4C9.81,4 7.93,4.77 6.35,6.35C4.77,7.93 4,9.81 4,12C4,14.19 4.77,16.07 6.35,17.65C7.93,19.23 9.81,20 12,20H17V22H12C9.25,22 6.9,21 4.95,19.05C3,17.1 2,14.75 2,12C2,9.25 3,6.9 4.95,4.95C6.9,3 9.25,2 12,2Z',
  'image-plus':
    'M18 15V18H15V20H18V23H20V20H23V18H20V15H18M13.3 21H5C3.9 21 3 20.1 3 19V5C3 3.9 3.9 3 5 3H19C20.1 3 21 3.9 21 5V13.3C20.4 13.1 19.7 13 19 13C17.9 13 16.8 13.3 15.9 13.9L14.5 12L11 16.5L8.5 13.5L5 18H13.1C13 18.3 13 18.7 13 19C13 19.7 13.1 20.4 13.3 21Z',
  'file-plus':
    'M14 2H6C4.89 2 4 2.89 4 4V20C4 21.11 4.89 22 6 22H13.81C13.28 21.09 13 20.05 13 19C13 15.69 15.69 13 19 13C19.34 13 19.67 13.03 20 13.08V8L14 2M13 9V3.5L18.5 9H13M23 20H20V23H18V20H15V18H18V15H20V18H23V20Z',
  snowflake:
    'M20.79,13.95L18.46,14.57L16.46,13.44V10.56L18.46,9.43L20.79,10.05L21.31,8.12L19.54,7.65L20,5.88L18.07,5.36L17.45,7.69L15.45,8.82L13,7.38V5.12L14.71,3.41L13.29,2L12,3.29L10.71,2L9.29,3.41L11,5.12V7.38L8.5,8.82L6.5,7.69L5.92,5.36L4,5.88L4.47,7.65L2.7,8.12L3.22,10.05L5.55,9.43L7.55,10.56V13.45L5.55,14.58L3.22,13.96L2.7,15.89L4.47,16.36L4,18.12L5.93,18.64L6.55,16.31L8.55,15.18L11,16.62V18.88L9.29,20.59L10.71,22L12,20.71L13.29,22L14.7,20.59L13,18.88V16.62L15.5,15.17L17.5,16.3L18.12,18.63L20,18.12L19.53,16.35L21.3,15.88L20.79,13.95M9.5,10.56L12,9.11L14.5,10.56V13.44L12,14.89L9.5,13.44V10.56Z',
  'weather-partly-cloudy':
    'M12.74,5.47C15.1,6.5 16.35,9.03 15.92,11.46C17.19,12.56 18,14.19 18,16V16.17C18.31,16.06 18.65,16 19,16A3,3 0 0,1 22,19A3,3 0 0,1 19,22H6A4,4 0 0,1 2,18A4,4 0 0,1 6,14H6.27C5,12.45 4.6,10.24 5.5,8.26C6.72,5.5 9.97,4.24 12.74,5.47M11.93,7.3C10.16,6.5 8.09,7.31 7.31,9.07C6.85,10.09 6.93,11.22 7.41,12.13C8.5,10.83 10.16,10 12,10C12.7,10 13.38,10.12 14,10.34C13.94,9.06 13.18,7.86 11.93,7.3M13.55,3.64C13,3.4 12.45,3.23 11.88,3.12L14.37,1.82L15.27,4.71C14.76,4.29 14.19,3.93 13.55,3.64M6.09,4.44C5.6,4.79 5.17,5.19 4.8,5.63L4.91,2.82L7.87,3.5C7.25,3.71 6.65,4.03 6.09,4.44M18,9.71C17.91,9.12 17.78,8.55 17.59,8L19.97,9.5L17.92,11.73C18.03,11.08 18.05,10.4 18,9.71M3.04,11.3C3.11,11.9 3.24,12.47 3.43,13L1.06,11.5L3.1,9.28C3,9.93 2.97,10.61 3.04,11.3M19,18H16V16A4,4 0 0,0 12,12A4,4 0 0,0 8,16H6A2,2 0 0,0 4,18A2,2 0 0,0 6,20H19A1,1 0 0,0 20,19A1,1 0 0,0 19,18Z',
  logout: 'M17 7L15.59 8.41L18.17 11H8V13H18.17L15.59 15.58L17 17L22 12M4 5H12V3H4C2.9 3 2 3.9 2 5V19C2 20.1 2.9 21 4 21H12V19H4V5Z',
  pencil: 'M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z',
};

Object.entries(MDI_SHAPES).forEach(([name, d]) => {
  SHAPES[name] = { fill: [{ type: 'path', d }], detail: [] };
});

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
 * required when `active` — or an array of one hex per `shape.fill` entry for
 * board 143's one multi-colour exception (the Skyline tab icon's three
 * towers). `detailColor`: the shape's 'WINDOW'-sentinel detail colour
 * (skylineIconWindowColor[mode]) — only the skyline shape uses it.
 * `mutedColor`: flat fill used when `active` is false. */
export default function GradientIcon({ name, size = 22, active = true, hue, mutedColor = '#A3ADB8', detailColor }) {
  const baseId = `gi-${useId()}`;
  const shape = SHAPES[name];
  if (!shape) return null;

  const strokeShape = Boolean(shape.strokeShape);
  const hues = Array.isArray(hue) ? hue : null;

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
              fill: el.fill === 'HUE' || el.fill === 'WINDOW' || el.fill === '#fff' ? mutedColor : el.fill,
              stroke: el.stroke === 'HUE' || el.stroke === 'WINDOW' || el.stroke === '#fff' ? mutedColor : el.stroke,
            },
            `d${i}`,
          ),
        )}
      </Svg>
    );
  }

  // Multi-colour case (board 143): one gradient per fill element instead of
  // one shared gradient for the whole group — each rect gets its own
  // <Defs>/fill rather than a single wrapping <G fill={url(...)}>.
  if (hues) {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Defs>
          {hues.map((h, i) => {
            const [top, bottom] = gradientIconStops(h);
            return (
              <LinearGradient key={`grad${i}`} id={`${baseId}-${i}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={top} />
                <Stop offset="1" stopColor={bottom} />
              </LinearGradient>
            );
          })}
        </Defs>
        {shape.fill.map((el, i) => {
          const [, , edge] = gradientIconStops(hues[i] ?? hues[hues.length - 1]);
          return renderShape({ ...el, fill: `url(#${baseId}-${i})`, stroke: edge, strokeWidth: 0.8, strokeLinejoin: 'round' }, `f${i}`);
        })}
        {shape.detail.map((el, i) =>
          renderShape(
            { ...el, fill: el.fill === 'WINDOW' ? detailColor : el.fill, stroke: el.stroke === 'WINDOW' ? detailColor : el.stroke },
            `d${i}`,
          ),
        )}
      </Svg>
    );
  }

  const [top, bottom, edge] = gradientIconStops(hue);
  const groupProps = strokeShape
    ? { fill: 'none', stroke: `url(#${baseId})`, strokeWidth: 2.2 }
    : { fill: `url(#${baseId})`, stroke: edge, strokeWidth: 0.8, strokeLinejoin: 'round' };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Defs>
        <LinearGradient id={baseId} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={top} />
          <Stop offset="1" stopColor={bottom} />
        </LinearGradient>
      </Defs>
      <G {...groupProps}>{shape.fill.map((el, i) => renderShape(el, `f${i}`))}</G>
      {shape.detail.map((el, i) =>
        renderShape(
          {
            ...el,
            fill: el.fill === 'HUE' ? hue : el.fill === 'WINDOW' ? detailColor : el.fill,
            stroke: el.stroke === 'HUE' ? hue : el.stroke === 'WINDOW' ? detailColor : el.stroke,
          },
          `d${i}`,
        ),
      )}
    </Svg>
  );
}
