import { createContext, createElement, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import api from '../api/client';
import { cadenceProgress } from '../utils/cadence';
import { toDateKey } from '../utils/date';
import { syncHabitSnapshot } from '../utils/widgetSync';

export { toDateKey };

/**
 * A backdated check-in's timestamp: the target calendar day, at the current
 * wall-clock time-of-day. The exact hour doesn't matter for correctness —
 * the backend buckets a check-in's day in the client's own zone (the
 * X-Timezone header the api client already sends on every request), matching
 * whatever local day this instant falls on regardless of its hour. Using the
 * real time-of-day instead of a fixed noon just makes the stored timestamp
 * (and any list that shows it) reflect when the check-in was actually
 * logged, rather than always showing "12:00 PM". Safe against the backend's
 * future-check-in guard since dayKey is always an earlier calendar day.
 */
function instantForDayKey(dayKey) {
  const [y, m, d] = dayKey.split('-').map(Number);
  const now = new Date();
  return new Date(y, m - 1, d, now.getHours(), now.getMinutes(), now.getSeconds(), now.getMilliseconds()).toISOString();
}

/** A short-lived stand-in for a check-in that hasn't round-tripped to the
 * server yet — see `patchHabitCheckIns` below. Its id is never a real
 * server id; `refresh()` (which every mutator still runs right after)
 * replaces it with the authoritative row within one refresh cycle. */
function optimisticCheckIn(dayKey, value) {
  return { id: `optimistic-${dayKey}-${Date.now()}`, occurredAt: instantForDayKey(dayKey), value, source: 'manual' };
}

/** Applies a partial field patch to one habit immediately — the same
 * "flip the UI before the network call lands" idea as patchHabitCheckIns,
 * for a scalar field rather than the check-ins array. */
function patchHabitFields(setHabits, habitId, fields) {
  setHabits((prev) => prev.map((h) => (h.id === habitId ? { ...h, ...fields } : h)));
}

/** Applies `updater` to one habit's `checkIns` immediately, recomputing
 * `checkedInToday` from the result — the two fields `getCanBuild` and
 * `HoldPillButton`'s `built` state actually key off. Every check-in mutator
 * below calls this right before its network request, so the Hold pill
 * flips to "Built" (and a lot tile's day cell lights up) the instant a hold
 * completes, instead of waiting on `refresh()`'s full
 * listHabits+every-habit's-listCheckIns round trip to the API. `refresh()`
 * still runs afterward (success or failure — see `run`'s comment) and
 * overwrites this with the server's real state, so a transient wrong guess
 * here (e.g. a 409/404 race) self-heals within one cycle. */
function patchHabitCheckIns(setHabits, habitId, updater) {
  setHabits((prev) =>
    prev.map((h) => {
      if (h.id !== habitId) return h;
      const checkIns = updater(h.checkIns);
      const today = toDateKey(new Date());
      const checkedInToday = checkIns.some((ci) => toDateKey(ci.occurredAt) === today);
      const patched = { ...h, checkIns, checkedInToday };
      // Only checkIns/checkedInToday were ever patched here — a COUNT-mode
      // habit's displayed "N of M today" (TowerSheet.js's stepper) comes
      // from `todayCount`/cadenceProgress's other derived fields instead,
      // which stayed frozen at their last-refresh value until the
      // reconciling network round trip finished, reading as a stepper tap
      // that "did nothing" for a beat. cadenceProgress is pure — it only
      // needs the checkIns already sitting right here — so recomputing it
      // on every patch, same as hydrate() does for a full refresh, closes
      // that gap without an extra request.
      return { ...patched, ...cadenceProgress(patched) };
    }),
  );
}

/**
 * Kept for local fallback only — the authoritative values come from the API
 * (currentStreak / longestStreak on each HabitResponse).
 */
export function computeStreak(checkIns) {
  if (!checkIns || checkIns.length === 0) return 0;

  const days = new Set(checkIns.map((checkIn) => toDateKey(checkIn.occurredAt)));
  const cursor = new Date();

  if (!days.has(toDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (days.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return streak;
}

/**
 * A streak is never shown as broken. If today's check-in is still outstanding
 * on an active streak it reads as "at risk", which is a prompt, not a penalty.
 */
export function streakStatus(habit) {
  if (habit.frozen) return 'frozen';
  if (habit.streak > 0 && !habit.checkedInToday) return 'at_risk';
  return 'safe';
}

async function hydrate(habit) {
  let checkIns = [];
  try {
    checkIns = (await api.listCheckIns(habit.id)) || [];
  } catch {
    checkIns = [];
  }

  const today = toDateKey(new Date());
  const checkedInToday = checkIns.some((checkIn) => toDateKey(checkIn.occurredAt) === today);
  // currentStreak and longestStreak come from the server; fall back to
  // client-side computation only if the API is older and omits them.
  const serverStreak = habit.currentStreak != null ? habit.currentStreak : computeStreak(checkIns);
  const enriched = {
    ...habit,
    checkIns,
    checkedInToday,
    streak: serverStreak,
    longestStreak: habit.longestStreak != null ? habit.longestStreak : serverStreak,
    lastCheckIn: checkIns[0] ? checkIns[0].occurredAt : null,
  };

  return {
    ...enriched,
    ...cadenceProgress(enriched),
    streakStatus: streakStatus(enriched),
  };
}

/** Check-in progress for any slice of habits — today's daily list, a cadence group, etc. */
export function summarizeHabits(list = []) {
  const total = list.length;
  const done = list.filter((habit) => habit.checkedInToday).length;

  return {
    total,
    done,
    percent: total === 0 ? 0 : Math.round((done / total) * 100),
    topStreak: total === 0 ? 0 : Math.max(...list.map((habit) => habit.streak || 0)),
  };
}

const HabitsContext = createContext(null);

export function HabitsProvider({ children }) {
  const [habits, setHabits] = useState([]);
  const [archivedHabits, setArchivedHabits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  // How many Shield Days the user has banked right now — fetched alongside
  // habits so TodayScreen's shield icon and its Shield Days info modal
  // can read it from one place instead of each fetching it separately.
  const [shieldsAvailable, setShieldsAvailable] = useState(0);

  // Concurrent same-habit mutations (addCheckIn deliberately allows these —
  // see its comment) each trigger their own refresh(), and those network
  // round trips can resolve out of order: an earlier refresh started before
  // a later tap's write even landed, so if it applied its (now-stale)
  // result after a newer refresh already did, it would stomp the newer,
  // more current state back to an older one. Stamping each call and only
  // applying the result if it's still the most recently started one fixes
  // that without needing to serialize refreshes.
  const refreshSeq = useRef(0);

  // Returns whether this refresh actually succeeded — most callers ignore
  // it (refresh() already reports failure via `error` state), but the
  // initial-mount effect below needs it to decide whether to retry once.
  const refresh = useCallback(async () => {
    const seq = ++refreshSeq.current;
    try {
      setLoading(true);
      const [active, archived, shields] = await Promise.all([
        api.listHabits(),
        api.listArchivedHabits(),
        api.getShields().catch(() => ({ available: 0 })),
      ]);
      const enrichedHabits = await Promise.all((active || []).map(hydrate));
      if (seq !== refreshSeq.current) return true; // a newer refresh already landed — don't overwrite it with this stale one
      setHabits(enrichedHabits);
      setArchivedHabits(archived || []);
      setShieldsAvailable(shields?.available || 0);
      setError('');
      // Home-screen widgets (SKILLS.md Phase 7) read a cached snapshot, not a
      // live API call — keep it current every time the real list refreshes.
      syncHabitSnapshot(enrichedHabits).catch(() => {});
      return true;
    } catch (err) {
      if (seq !== refreshSeq.current) return true;
      setError(err instanceof Error ? err.message : 'Could not load habits');
      return false;
    } finally {
      if (seq === refreshSeq.current) setLoading(false);
    }
  }, []);

  // The very first load, right after HabitsProvider mounts, has no retry at
  // all — a single transient failure here (a cold backend instance waking
  // up, a token-refresh race right after a brand-new signup, a momentary
  // network blip) permanently sets `error` with nothing to clear it short of
  // the user doing something that happens to re-trigger refresh(). For a
  // genuinely new account with zero habits, that silently falls through to
  // the populated-but-empty branch instead of the real first-run state
  // (SkylineScreen.js's isEmpty requires !error), which reads as a broken
  // screen rather than a load failure. One retry after a short delay, only
  // for this initial mount, covers most of what's actually transient here
  // without masking a real, persistent failure.
  useEffect(() => {
    let cancelled = false;
    let retryTimer = null;
    refresh().then((ok) => {
      if (cancelled || ok) return;
      retryTimer = setTimeout(() => {
        if (!cancelled) refresh();
      }, 1500);
    });
    return () => {
      cancelled = true;
      if (retryTimer) clearTimeout(retryTimer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refresh]);

  // Per-habit counterpart to refreshSeq above — addCheckIn deliberately
  // allows concurrent calls for the *same* habit (see its own comment), so
  // two targeted refreshes for that habit can land out of order; this
  // guards the same way, just keyed per habit instead of globally.
  const habitRefreshSeq = useRef(new Map());

  // Re-syncs exactly one habit (fresh streak/shield fields via listHabits,
  // its own check-ins via hydrate) instead of refresh()'s full
  // listHabits+listArchivedHabits+every-active-habit's-listCheckIns round
  // trip. Every check-in/shield/repair/top-out mutation only ever changes
  // the one habit it targets (plus the shared banked-shields count, so that
  // always comes along too) — refetching every other habit's check-ins on
  // every single tap was pure waste, and the real cause of a reported lag
  // after pressing the amount-card's +/- stepper. Falls back to silently
  // doing nothing on failure, same "best effort, self-heals next real
  // refresh" ethos as the optimistic patch this follows.
  const refreshHabit = useCallback(async (habitId) => {
    const seq = (habitRefreshSeq.current.get(habitId) || 0) + 1;
    habitRefreshSeq.current.set(habitId, seq);
    try {
      const [active, shields] = await Promise.all([
        api.listHabits(),
        api.getShields().catch(() => null),
      ]);
      const match = (active || []).find((h) => h.id === habitId);
      if (!match) return;
      const enriched = await hydrate(match);
      if (habitRefreshSeq.current.get(habitId) !== seq) return; // a newer targeted refresh already landed
      setHabits((prev) => {
        const next = prev.map((h) => (h.id === habitId ? enriched : h));
        syncHabitSnapshot(next).catch(() => {});
        return next;
      });
      if (shields) setShieldsAvailable(shields.available || 0);
    } catch {
      // Best effort — the optimistic patch already applied; a failed
      // targeted refresh just leaves this one habit's streak/shield fields
      // stale until the next real refresh (focus, pull-to-refresh, etc.).
    }
  }, []);

  // `habitId`, when given, re-syncs only that one habit (see refreshHabit)
  // instead of every habit in the list — pass it for any mutation scoped to
  // a single habit. Omit it for anything that can change the shape of the
  // list itself (create/delete/archive), which still needs the full refresh.
  const run = useCallback(
    async (action, habitId) => {
      setBusy(true);
      try {
        await action();
        await (habitId != null ? refreshHabit(habitId) : refresh());
      } catch (err) {
        // Reconciles with the server in the background rather than
        // awaiting it here — necessary now that some actions (the check-in
        // mutators below) apply an optimistic local patch before the
        // network call, so a thrown error must not leave that patch stuck
        // un-reconciled. But awaiting it would delay this rethrow until
        // after a full refresh round trip, which means the UI would
        // silently snap back to the pre-optimistic state first and only
        // show the error toast a beat later — confusing on its own.
        // Firing it without awaiting keeps the error (and the caller's
        // toast) immediate while refresh() still catches up right after.
        if (habitId != null) {
          refreshHabit(habitId);
        } else {
          refresh();
        }
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [refresh, refreshHabit]
  );

  // `busy` alone isn't enough to stop a double-fire from racing itself: it's
  // React state, so there's a render-timing gap between a tap starting and
  // the button actually becoming disabled. A fast double-tap (or a Pressable
  // double-fire) landing in that gap reads the *same* stale habit.checkIns
  // snapshot twice — e.g. tap 1 creates a check-in, tap 2 (also seeing "not
  // checked in yet") creates again or, once its own stale closure thinks
  // it's now checked, deletes what tap 1 just created — silently reverting
  // the checkmark even though the first tap's celebration already fired.
  // This ref is checked synchronously, before any state update, so a second
  // invocation for the same habit while one is still in flight is simply
  // ignored instead of racing it.
  const pendingHabitIds = useRef(new Set());

  const runExclusive = useCallback(
    (habitId, action) => {
      if (pendingHabitIds.current.has(habitId)) {
        return Promise.resolve();
      }
      pendingHabitIds.current.add(habitId);
      return run(action, habitId).finally(() => {
        pendingHabitIds.current.delete(habitId);
      });
    },
    [run]
  );

  const createHabit = useCallback((habit) => run(() => api.createHabit(habit)), [run]);

  const updateHabit = useCallback(
    (habitId, changes) => run(() => api.updateHabit(habitId, changes)),
    [run]
  );

  // BOOLEAN habits only: a given day is either logged or not, so toggling an
  // already-logged day undoes it. Defaults to today; pass a 'YYYY-MM-DD' key
  // (e.g. from the calendar's day-detail panel) to toggle a past day instead.
  const toggleCheckIn = useCallback(
    (habitId, dayKey = toDateKey(new Date())) =>
      runExclusive(habitId, async () => {
        const habit = habits.find((item) => item.id === habitId);
        if (!habit) return;

        const existing = habit.checkIns.find((checkIn) => toDateKey(checkIn.occurredAt) === dayKey);

        patchHabitCheckIns(setHabits, habitId, (checkIns) =>
          existing
            ? checkIns.filter((ci) => ci.id !== existing.id)
            : [...checkIns, optimisticCheckIn(dayKey, 1)],
        );

        try {
          if (existing) {
            await api.deleteCheckIn(existing.id);
          } else if (dayKey === toDateKey(new Date())) {
            await api.createCheckIn(habitId);
          } else {
            await api.createCheckIn(habitId, {
              value: 1,
              source: 'manual',
              occurredAt: instantForDayKey(dayKey),
            });
          }
        } catch (err) {
          // Our local snapshot of this habit's check-ins can be a beat behind
          // the server (a fast double-tap landing before `busy` disables the
          // button, or two screens racing on the same habit). A 409 on
          // create ("already checked in") or a 404 on delete ("already
          // removed") both mean the desired end state already holds — not a
          // real failure. refresh() right after this picks up the true
          // state regardless, so just don't surface a scary error for it.
          const alreadyInDesiredState =
            (!existing && err?.status === 409) || (existing && err?.status === 404);
          if (!alreadyInDesiredState) {
            // A genuine failure (most commonly offline) means this call
            // never reached the server — undo the optimistic patch instead
            // of leaving a floor that looks built. `run()`'s reconciling
            // refreshHabit() can't be trusted to fix this: the same network
            // failure that broke this call breaks that fetch too, so it
            // would just silently no-op and leave the lie standing.
            patchHabitCheckIns(setHabits, habitId, () => habit.checkIns);
            throw err;
          }
        }
      }),
    [habits, runExclusive]
  );

  // COUNT habits: every tap (or a batch amount) adds a new check-in — a day can
  // hold any number of them, e.g. two gym visits or five job applications.
  // Defaults to today; pass a 'YYYY-MM-DD' key to log against a past day.
  // Unlike toggleCheckIn, this never branches on stale local state (it always
  // just creates), so — unlike toggle — concurrent calls for the same habit
  // are safe here; COUNT habits legitimately need rapid repeated taps (5
  // quick taps for 5 reps) to all land, not get dropped by an exclusive lock.
  const addCheckIn = useCallback(
    (habitId, value = 1, dayKey = toDateKey(new Date())) =>
      run(async () => {
        const isToday = dayKey === toDateKey(new Date());
        let previousCheckIns = [];
        patchHabitCheckIns(setHabits, habitId, (checkIns) => {
          previousCheckIns = checkIns;
          return [...checkIns, optimisticCheckIn(dayKey, value)];
        });
        try {
          return await api.createCheckIn(habitId, {
            value,
            source: 'manual',
            ...(isToday ? {} : { occurredAt: instantForDayKey(dayKey) }),
          });
        } catch (err) {
          // Genuine failure (most commonly offline) — undo the optimistic
          // patch rather than leave a tally that was never saved. Same
          // reasoning as toggleCheckIn's catch above: the reconciling
          // refresh right after this throw can't be trusted to fix it.
          patchHabitCheckIns(setHabits, habitId, () => previousCheckIns);
          throw err;
        }
      }, habitId),
    [run]
  );

  // Undoes the single most recent check-in logged today, not the whole day.
  const removeLastCheckIn = useCallback(
    (habitId) =>
      runExclusive(habitId, async () => {
        const habit = habits.find((item) => item.id === habitId);
        if (!habit) return;

        const today = toDateKey(new Date());
        const todays = habit.checkIns
          .filter((checkIn) => toDateKey(checkIn.occurredAt) === today)
          .sort((a, b) => new Date(b.occurredAt) - new Date(a.occurredAt));

        if (todays[0]) {
          patchHabitCheckIns(setHabits, habitId, (checkIns) => checkIns.filter((ci) => ci.id !== todays[0].id));
          // A fake optimistic row (see optimisticCheckIn above) never reached
          // the server, so there's nothing to delete there — the local
          // filter above already removed it, and refresh() will replace it
          // with whatever the server actually holds within one cycle.
          if (String(todays[0].id).startsWith('optimistic-')) return;
          try {
            await api.deleteCheckIn(todays[0].id);
          } catch (err) {
            // Already gone (e.g. a race with another remove) — same
            // desired-state-already-holds case as toggleCheckIn above.
            if (err?.status !== 404) {
              // Genuine failure — put the row back rather than leave it
              // looking removed when the server never actually deleted it.
              patchHabitCheckIns(setHabits, habitId, (checkIns) =>
                checkIns.some((ci) => ci.id === todays[0].id) ? checkIns : [...checkIns, todays[0]],
              );
              throw err;
            }
          }
        }
      }),
    [habits, runExclusive]
  );

  // Deletes one specific check-in by id — the lot sheet's per-entry Remove
  // (SKYLINE.md section 4a). Unlike removeLastCheckIn (today's most recent
  // one only), this targets an exact row from a period's check-ins list,
  // since a COUNT habit's period can hold several and a BOOLEAN period can
  // span any of several past days, not just today.
  const removeCheckIn = useCallback(
    (habitId, checkInId) =>
      runExclusive(habitId, async () => {
        patchHabitCheckIns(setHabits, habitId, (checkIns) => checkIns.filter((ci) => ci.id !== checkInId));
        // Same optimistic-row guard as removeLastCheckIn: a row the user
        // tapped Remove on before its own add had round-tripped was never a
        // real server row, so deleting it would 400 (the backend expects a
        // numeric id), not the 404 the catch below expects.
        if (String(checkInId).startsWith('optimistic-')) return;
        try {
          await api.deleteCheckIn(checkInId);
        } catch (err) {
          // Already gone — same desired-state-already-holds case as above.
          if (err?.status !== 404) throw err;
        }
      }),
    [runExclusive]
  );

  // Toggles today's manual shield for a habit — activate requires a 7+ day
  // streak and a banked shield (enforced server-side); deactivate just
  // refunds whichever shield (manual or automatic) is currently protecting
  // today. runExclusive's per-habit lock avoids a fast double-tap racing
  // itself the same way toggleCheckIn already guards against.
  const toggleShield = useCallback(
    (habitId) =>
      runExclusive(habitId, async () => {
        const habit = habits.find((item) => item.id === habitId);
        if (!habit) return;
        const wasShielded = habit.shieldedToday;
        // Optimistic flip, same reasoning as the check-in mutators — the
        // server can still reject this (streak too short, no shield
        // banked, already shielded), in which case refresh() flips it back
        // within one cycle, same as a check-in race self-healing.
        patchHabitFields(setHabits, habitId, { shieldedToday: !wasShielded });
        if (wasShielded) {
          await api.deactivateShield(habitId);
        } else {
          await api.activateShield(habitId);
        }
      }),
    [habits, runExclusive]
  );

  // Server-validated (48h window, once/habit/month) — HabitCard's own guard is
  // only a coarse pre-filter, so this can still reject with a specific message.
  const repairStreak = useCallback(
    (habitId) => runExclusive(habitId, () => api.repairStreak(habitId)),
    [runExclusive]
  );

  const deleteHabit = useCallback((habitId) => run(() => api.deleteHabit(habitId)), [run]);

  // Closes the habit's current tower segment and opens a new one (SKYLINE.md
  // section 6, daily-cadence only) — server-validated (ownership, cadence,
  // age threshold), so this can still reject with a specific message even
  // if a caller's own eligibility check was stale.
  const topOutHabit = useCallback(
    (habitId) => runExclusive(habitId, () => api.topOutHabit(habitId)),
    [runExclusive]
  );

  const summary = useMemo(() => summarizeHabits(habits), [habits]);

  const value = useMemo(
    () => ({
      habits,
      archivedHabits,
      loading,
      busy,
      error,
      summary,
      refresh,
      createHabit,
      updateHabit,
      toggleCheckIn,
      addCheckIn,
      removeLastCheckIn,
      removeCheckIn,
      toggleShield,
      repairStreak,
      shieldsAvailable,
      deleteHabit,
      topOutHabit,
    }),
    [
      habits,
      archivedHabits,
      loading,
      busy,
      error,
      summary,
      refresh,
      createHabit,
      updateHabit,
      toggleCheckIn,
      addCheckIn,
      removeLastCheckIn,
      removeCheckIn,
      toggleShield,
      repairStreak,
      shieldsAvailable,
      deleteHabit,
      topOutHabit,
    ]
  );

  return createElement(HabitsContext.Provider, { value }, children);
}

export function useHabits() {
  const context = useContext(HabitsContext);
  if (!context) {
    throw new Error('useHabits must be used inside a HabitsProvider');
  }
  return context;
}
