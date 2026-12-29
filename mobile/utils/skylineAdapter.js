import { toDateKey } from './date';
import { sumValueForDay } from './dayStats';
import { cadenceTarget, hasDailyTarget, isCountMode } from './cadence';
import { currentSegmentStart } from './towerAge';
import { resolveHabitColor } from '../constants/towerColors';

/**
 * Converts a hydrated habit (useHabits.js's shape: id, name, category,
 * checkIns, streak, longestStreak, createdAt, trackingMode, cadence*) into
 * utils/skylineScene.js's input shape (SKYLINE.md section 8). Kept out of
 * skylineScene.js on purpose — the engine's "streaks are given, not
 * recomputed" property is what keeps it pure and testable; this is the one
 * place that bridges real data into it.
 *
 * Does not recompute streak length: `currentRun` is `habit.streak` as-is.
 * `bestRun`'s length is `habit.longestStreak` as-is too — the only thing
 * derived here is which calendar days that run actually covers, so the
 * engine knows where to draw the ledge. See deriveBestRunWindow below.
 */

/** A day counts as "set" by the same rule dayStats.js's computeDayStats
 * already uses: a non-daily-target habit is set on any day it was logged at
 * all; a daily-target COUNT habit needs the day's sum to meet its target;
 * a daily-target BOOLEAN habit is set on any day it was logged. */
function isDaySet(habit, day) {
  if (!hasDailyTarget(habit)) return sumValueForDay(habit, day) > 0;
  if (isCountMode(habit)) return sumValueForDay(habit, day) >= cadenceTarget(habit);
  return sumValueForDay(habit, day) > 0;
}

function checkInDaySet(habit) {
  const candidateDays = new Set((habit.checkIns || []).map((ci) => toDateKey(ci.occurredAt)));
  const setDays = new Set();
  candidateDays.forEach((day) => {
    if (isDaySet(habit, day)) setDays.add(day);
  });
  return setDays;
}

function nextDayKey(dayKey) {
  const d = new Date(`${dayKey}T00:00:00`);
  d.setDate(d.getDate() + 1);
  return toDateKey(d);
}

function daysBetweenInclusive(startKey, endKey) {
  const start = new Date(`${startKey}T00:00:00`);
  const end = new Date(`${endKey}T00:00:00`);
  return Math.round((end - start) / 86400000) + 1;
}

/**
 * Finds a calendar-consecutive run of "set" days whose length exactly
 * matches `habit.longestStreak`, preferring the most recent such run.
 * Returns null — never a guess — when no window in the loaded check-ins
 * matches: the server's count can reflect days this client hasn't fetched,
 * or (for a COUNT habit) a target the day-key set doesn't cleanly reflect.
 * buildScene already skips the ledge when bestRun is null/absent.
 */
export function deriveBestRunWindow(habit, setDays) {
  const length = habit.longestStreak;
  if (!length || length <= 0) return null;

  const sorted = [...setDays].sort();
  const runs = [];
  let runStart = null;
  let prev = null;
  sorted.forEach((day) => {
    if (!(prev && nextDayKey(prev) === day)) {
      if (runStart) runs.push({ startDate: runStart, endDate: prev });
      runStart = day;
    }
    prev = day;
  });
  if (runStart) runs.push({ startDate: runStart, endDate: prev });

  const matches = runs.filter((r) => daysBetweenInclusive(r.startDate, r.endDate) === length);
  if (matches.length === 0) return null;
  // Most recent match (latest end date) — ties broken by recency.
  return matches.reduce((best, r) => (r.endDate > best.endDate ? r : best));
}

/**
 * @param {object} habit - one hydrated habit from useHabits.js.
 * @param {Record<string, string>} categoryColors - resolved per-mode tower
 *   colors (theme.js's buildCategoryTowerColors()[mode]).
 * @param {'dark'|'light'} [mode] - which mode categoryColors is for; a
 *   habit's own picked colour (habit.color) is resolved in this mode.
 */
