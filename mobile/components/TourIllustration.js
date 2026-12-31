import React from 'react';
import Svg, { Circle, Defs, G, Line, LinearGradient, Path, Polygon, Rect, Stop, Text as SvgText } from 'react-native-svg';

/**
 * Drawn skyline illustrations for the 4 onboarding tour steps (board 129).
 * Deliberately drawn scenes, not screenshots — the owner's call (board 129
 * sign-off) so the art doesn't drift out of sync with the real UI. Shapes,
 * colours and layout are ported 1:1 from the board's own generator
 * (design/skyline/source/tour129.html + shot129.js) — keep this file in sync
 * with that source if the board is ever revised; don't hand-tune values here
 * independently of it.
 */

const W = 310;
const H = 384;
const GY = H - 44;

const PALETTES = {
  dark: {
    s0: '#0A0F2A',
    s1: '#1B2150',
    tw: ['#14B8A6', '#FF8A5C', '#F2C14E', '#A78BFA'],
    win: '#FFE9B0',
    dk: '#1B2430',
    ink: '#F2F4F6',
    card: '#161B21',
    mu: '#A3ADB8',
    am: '#F2C14E',
    ground: '#070A10',
    groundOpacity: 1,
    avatarLetter: '#1B1608',
    tapDot: '#1B1608',
    rowBorder: '#2F3944',
    handle: '#3A4552',
  },
  light: {
    s0: '#9CC3EE',
    s1: '#FFD9BF',
    tw: ['#0F9D8E', '#E4663A', '#C98A0A', '#7C5CD6'],
    win: '#FFE9B0',
    dk: '#1B2430',
    ink: '#15202B',
    card: '#FFFFFF',
    mu: '#5B6B7A',
    am: '#B45309',
    ground: '#7FA3CB',
    groundOpacity: 0.55,
    avatarLetter: '#1B1608',
    tapDot: '#FFFFFF',
    rowBorder: '#C5D0DC',
    handle: '#C5D0DC',
  },
};

function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * factor);
  const g = Math.round(((n >> 8) & 255) * factor);
  const b = Math.round((n & 255) * factor);
  const clamp = (v) => Math.min(255, v).toString(16).padStart(2, '0');
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

/** One isometric tower. `lit` is how many of the top floors show lit
 * windows (the rest show dark ones) — mirrors a real tower's current-run
 * windows. `dash` draws a dashed open-floor outline around the top floor. */
function Tower({ x, by, w, n, col, lit = n, dash = false, fh = 18, keyPrefix }) {
  const d = w * 0.28;
  const h = n * fh;
  const sideFill = shade(col, 0.62);
  const roofFill = shade(col, 1.18);
  const lineStroke = shade(col, 0.8);

  const floors = [];
  for (let i = 0; i < n; i += 1) {
    const y = by - (i + 1) * fh;
    const on = i >= n - lit;
    const winFill = on ? '#FFE9B0' : '#1B2430';
    floors.push(
      <Rect key={`${keyPrefix}-wl-${i}`} x={x + w * 0.2} y={y + fh * 0.3} width={w * 0.2} height={fh * 0.4} rx={1.5} fill={winFill} />,
      <Rect key={`${keyPrefix}-wr-${i}`} x={x + w * 0.6} y={y + fh * 0.3} width={w * 0.2} height={fh * 0.4} rx={1.5} fill={winFill} />,
      <Line key={`${keyPrefix}-ln-${i}`} x1={x} x2={x + w} y1={y} y2={y} stroke={lineStroke} strokeWidth={1} />,
    );
  }

  return (
    <G key={keyPrefix}>
      <Polygon
        points={`${x + w},${by} ${x + w + d},${by - d * 0.6} ${x + w + d},${by - h - d * 0.6} ${x + w},${by - h}`}
        fill={sideFill}
      />
      <Rect x={x} y={by - h} width={w} height={h} fill={col} />
      {floors}
      <Polygon
        points={`${x},${by - h} ${x + w},${by - h} ${x + w + d},${by - h - d * 0.6} ${x + d},${by - h - d * 0.6}`}
        fill={roofFill}
      />
      {dash ? (
        <Path
          d={`M${x} ${by - h} v${-fh} h${w} v${fh} M${x} ${by - h - fh} l${d} ${-d * 0.6} h${w} l${-d} ${d * 0.6} M${x + w} ${by - h - fh} l${d} ${-d * 0.6} v${fh}`}
          fill="none"
          stroke={col}
          strokeWidth={1.6}
          strokeDasharray="4 3"
          opacity={0.9}
        />
      ) : null}
    </G>
  );
}

