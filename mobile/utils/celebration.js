/**
 * Builds payloads for the post-check-in celebration overlay. Four shapes:
 *   - "checkin": shown on every ordinary check-in (board 145: "Floor built"/
 *     "First floor built") — this habit's own progress + run tiles.
 *   - "milestone": shown only on the exact check-in that crosses a habit's
 *     period target (board 145: "Target met!") — never re-shown once already met.
 *   - "streak-milestone"/"all-done": unrelated to board 145, unchanged, still
 *     rendered by CheckInCelebration.js's older simple layout.
 *
 * All completion checks are prospective (current state + the delta this
 * action is about to add), computed synchronously before the write — this
 * avoids any race with the async refresh that follows a check-in.
 */

import { hasDailyTarget, periodNoun } from './cadence';
import { daysLeftInMonth, daysLeftInWeek } from './date';
import { buildLots } from './lots';

function streakPhrase(streak) {
  if (!streak || streak <= 0) return null;
  return `${streak} day${streak === 1 ? '' : 's'} in a row`;
}

/**
 * The streak this check-in produces, not the one it started with. `habit`
 * here is always the pre-check-in snapshot (the async write hasn't happened
 * yet when this runs), so a habit not yet checked in today gets +1 — a
 * habit already checked in today (a second count-mode tap) keeps its streak
 * unchanged since today was already counted.
 */
function prospectiveStreak(habit) {
  const current = habit.streak || 0;
  return habit.checkedInToday ? current : current + 1;
}

/**
 * Routine check-in — shown every time, independent of any target. A genuine
 * daily habit's own numeric target (board 145: "Floor built"/"First floor
 * built", no bar when the target is 1) or a weekly/monthly habit's own
 * period target (board 145: progress bar + period-run tiles). `delta` is
 * the amount this check-in is about to add, same prospective-before-the-
 * write pattern as prospectiveStreak above.
 */
function buildProgressState(habit, delta, now) {
  const isPeriodHabit = !hasDailyTarget(habit);
  const word = periodNoun(habit); // 'today' | 'this week' | 'this month'
  const target = habit.periodTarget || 1;
  const doneBefore = habit.periodDone || 0;
  const doneAfter = Math.min(target, doneBefore + delta);
  const percent = target > 0 ? Math.round((doneAfter / target) * 100) : 100;
  const isFirstEver = (habit.checkIns || []).length === 0;
  const targetMet = doneAfter >= target;
  const showBar = target > 1 && !isFirstEver;

  const doneLabel = isPeriodHabit ? `${doneAfter} of ${target} check-ins` : `${doneAfter} of ${target} today`;
  const leftCaption = isPeriodHabit ? `Target for ${word}` : "Today's target";
  const isMonth = word === 'this month';
  const rightCaption = isPeriodHabit
    ? `${isMonth ? daysLeftInMonth(now) : daysLeftInWeek(now)} days left in the ${isMonth ? 'month' : 'week'}`
    : 'Resets at midnight';

  // Current/best run: days for a daily habit, periods for a weekly/monthly
  // one. buildLots computes the period run bands from the pre-check-in
  // checkIns array; the +1 below only applies when this exact check-in is
  // what just completed the current, not-yet-finished period — same
  // prospective adjustment prospectiveStreak makes for a daily streak.
  const pluralize = (word, n) => `${word}${n === 1 ? '' : 's'}`;
  let currentRun;
  let bestRunBefore;
  let periodWord;
  if (isPeriodHabit) {
    const { rows } = buildLots([{ ...habit, checkIns: habit.checkIns || [] }], { today: now });
    const row = rows[0];
    const preRun = row ? row.currentRun : 0;
    bestRunBefore = row ? row.bestRun : 0;
    currentRun = targetMet && !habit.periodComplete ? preRun + 1 : preRun;
    periodWord = row ? row.periodWord : isMonth ? 'month' : 'week';
  } else {
    currentRun = prospectiveStreak(habit);
    bestRunBefore = habit.bestStreak || 0;
    periodWord = 'day';
  }
  const tiles = [{ value: currentRun, unit: pluralize(periodWord, currentRun), label: 'Current run' }];
  if (bestRunBefore > 0) {
    const bestRun = Math.max(bestRunBefore, currentRun);
    tiles.push({ value: bestRun, unit: pluralize(periodWord, bestRun), label: 'Best run' });
  }

  return { isPeriodHabit, word, target, doneAfter, percent, targetMet, isFirstEver, showBar, doneLabel, leftCaption, rightCaption, tiles };
}

/** Headline/body copy + icon choice for board 145's 5 states, shared by
 * buildCheckInCelebration and buildHabitMilestone (the only difference
 * between the two is whether this exact check-in just crossed the target). */
function headlineAndMessage(habit, state) {
  const { isPeriodHabit, word, target, doneAfter, targetMet, isFirstEver } = state;
  if (isFirstEver) {
    return { headline: 'First floor built', message: 'Your tower is under way.', iconGlyph: 'check', iconGradient: 'safe' };
  }
  if (targetMet) {
    return {
      headline: `Target met! ${habit.name}`,
      message: isPeriodHabit ? `${word.charAt(0).toUpperCase()}${word.slice(1)}'s goal is reached.` : "You built today's floor.",
      iconGlyph: 'trophy',
      iconGradient: isPeriodHabit ? 'warm' : 'safe',
    };
  }
  const remaining = target - doneAfter;
  return {
    headline: 'Floor built',
    message: isPeriodHabit
      ? `${remaining} more to reach ${word}'s target.`
      : remaining === 1
        ? 'One more to finish today.'
        : `${remaining} more to finish today.`,
    iconGlyph: 'check',
    iconGradient: 'safe',
  };
}