/**
 * Converts a hydrated habit into utils/lots.js's input shape (SKYLINE.md
 * section 4a) — much lighter than toSceneHabit above, since buildLots
 * buckets raw check-ins into period windows itself rather than needing a
 * pre-classified per-day state. `shieldPeriods` is left empty, same
 * deliberate-gap reasoning as toSceneHabit's `shieldDays` — per-period
 * Shield Day storage is still open decision SKYLINE.md section 14 #1.
 */
export function toLotHabit(habit, categoryColors, mode = 'dark') {
  return {
    id: habit.id,
    name: habit.name,
    color: resolveHabitColor(habit, mode, categoryColors),
    trackingMode: habit.trackingMode,
    weeklyTarget: habit.weeklyTarget,
    monthlyTarget: habit.monthlyTarget,
    checkIns: habit.checkIns || [],
    shieldPeriods: new Set(),
    // Lets buildLots size a habit's history back to when it was actually
    // created (LotSheet's backdating reach), instead of always stopping at
    // the fixed default lookback.
    startDate: habit.createdAt ? toDateKey(habit.createdAt) : null,
  };
}

export function toSceneHabit(habit, categoryColors, mode = 'dark', showFinishedTowers = true) {
  const setDays = checkInDaySet(habit);
  // The active tower is the *current segment* (SKYLINE.md section 6): after
  // a top-out the old tower is finished (drawn faded behind) and a new one
  // starts in front, short again. So it starts when the last segment closed,
  // not at createdAt — otherwise topping out would never shrink anything.
  const segStart = currentSegmentStart(habit);
  const startDate = segStart ? toDateKey(segStart) : null;
  // A best run that ended before this segment began belongs to a finished
  // tower; the ledge would have nothing to sit on here.
  const bestRunRaw = deriveBestRunWindow(habit, setDays);
  const bestRun =
    bestRunRaw && startDate && String(bestRunRaw.endDate).slice(0, 10) < startDate ? null : bestRunRaw;
  return {
    id: habit.id,
    name: habit.name,
    category: habit.category,
    color: resolveHabitColor(habit, mode, categoryColors),
    cadenceType: habit.cadenceType,
    cadenceTarget: habit.cadenceTarget,
    weeklyTarget: habit.weeklyTarget,
    monthlyTarget: habit.monthlyTarget,
    trackingMode: habit.trackingMode,
    dailyTargetExplicit: habit.dailyTargetExplicit,
    startDate,
    checkInDays: setDays,
    // Per-date Shield Day storage is an open decision (SKYLINE.md section 14
    // #1), not yet solved — glass floors aren't rendered for real habits
    // until that lands. Deliberately empty, not a bug.
    shieldDays: [],
    currentRun: habit.streak || 0,
    bestRun,
    // A retired habit never reaches this adapter at all (SKYLINE.md section
    // 1, revised 2026-12-24 — no "monument" state on the live Skyline); every
    // habit here is rendered as 'active'.
    state: 'active',
    // Phase 3d compositing (SKYLINE.md section 6, cap revised 2026-12-24
    // from 2 to 1 — owner decision): up to the 1 most recently closed
    // segment — buildScene renders it as a faded block behind the active
    // tower.
    // Absent/empty for the overwhelming common case (a habit that's never
    // topped out), which keeps buildScene's additive-only guard exact: no
    // closedSegments means byte-identical output to before this phase.
    // floorCount is the tower's drawn height: one floor per calendar day it
    // stood (start to top-out), the same rule the live tower follows — not
    // the number of check-ins, which would shrink a tower with open days.
    // Board 57/15's global switch (overridable per habit on board 45) hides
    // this entirely rather than drawing it lighter — a display preference,
    // not a new visual state.
    closedSegments: !showFinishedTowers
      ? []
      : (habit.recentClosedSegments || []).map((s) => {
          const days =
            s.startedAt && s.toppedOutAt
              ? daysBetweenInclusive(toDateKey(s.startedAt), toDateKey(s.toppedOutAt))
              : 0;
          return {
            floorCount: days > 0 ? days : s.floorCount || 0,
            bestRun: s.bestRunInSegment || 0,
          };
        }),
  };
}