function Sky({ mode, P }) {
  const stars = [];
  if (mode === 'dark') {
    for (let i = 0; i < 30; i += 1) {
      stars.push(
        <Circle
          key={`star-${i}`}
          cx={(i * 89) % W}
          cy={(i * 47) % 200 + 8}
          r={i % 3 ? 0.9 : 1.4}
          fill="#DFE6FF"
          opacity={0.35 + (i % 4) * 0.15}
        />,
      );
    }
  }
  return (
    <G>
      <Defs>
        <LinearGradient id="sky-gradient" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={P.s0} />
          <Stop offset="1" stopColor={P.s1} />
        </LinearGradient>
      </Defs>
      <Rect width={W} height={H} fill="url(#sky-gradient)" />
      {mode === 'dark' ? (
        <>
          {stars}
          <Path d="M262 40a16 16 0 1 0 14 24a13 13 0 0 1 -14 -24z" fill="#E8E3C8" opacity={0.85} />
        </>
      ) : (
        <>
          <Circle cx={262} cy={52} r={20} fill="#FFE28A" />
          <G fill="#FFFFFF" opacity={0.85}>
            <Circle cx={60} cy={60} r={10} />
            <Circle cx={80} cy={52} r={11} />
          </G>
        </>
      )}
      <Rect y={H - 44} width={W} height={44} fill={P.ground} opacity={P.groundOpacity} />
    </G>
  );
}

function SceneSkyline(P) {
  return (
    <>
      <Tower keyPrefix="s0-t0" x={36} by={GY} w={54} n={9} col={P.tw[1]} lit={3} />
      <Tower keyPrefix="s0-t1" x={110} by={GY} w={54} n={14} col={P.tw[0]} lit={6} />
      <Tower keyPrefix="s0-t2" x={184} by={GY} w={54} n={6} col={P.tw[2]} lit={2} dash />
      <Tower keyPrefix="s0-t3" x={246} by={GY} w={40} n={8} col={P.tw[3]} lit={4} />
    </>
  );
}

function SceneHoldToBuild(P) {
  const cx = 143;
  const cy = GY - 8 * 18 - 16;
  return (
    <>
      <Tower keyPrefix="s1-t0" x={34} by={GY} w={50} n={12} col={P.tw[0]} lit={5} />
      <Tower keyPrefix="s1-t1" x={206} by={GY} w={50} n={8} col={P.tw[3]} lit={3} />
      <Tower keyPrefix="s1-t2" x={108} by={GY} w={70} n={8} col={P.tw[1]} lit={3} dash />
      <Circle cx={cx} cy={cy} r={34} fill="none" stroke={P.am} strokeOpacity={0.28} strokeWidth={6} />
      <Path
        d={`M${cx} ${cy - 34} A34 34 0 1 1 ${cx - 24} ${cy + 24}`}
        fill="none"
        stroke={P.am}
        strokeWidth={6}
        strokeLinecap="round"
      />
      <Circle cx={cx} cy={cy} r={14} fill={P.am} opacity={0.9} />
      <Circle cx={cx} cy={cy} r={5} fill={P.tapDot} />
    </>
  );
}

function SceneTapTower(P) {
  const by = GY - 110;
  const handleFill = P.handle;
  const borderColor = P.rowBorder;
  const dotCx = 118;
  const dotCy = GY - 110 - 150;
  return (
    <>
      <Tower keyPrefix="s2-t0" x={26} by={by} w={46} n={6} col={P.tw[0]} lit={3} />
      <Tower keyPrefix="s2-t1" x={86} by={by} w={46} n={9} col={P.tw[1]} lit={5} />
      <Tower keyPrefix="s2-t2" x={146} by={by} w={46} n={5} col={P.tw[2]} lit={2} />
      <Tower keyPrefix="s2-t3" x={206} by={by} w={46} n={7} col={P.tw[3]} lit={4} />
      <Rect x={0} y={H - 170} width={W} height={190} rx={24} fill={P.card} />
      <Rect x={W / 2 - 20} y={H - 162} width={40} height={4} rx={2} fill={handleFill} />
      <Rect x={20} y={H - 140} width={140} height={12} rx={6} fill={P.ink} opacity={0.85} />
      <Rect x={20} y={H - 118} width={90} height={8} rx={4} fill={P.mu} opacity={0.6} />
      {[0, 1].map((r) =>
        [0, 1].map((c) => (
          <Rect
            key={`pill-${r}-${c}`}
            x={20 + c * 140}
            y={H - 96 + r * 44}
            width={130}
            height={36}
            rx={18}
            fill="none"
            stroke={borderColor}
            strokeWidth={1.5}
          />
        )),
      )}
      <Circle cx={dotCx} cy={dotCy} r={20} fill={P.am} opacity={0.25} />
      <Circle cx={dotCx} cy={dotCy} r={9} fill={P.am} />
    </>
  );
}

