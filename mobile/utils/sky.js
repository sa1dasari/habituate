/**
 * Pure mapping from local time (and, once Phase 2 wires location, weather) to
 * a sky kind for the skyline backdrop (SKYLINE.md section 7). No React, no
 * I/O, no clock reads — the caller passes `now`.
 */
import { skyGradients } from '../theme';

export const SKY_KINDS = ['dawn', 'day', 'overcast', 'rain', 'snow', 'night'];

/**
 * Fixed fallback windows used when sunrise/sunset aren't known (no location
 * permission yet, or Phase 1/the dev screen, which doesn't wire location at
 * all). Dusk has no window of its own — it folds into night per SKYLINE.md
 * section 7 ("dusk folded into night 18 to 5").
 */
const FALLBACK_DAWN_START = 5;
const FALLBACK_DAY_START = 8;
const FALLBACK_NIGHT_START = 18;

function timeBasedKind(now, sunrise, sunset) {
  const hour = now.getHours() + now.getMinutes() / 60;

  if (sunrise instanceof Date && sunset instanceof Date) {
    const sunriseHour = sunrise.getHours() + sunrise.getMinutes() / 60;
    const sunsetHour = sunset.getHours() + sunset.getMinutes() / 60;
    const dawnStart = sunriseHour - 1;
    if (hour >= dawnStart && hour < sunriseHour) return 'dawn';
    if (hour >= sunriseHour && hour < sunsetHour) return 'day';
    return 'night';
  }

  if (hour >= FALLBACK_DAWN_START && hour < FALLBACK_DAY_START) return 'dawn';
  if (hour >= FALLBACK_DAY_START && hour < FALLBACK_NIGHT_START) return 'day';
  return 'night';
}

/**
 * Weather code taxonomy is deliberately loose (string match, case
 * insensitive) rather than tied to one provider's numeric codes — the
 * provider is still an open decision (SKYLINE.md section 14 #2), so this
 * stays provider-agnostic until Phase 2 picks one and adapts its codes to
 * this vocabulary at the call site.
 */
function weatherOverride(weatherCode) {
  if (!weatherCode) return null;
  const code = String(weatherCode).toLowerCase();
  if (/thunder|storm|drizzle|rain/.test(code)) return 'rain';
  if (/snow|sleet/.test(code)) return 'snow';
  if (/fog|mist|haze|cloud|overcast/.test(code)) return 'overcast';
  if (/clear|sun/.test(code)) return null; // defer to the time-based sky
  return null;
}

/**
 * @param {{ now: Date, sunrise?: Date, sunset?: Date, weatherCode?: string }} input
 * @returns {'dawn'|'day'|'overcast'|'rain'|'snow'|'night'}
 */
export function skyKind({ now, sunrise, sunset, weatherCode } = {}) {
  const at = now instanceof Date ? now : new Date();
  const base = timeBasedKind(at, sunrise, sunset);

  const override = weatherOverride(weatherCode);
  if (!override) return base;

  // Weather never overrides night — rain/snow/overcast at night still just
  // reads as night (no separate "rainy night" kind in the section 7 list).
  if (base === 'night') return 'night';
  return override;
}

// Perceived brightness (ITU-R BT.601 luma), 0 (black) to 1 (white) — good
// enough for a binary dark/light text decision, not meant for anything more
// precise than that.
function luminance(hex) {
  const n = parseInt(hex.replace('#', ''), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/**
 * Colors for anything painted directly on the sky backdrop — tower labels,
 * the Weekly & Monthly tab's habit name/meta/tile captions/"Add for
 * another day" link — none of which have a card of their own behind them.
 * These follow the sky's own actual rendered brightness, not a fixed
 * per-kind category and not the app's light/dark theme setting on its own
 * (owner decision 2026-12-04, boards 107/108 — supersedes an earlier
 * always-light-text attempt that broke legibility on a bright day sky).
 *
 * Checking the kind alone isn't enough, though — the owner found "dawn" (and
 * the same bug applies to "rain") rendering with light text on a light
 * background in LIGHT theme: skyGradients.light.dawn is a pale peach/pink,
 * nothing like dark theme's dawn (deep purple to muted mauve), but a fixed
 * kind -> light-or-dark-text table can't tell the two apart. Deriving the
 * decision from the real gradient's bottom stop instead — where this text
 * actually sits, near the towers/horizon, not the top of the sky — makes it
 * self-correcting if the gradient values themselves change later, which
 * they have, repeatedly, this same session.
 */
export function skyTextColors(kind, mode) {
  const stops = skyGradients[mode]?.[kind] || skyGradients.dark[kind] || skyGradients.dark.day;
  // The actual bottom of the gradient, not a hardcoded index — day (board
  // 114) is now 4 stops, so index 1 would read its still-blue second stop
  // instead of the real horizon color and pick the wrong text color.
  const isLightBackdrop = luminance(stops[stops.length - 1]) > 0.55;
  return isLightBackdrop
    ? { main: '#15202B', meta: '#2E3C4A', link: '#B45309' }
    : { main: '#F2F4F6', meta: '#E4E7EB', link: '#FF8A5C' };
}
