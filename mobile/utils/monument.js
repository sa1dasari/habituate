/**
 * Pure helper for the Retired towers list's Restore action. The monument
 * sheet (board 51) this file also used to support is gone (owner decision
 * 2026-12-24 — a retired habit never stands on the live Skyline anymore, see
 * SKYLINE.md section 1/6), along with the `buildMonument`/`lastCheckInDayKey`
 * helpers that existed only for it.
 */

/**
 * The full-field PUT body for un-retiring a habit. The backend applies the
 * optional fields unconditionally on a PUT (weeklyTarget, monthlyTarget,
 * motivation, topOutThresholdDays...), so every one of them is re-sent or a
 * restore would silently wipe it. `color` is only sent when the habit has one:
 * the server treats an absent/null color as "leave unchanged".
 */
export function restorePayload(habit) {
  const payload = {
    name: habit.name,
    category: habit.category,
    cadenceType: habit.cadenceType,
    cadenceTarget: habit.cadenceTarget,
    weeklyTarget: habit.weeklyTarget,
    monthlyTarget: habit.monthlyTarget,
    trackingMode: habit.trackingMode,
    featuredGoal: habit.featuredGoal,
    scheduledTime: habit.scheduledTime,
    reminderEnabled: habit.reminderEnabled,
    motivation: habit.motivation,
    topOutThresholdDays: habit.topOutThresholdDays,
    archived: false,
  };
  if (habit.color) payload.color = habit.color;
  return payload;
}