/** Routine check-in — shown every time a habit's own target isn't newly
 * completed by this check-in (buildHabitMilestone below handles that case).
 * Board 145's "Floor built"/"First floor built" states. */
export function buildCheckInCelebration(habit, delta = 1) {
  const state = buildProgressState(habit, delta, new Date());
  const { headline, message, iconGlyph, iconGradient } = headlineAndMessage(habit, state);
  const streakLine = streakPhrase(prospectiveStreak(habit));

  return {
    key: `checkin-${habit.id}-${Date.now()}`,
    variant: 'checkin',
    rich: true,
    headline,
    message,
    iconGlyph,
    iconGradient,
    tiles: state.tiles,
    showBar: state.showBar,
    bar: state.showBar
      ? { doneLabel: state.doneLabel, percent: state.percent, leftCaption: state.leftCaption, rightCaption: state.rightCaption }
      : null,
    streak: prospectiveStreak(habit),
    shareText: [headline, message, streakLine ? `🔥 ${streakLine}` : null].filter(Boolean).join('\n'),
  };
}

/**
 * Whether adding `delta` to a habit's current progress would complete every
 * target it has set (weekly and/or monthly can both be active at once).
 */
function prospectiveHabitComplete(habit, delta) {
  const weeklyTarget = habit.weeklyTarget;
  const monthlyTarget = habit.monthlyTarget;

  if (!weeklyTarget && !monthlyTarget) {
    return (habit.periodDone || 0) + delta >= (habit.periodTarget || 1);
  }
  const weeklyMet = !weeklyTarget || (habit.weeklyDone || 0) + delta >= weeklyTarget;
  const monthlyMet = !monthlyTarget || (habit.monthlyDone || 0) + delta >= monthlyTarget;
  return weeklyMet && monthlyMet;
}

const STREAK_MILESTONE_INTERVAL = 7;
// Matches ProtectionInfoModal's own documented cap ("banked up to 3 at a
// time") — there's no shared constant to import (the real cap enforcement
// is backend-only), so this mirrors the same number already shown to users
// elsewhere rather than inventing a new one.
const MAX_SHIELDS_BANKED = 3;

/**
 * Null unless this exact check-in is the one that pushes a habit's streak
 * past a multiple of 7 — the same threshold ProtectionInfoModal documents
 * for earning a Shield ("every time any habit's streak crosses a multiple
 * of 7 days, you earn one Shield"), so this celebrates a real, already-
 * meaningful moment rather than an arbitrary one. Gated on `!checkedInToday`
 * (the pre-check-in snapshot) so a second same-day tap — which leaves
 * prospectiveStreak unchanged — can't re-fire it.
 *
 * `shieldsAvailable` is the pre-check-in count (optional — callers that
 * don't track it just get the plain streak line). Only claims a Shield was
 * banked when the bank wasn't already full, so this never asserts something
 * that didn't actually happen.
 */
export function buildStreakMilestone(habit, { shieldsAvailable } = {}) {
  if (habit.checkedInToday) return null;
  const streak = prospectiveStreak(habit);
  if (streak <= 0 || streak % STREAK_MILESTONE_INTERVAL !== 0) return null;

  const earnsShield = typeof shieldsAvailable === 'number' && shieldsAvailable < MAX_SHIELDS_BANKED;
  const progressLine = earnsShield
    ? `${habit.name}: ${streak} days in a row. That's a Shield banked.`
    : `${habit.name}: ${streak} days in a row.`;

  return {
    key: `milestone-streak-${habit.id}-${streak}`,
    variant: 'milestone',
    headline: 'Streak milestone! 🔥',
    subhead: habit.name,
    progressLine,
    streakLine: null,
    streak,
    shareText: progressLine,
  };
}

/** Null unless this exact check-in is what completes the habit's target(s).
 * Board 145's "Target met!" states (A, B) — same progress model as
 * buildCheckInCelebration, just gated on this being the completing check-in. */
export function buildHabitMilestone(habit, delta = 1) {
  if (habit.periodComplete) return null; // already met before this check-in
  if (!prospectiveHabitComplete(habit, delta)) return null;

  const state = buildProgressState(habit, delta, new Date());
  const { headline, message, iconGlyph, iconGradient } = headlineAndMessage(habit, state);
  const streakLine = streakPhrase(prospectiveStreak(habit));

  return {
    key: `milestone-habit-${habit.id}-${Date.now()}`,
    variant: 'milestone',
    rich: true,
    headline,
    message,
    iconGlyph,
    iconGradient,
    tiles: state.tiles,
    showBar: state.showBar,
    bar: state.showBar
      ? { doneLabel: state.doneLabel, percent: state.percent, leftCaption: state.leftCaption, rightCaption: state.rightCaption }
      : null,
    streak: prospectiveStreak(habit),
    shareText: [headline, message, streakLine ? `🔥 ${streakLine}` : null].filter(Boolean).join('\n'),
  };
}

/** Null unless this check-in is what finishes every habit due today. */
export function buildAllDoneCelebration(previousDone, todayDone, todayTotal) {
  if (!todayTotal || todayTotal <= 0) return null;
  if (previousDone >= todayTotal) return null; // already finished before this check-in
  if (todayDone < todayTotal) return null; // still not finished

  const progressLine = `${todayTotal} of ${todayTotal} habits complete.`;

  return {
    key: `all-done-${todayTotal}-${Date.now()}`,
    variant: 'milestone',
    headline: 'All done for today! 🎉',
    subhead: null,
    progressLine,
    streakLine: null,
    shareText: `Finished all ${todayTotal} habits today!`,
  };
}