function SceneProfile(P, mode) {
  const pageBg = mode === 'light' ? '#EAF0F7' : '#0F1216';
  const rowBg = P.card;
  const rows = [
    ['Accessibility', 'Tap to build: Off'],
    ['Privacy', 'Profile: Private'],
    ['Notifications', 'Reminders: On'],
  ];
  return (
    <>
      <Rect width={W} height={H} fill={pageBg} />
      <SvgText x={18} y={38} fontFamily="Nunito" fontWeight="800" fontSize={22} fill={P.ink}>
        Profile
      </SvgText>
      <Circle cx={42} cy={82} r={22} fill={P.tw[1]} />
      <SvgText x={42} y={90} textAnchor="middle" fontFamily="Nunito" fontWeight="800" fontSize={22} fill={P.avatarLetter}>
        A
      </SvgText>
      <SvgText x={76} y={78} fontFamily="Nunito" fontWeight="800" fontSize={16} fill={P.ink}>
        Alex
      </SvgText>
      <SvgText x={76} y={96} fontFamily="Nunito" fontSize={12} fill={P.mu}>
        {'@alex · Profile: Private'}
      </SvgText>
      <Rect x={12} y={120} width={286} height={96} rx={16} fill={rowBg} />
      <SvgText x={26} y={142} fontFamily="Nunito" fontWeight="700" fontSize={12} fill={P.mu}>
        Your skyline so far
      </SvgText>
      <Tower keyPrefix="s3-t0" x={30} by={204} w={26} n={3} col={P.tw[1]} lit={2} fh={10} />
      <Tower keyPrefix="s3-t1" x={80} by={204} w={26} n={5} col={P.tw[0]} lit={3} fh={10} />
      <Tower keyPrefix="s3-t2" x={130} by={204} w={26} n={2} col={P.tw[2]} lit={1} fh={10} />
      <Tower keyPrefix="s3-t3" x={180} by={204} w={26} n={4} col={P.tw[3]} lit={2} fh={10} />
      {rows.map((row, k) => {
        const y = 228 + k * 52;
        return (
          <G key={`row-${k}`}>
            <Rect x={12} y={y} width={286} height={44} rx={14} fill={rowBg} />
            <SvgText x={26} y={y + 19} fontFamily="Nunito" fontWeight="800" fontSize={13} fill={P.ink}>
              {row[0]}
            </SvgText>
            <SvgText x={26} y={y + 35} fontFamily="Nunito" fontSize={11} fill={P.mu}>
              {row[1]}
            </SvgText>
            <Path d={`M276 ${y + 16} l6 6 l-6 6`} fill="none" stroke={P.mu} strokeWidth={2} strokeLinecap="round" />
          </G>
        );
      })}
      <Rect
        x={10}
        y={224 + 52 * 2 - 2}
        width={290}
        height={50}
        rx={16}
        fill="none"
        stroke={P.am}
        strokeWidth={2.5}
        strokeDasharray="5 4"
      />
    </>
  );
}

const SCENES = [SceneSkyline, SceneHoldToBuild, SceneTapTower, SceneProfile];

/** `picture`: 0-3, matching TOUR_STEPS[i].picture. `mode`: 'dark' | 'light'. */
export default function TourIllustration({ picture, mode }) {
  const P = PALETTES[mode] || PALETTES.dark;
  const Scene = SCENES[picture] || SCENES[0];
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${W} ${H}`}>
      <Sky mode={mode} P={P} />
      {picture === 3 ? Scene(P, mode) : Scene(P)}
    </Svg>
  );
}
