import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { useRoute } from '@react-navigation/native';
import { useHabits } from '../hooks/useHabits';
import { useAuth } from '../hooks/useAuth';
import { useAppTheme } from '../hooks/useAppTheme';
import { useTapToBuild } from '../hooks/useTapToBuild';
import { useShowFinishedTowers } from '../hooks/useShowFinishedTowers';
import { useWindowCount } from '../hooks/useWindowCount';
import { useWeatherSky } from '../hooks/useWeatherSky';
import { useSkyOverride } from '../hooks/useSkyOverride';
import { useToast } from '../hooks/useToast';
import { useCelebration } from '../hooks/useCelebration';
import { useReviewPrompt } from '../hooks/useReviewPrompt';
import {
  buildAllDoneCelebration,
  buildCheckInCelebration,
  buildHabitMilestone,
  buildStreakMilestone,
} from '../utils/celebration';
import { COACH_ENABLED } from '../constants/featureFlags';
import Toast from '../components/Toast';
import LocationPermissionModal from '../components/LocationPermissionModal';
import AskHabituateModal from '../components/AskHabituateModal';
import FoundationTemplates from '../components/FoundationTemplates';
import PaywallSheet from '../components/PaywallSheet';
import { useEntitlement } from '../hooks/useEntitlement';
import { countByCap, isAtCap } from '../utils/entitlements';
import FirstRunEmptyState from '../components/FirstRunEmptyState';
import LoadFailedCard from '../components/LoadFailedCard';
import FirstHoldHint from '../components/FirstHoldHint';
import TopOutNoticeSheet from '../components/TopOutNoticeSheet';
import { useTopOutNotices } from '../hooks/useTopOutNotices';
import { towerCapDays } from '../utils/towerAge';
import { usePushPromptDone } from '../hooks/PushPromptContext';
import AvatarImage from '../components/AvatarImage';
import MyStatsModal from '../components/MyStatsModal';
import { HABIT_CATEGORY_COLORS } from '../constants/habitCategories';
import { buildCategoryTowerColors, fonts, skyGradients, skylineTowerTheme, skylineUI } from '../theme';
import { buildScene } from '../utils/skylineScene';
import { buildLots } from '../utils/lots';
import { toSceneHabit, toLotHabit } from '../utils/skylineAdapter';
import { skyKind, skyTextColors } from '../utils/sky';
import { effectiveMonthlyTarget, effectiveWeeklyTarget, hasDailyTarget, isCountMode, isDueToday } from '../utils/cadence';
import { useSkylineView } from '../hooks/useSkylineView';
import SkylineView from '../components/SkylineView';
import SkyBackdrop from '../components/SkyBackdrop';
import SkylineHoldLayer from '../components/SkylineHoldLayer';
import SkylineHabitSheet, { useSheetPeekHeight } from '../components/SkylineHabitSheet';
import TowerSheet from '../components/TowerSheet';
import TowerInsideView from '../components/TowerInsideView';
import TowerForm from '../components/TowerForm';
import ArchivedTowersSheet from '../components/ArchivedTowersSheet';
import LotsView from '../components/LotsView';
import LotSheet from '../components/LotSheet';
import TourHighlight from '../components/TourHighlight';
import { useTourTarget } from '../hooks/useTourTarget';
import { TOUR_SCOPES, TOUR_TARGETS } from '../constants/onboardingTour';
import { useOnboardingTour } from '../hooks/useOnboardingTour';

function hexToRgba(hex, alpha) {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

// Boards 94/96: the header card's opacity depends on the sky's own
// brightness, not the app's light/dark theme — dawn/rain/night are dark
// skies (42% card opacity reads clearly); day/overcast/snow are bright
// skies (55%, a touch more opaque so text stays legible).
const DARK_SKY_KINDS = new Set(['dawn', 'rain', 'night']);
const HEADER_TITLE_COLOR = '#F2F4F6';
const HEADER_TEXT_COLOR = '#E4E7EB';

/**
 * The real Skyline screen (SKYLINE.md Phase 2), wired to the existing
 * useHabits hook. This is the live "Today"-route/"Skyline"-tab screen as of
 * the 2026-11-25 swap (section 14 #20) — TodayScreen.js and the dev-only
 * SkylineEngineScreen/SkylineReal preview tabs are deleted. Celebration
 * (useCelebration/useReviewPrompt), the coach entry points (gated by
 * COACH_ENABLED, unlike TodayScreen's icon which was already gated), and
 * habit-reminder-notification handling (route.params.highlightHabitId,
 * opening that habit's sheet) were all ported in as part of this swap —
 * none of them existed here before, since this screen was dev-only.
 *
 * Layout matches design/skyline/01-skyline.png: header (title, date +
 * built count, chat/profile icons), the sky+towers scene, then a persistent
 * bottom sheet listing every habit as a row — the full non-visual
 * equivalent of the skyline (section 13).
 */

const towerColorsByMode = buildCategoryTowerColors(HABIT_CATEGORY_COLORS);
const SKY_REFRESH_MS = 60000;

function formatHeaderDate(date) {
  return date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
}

export default function SkylineScreen({ navigation }) {
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const route = useRoute();
  const { habits, loading, error: habitsError, refresh: refreshHabits, toggleCheckIn, addCheckIn, removeCheckIn, createHabit, topOutHabit, shieldsAvailable } =
    useHabits();
  const { user } = useAuth();
  const { isPro } = useEntitlement();
  const { effectiveMode } = useAppTheme();
  const { tapToBuild } = useTapToBuild();
  const { windowCount } = useWindowCount();
  const { toast, showToast, hideToast } = useToast();
  const { celebrate: showCelebration } = useCelebration();
  const maybePromptForReview = useReviewPrompt();
  const { needsLocationPrompt, weatherCode, sunrise, sunset, requestLocation, skipLocationPrompt } =
    useWeatherSky();
  const { skyOverride } = useSkyOverride();
  const [today, setToday] = useState(() => new Date());
  const [chatVisible, setChatVisible] = useState(false);
  // The header's profile avatar used to navigate to the Profile tab — now
  // opens My Stats directly instead (owner direction), same self-contained
  // modal ProfileScreen.js's own hero card already opens.
  const [myStatsVisible, setMyStatsVisible] = useState(false);
  // Pre-fills Ask Habituate's prompt when opened from a tower sheet's "Ask
  // about this tower" (SKYLINE.md section 14 #5) — full `habits` context
  // still goes to the coach either way, this just seeds the question.
  const [chatInitialQuestion, setChatInitialQuestion] = useState(null);
  // Onboarding tour targets (constants/onboardingTour.js): the scene, the first
  // tower's hold zone, and the collapsed bottom sheet.
  const tourSceneRef = useTourTarget(TOUR_TARGETS.SKYLINE_SCENE);
  const tourHoldTowerRef = useTourTarget(TOUR_TARGETS.SKYLINE_HOLD_TOWER);
  const tourSheetRef = useTourTarget(TOUR_TARGETS.SKYLINE_SHEET);
  const [towerSheetHabitId, setTowerSheetHabitId] = useState(null);
  const [insideViewHabitId, setInsideViewHabitId] = useState(null);
  // null habitId + visible = create mode; a real id = edit mode.
  const [towerFormVisible, setTowerFormVisible] = useState(false);
  const [towerFormHabitId, setTowerFormHabitId] = useState(null);
  const [archivedTowersVisible, setArchivedTowersVisible] = useState(false);
  // Free-tier cap (SKYLINE.md section 14 #21, boards 87/88/90) hit from the
  // template quick-add flow — same gate TowerForm.js's own create path uses,
  // mirrored here since a template skips that form entirely.
  const [paywallCap, setPaywallCap] = useState(null);
  const [pendingTemplate, setPendingTemplate] = useState(null);
  // null = closed, 'daily' = the 6 daily templates (board 35), 'period' =
  // the weekly/monthly templates (board 115) — which picker shows depends on
  // where it was opened from, not a single fixed set.
  const [addHabitVisible, setAddHabitVisible] = useState(null);
  const [stageHeight, setStageHeight] = useState(0);
  const sheetPeekHeight = useSheetPeekHeight();
  // Measured, not guessed — design/skyline/01-skyline.png shows the
  // sun/moon clearly below the header, not behind or crowding it. A flat
  // fraction of the full window height would sit right under the header on
  // some devices and well below it on others.
  const [headerAreaHeight, setHeaderAreaHeight] = useState(0);
  const { view, setView } = useSkylineView();
  // "Asked once, after the user's first floor" (SKYLINE.md section 5) — not
  // on mount. This tracks whether a build has happened yet during this visit
  // to the screen; the actual "only once ever" guarantee is
  // needsLocationPrompt's own AsyncStorage flag.
  const [hasBuiltOnce, setHasBuiltOnce] = useState(false);
  // The notification explainer goes first (SKYLINE.md section 5); location waits.
  const pushPromptDone = usePushPromptDone();

  const recomputeToday = useCallback(() => setToday(new Date()), []);

  // Day rollover / sky freshness: a session left open across midnight (or
  // backgrounded for a while) must not build against yesterday's date or
  // show a stale sky — recompute on focus, on foreground, and periodically
  // while this screen is actually the active one.
  useFocusEffect(recomputeToday);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      recomputeToday();
      // A failed load most commonly means "was offline" — retry on the next
      // foreground rather than leaving the user stuck until they force-quit
      // or happen to trigger some other refresh (there's no pull-to-refresh
      // on this screen's fixed-stage layout to do it manually).
      if (habitsError) refreshHabits();
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recomputeToday, habitsError, refreshHabits]);

  useEffect(() => {
    const id = setInterval(recomputeToday, SKY_REFRESH_MS);
    return () => clearInterval(id);
  }, [recomputeToday]);

  const ui = skylineUI[effectiveMode];
  const towerTheme = skylineTowerTheme[effectiveMode];
  const categoryColors = towerColorsByMode[effectiveMode];
  const currentSkyKind = skyOverride || skyKind({ now: today, sunrise, sunset, weatherCode });
  const skyStops = skyGradients[effectiveMode][currentSkyKind];

  // A habit lives in exactly one view: Daily (towers) if it has a daily
  // target, Weekly and monthly (lots) if its only target is at the weekly
  // or monthly scale (SKYLINE.md section 4a) — same split `isDueToday`
  // already relies on (hasDailyTarget) plus actually having a period target
  // set, so a habit with neither (shouldn't happen, but just in case)
  // doesn't silently vanish from both views.
  const towerHabits = useMemo(() => habits.filter((h) => hasDailyTarget(h)), [habits]);
  const lotHabits = useMemo(
    () => habits.filter((h) => !hasDailyTarget(h) && (effectiveWeeklyTarget(h) > 0 || effectiveMonthlyTarget(h) > 0)),
    [habits],
  );

  const { isVisibleForHabit } = useShowFinishedTowers();
  const sceneHabits = useMemo(
    () => towerHabits.map((h) => toSceneHabit(h, categoryColors, effectiveMode, isVisibleForHabit(h.id))),
    [towerHabits, categoryColors, effectiveMode, isVisibleForHabit],
  );

  const scene = useMemo(
    () => buildScene(sceneHabits, { today, theme: towerTheme, windowCount }),
    [sceneHabits, today, towerTheme, windowCount],
  );

  const lots = useMemo(
    () => buildLots(lotHabits.map((h) => toLotHabit(h, categoryColors, effectiveMode)), { today }),
    [lotHabits, categoryColors, today, effectiveMode],
  );

  const habitsById = useMemo(() => {
    const map = {};
    habits.forEach((h) => {
      map[h.id] = h;
    });
    return map;
  }, [habits]);

  // TowerInsideView.js needs the already-classified scene shape (color,
  // checkInDays, currentRun, startDate) rather than the raw hydrated habit —
  // this keeps its set/open/glass classification identical to what the
  // tower itself draws, via the shared classifyDays helper.
  const sceneHabitsById = useMemo(() => {
    const map = {};
    sceneHabits.forEach((h) => {
      map[h.id] = h;
    });
    return map;
  }, [sceneHabits]);

  // Header's "X of Y built today" — daily-target habits only (matches
  // TodayScreen's own "Due Today" convention); a weekly/monthly-target habit
  // isn't "due" on any single day, so it would skew this count.
  const dueTodayCount = useMemo(() => {
    const due = towerHabits.filter((h) => isDueToday(h) || h.checkedInToday);
    return { total: due.length, done: due.filter((h) => h.checkedInToday).length };
  }, [towerHabits]);

  // "Open today" for the Daily view's inactive-tab badge — due and not yet
  // built, the same notion dueTodayCount already computes, just the gap
  // rather than the x-of-y pair.
  const dailyOpenToday = dueTodayCount.total - dueTodayCount.done;

  // Ported from TodayScreen.js's own `celebrate` (SkylineScreen never had
  // this wired in — it was dev-only, so nothing noticed). Same priority
  // order and the same `wasChecked`/COUNT-always-eligible split as there;
  // `dueTodayCount` is this screen's equivalent of TodayScreen's
  // `summary` (both are daily-due-habits-only {total, done}). Logging
  // progress gets a celebration; undoing stays silent — handleBuild below
  // never calls this on the undo path, so there is no separate guard here.
  const celebrate = useCallback(
    (habit, delta = 1) => {
      const previousDone = dueTodayCount.done;
      const todayDone = habit.dueToday ? Math.min(dueTodayCount.total, previousDone + delta) : previousDone;

      const payload =
        buildStreakMilestone(habit, { shieldsAvailable }) ||
        buildHabitMilestone(habit, delta, { todayDone, todayTotal: dueTodayCount.total }) ||
        buildAllDoneCelebration(previousDone, todayDone, dueTodayCount.total) ||
        (habit.checkedInToday
          ? null
          : buildCheckInCelebration(habit, delta, { todayDone, todayTotal: dueTodayCount.total }));
      if (payload) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
        showCelebration(payload);
        maybePromptForReview(payload);
      }
    },
    [dueTodayCount, showCelebration, shieldsAvailable, maybePromptForReview],
  );

  // The one correctness-critical rule in this screen: a BOOLEAN habit
  // already checked in today can't be held again — toggleCheckIn is a
  // toggle, and allowing a second hold would delete today's check-in. COUNT
  // habits have no such ceiling; each hold logs one more unit, same as the
  // existing Today screen's "+1" tap.
  const getCanBuild = useCallback(
    (habitId) => {
      const habit = habitsById[habitId];
      if (!habit) return false;
      if (isCountMode(habit)) return true;
      return !habit.checkedInToday;
    },
    [habitsById],
  );

  const handleBuild = useCallback(
    async (habitId) => {
      const habit = habitsById[habitId];
      if (!habit) return;
      try {
        // `celebrate` only reads this pre-mutation `habit` snapshot plus the
        // fixed `delta` below — it never needed the mutation's own result.
        // It used to fire only after `await`ing the full round trip (the
        // check-in write, then useHabits.js's own post-mutation refresh), so
        // the celebration popup lagged behind the hold gesture by two
        // sequential network calls. Firing it first, same instant the
        // optimistic UI patch lands, matches how fast the build itself
        // already looks; the mutation (and its error toast on failure)
        // still happens right after.
        if (isCountMode(habit)) {
          celebrate(habit, 1);
          await addCheckIn(habitId, 1);
        } else if (!habit.checkedInToday) {
          celebrate(habit, 1);
          await toggleCheckIn(habitId);
        }
        setHasBuiltOnce(true);
      } catch (err) {
        showToast(`Could not update check-in — ${err instanceof Error ? err.message : 'Unknown error'}`, 'error');
      }
    },
    [habitsById, addCheckIn, toggleCheckIn, showToast, celebrate],
  );

  // Opened by SkylineHoldLayer's composed gesture (a tap, or a long press
  // under "Tap to build") — Phase 3b's tower sheet.
  const handleOpenTowerSheet = useCallback((habitId) => setTowerSheetHabitId(habitId), []);
  const closeTowerSheet = useCallback(() => setTowerSheetHabitId(null), []);
  const towerSheetHabit = towerSheetHabitId ? habitsById[towerSheetHabitId] : null;

  // Reached from a habit-reminder notification tap (NotificationCenterModal,
  // the real OS push listener — App.js's PushNotificationTapBridge —
  // navigateToTab('Today', { highlightHabitId })). TodayScreen.js scrolled
  // to and rang the habit's card; SkylineScreen has no equivalent card list
  // to scroll to, so this opens that habit's sheet directly instead — a
  // judgment call (no new visual design), not a pixel-identical port. A
  // tower habit opens TowerSheet; a weekly/monthly habit switches to the
  // Lots view and opens its current period's LotSheet. Param is cleared
  // immediately so re-focusing this screen later doesn't replay it.
  useEffect(() => {
    const incoming = route.params?.highlightHabitId;
    if (incoming == null) return;
    navigation.setParams({ highlightHabitId: undefined });
    const habit = habitsById[incoming];
    if (!habit) return;
    if (hasDailyTarget(habit)) {
      setTowerSheetHabitId(incoming);
    } else {
      const row = lots.rows.find((r) => r.habitId === incoming);
      const period = row?.periods.find((p) => p.isCurrent) || row?.periods[row.periods.length - 1];
      if (row && period) {
        setView('lots');
        setLotSheetKey({ habitId: incoming, periodKey: period.key });
      }
    }
  }, [route.params?.highlightHabitId, navigation, habitsById, lots, setView]);

  // Phase 3c's inside view, opened from the tower sheet's "Look inside" row.
  const handleOpenInsideView = useCallback((habit) => setInsideViewHabitId(habit.id), []);
  const closeInsideView = useCallback(() => setInsideViewHabitId(null), []);
  const insideViewHabit = insideViewHabitId ? habitsById[insideViewHabitId] : null;
  const insideViewSceneHabit = insideViewHabitId ? sceneHabitsById[insideViewHabitId] : null;

  // Phase 4's "Lay a foundation" form — opened either from the empty lot's
  // "Create your own" link (create mode) or from the tower sheet's Edit row
  // (edit mode, repointed off the old HabitsScreen deep-link).
  const handleOpenTowerForm = useCallback((habit) => {
    setTowerFormHabitId(habit ? habit.id : null);
    setTowerFormVisible(true);
  }, []);
  const closeTowerForm = useCallback(() => setTowerFormVisible(false), []);
  const towerFormHabit = towerFormHabitId ? habitsById[towerFormHabitId] : null;

  const handleAskAboutTower = useCallback((habit) => {
    setChatInitialQuestion(`Tell me about my progress on "${habit.name}"`);
    setChatVisible(true);
  }, []);
  const handleAskAboutDay = useCallback((habit, dayKey) => {
    const label = new Date(`${dayKey}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
    setChatInitialQuestion(`Tell me about my "${habit.name}" check-in on ${label}`);
    setChatVisible(true);
  }, []);
  const closeChat = useCallback(() => {
    setChatVisible(false);
    setChatInitialQuestion(null);
  }, []);

  // The lot sheet (design/skyline/17-lot-sheet-weekly.png,
  // 19-lot-sheet-monthly.png — SKYLINE.md section 4a's Phase 2b gate):
  // backdates or deletes a check-in for any day in a period, from a
  // LotTile tap or a row's "Add for another day" link. Errors are caught
  // and toasted inside LotSheet.js itself (same as InviteFriendsSheet's
  // pattern), not here — these two just do the real work and let a
  // rejection propagate.
  const handleBuildForDay = useCallback(
    async (habitId, dayKey) => {
      const habit = habitsById[habitId];
      if (!habit) return;
      if (isCountMode(habit)) {
        await addCheckIn(habitId, 1, dayKey);
      } else {
        await toggleCheckIn(habitId, dayKey);
      }
    },
    [habitsById, addCheckIn, toggleCheckIn],
  );

  // Keyed by id, not the row/period objects themselves — those get rebuilt
  // fresh on every `lots` recompute (e.g. right after a hold inside the
  // sheet), so holding onto the old objects would freeze the sheet's grid
  // and caption at whatever they looked like the moment it opened.
  const [lotSheetKey, setLotSheetKey] = useState(null); // { habitId, periodKey } | null
  const handleOpenLotSheet = useCallback(
    (row, period) => setLotSheetKey({ habitId: row.habitId, periodKey: period.key }),
    [],
  );
  const closeLotSheet = useCallback(() => setLotSheetKey(null), []);
  const lotSheetRow = lotSheetKey ? lots.rows.find((r) => r.habitId === lotSheetKey.habitId) : null;
  const lotSheetPeriod = lotSheetRow ? lotSheetRow.periods.find((p) => p.key === lotSheetKey.periodKey) : null;

  // Every overlay this screen can have open, closed together — used both by
  // the tab-re-tap reset below and by the tour-restart effect further down.
  // Kept as one list so the two call sites can't drift (a sheet added to
  // one and not the other silently reopens the same "stale sheet behind a
  // fresh screen" class of bug each was written to prevent).
  const closeAllSheets = useCallback(() => {
    closeTowerSheet();
    closeInsideView();
    closeTowerForm();
    closeChat();
    closeLotSheet();
    setArchivedTowersVisible(false);
    setAddHabitVisible(null);
    setMyStatsVisible(false);
    setPaywallCap(null);
    setPendingTemplate(null);
  }, [closeTowerSheet, closeInsideView, closeTowerForm, closeChat, closeLotSheet]);

  // Re-tapping the already-focused Skyline tab should land back on the main
  // scene wherever the user currently is, same as React Navigation's default
  // tab bar popping a stack to its root — FloatingTabBar.js re-implements
  // the event wiring but not this reset, since it has no notion of what
  // "root" means for any given tab. It does not reset the Daily/Weekly &
  // Monthly toggle, since that's a view choice, not a navigation stack.
  useEffect(() => {
    const unsubscribe = navigation.addListener('tabPress', () => {
      if (!navigation.isFocused()) return;
      closeAllSheets();
    });
    return unsubscribe;
  }, [navigation, closeAllSheets]);

  // Starting (or replaying, from Account Settings) the onboarding tour
  // always begins on this screen's plain scene (step 1's target is
  // SKYLINE_SCENE) — but a sheet left open from before replaying survives a
  // tab switch (it's local state here, not navigation state), so the tour
  // card ended up jumbled together with whatever was still open underneath
  // it (owner report, with a screenshot of Tower Details overlapping the
  // tour's first card). Same reset the tab-re-tap listener above already
  // does, run once whenever the tour transitions from inactive to active.
  const { active: tourActive } = useOnboardingTour();
  const wasTourActive = useRef(false);
  useEffect(() => {
    if (tourActive && !wasTourActive.current) {
      closeAllSheets();
    }
    wasTourActive.current = tourActive;
  }, [tourActive, closeAllSheets]);

  // Same sensible-defaults template flow as TodayScreen's own empty state —
  // the Skyline's empty-lot tap doesn't need the full "Lay a foundation"
  // form to offer a fast first habit (that form is Phase 4 scope). Board 115
  // added weekly/monthly templates alongside the original 6 daily ones —
  // cadenceType stays 'DAILY' regardless (mobile's create form always sends
  // that; period-only classification comes from weeklyTarget/monthlyTarget
  // being set with cadenceTarget left at the default 1, same shape
  // utils/cadence.js's hasDailyTarget already expects).
  const performAddTemplateHabit = useCallback(
    async (template) => {
      try {
        await createHabit({
          name: template.name,
          category: template.category,
          cadenceType: 'DAILY',
          cadenceTarget: 1,
          weeklyTarget: template.weeklyTarget || null,
          monthlyTarget: template.monthlyTarget || null,
          trackingMode: 'BOOLEAN',
          featuredGoal: false,
          scheduledTime: '',
          reminderEnabled: false,
        });
        setAddHabitVisible(null);
      } catch (err) {
        showToast(`Could not add habit — ${err instanceof Error ? err.message : 'Unknown error'}`, 'error');
      }
    },
    [createHabit, showToast],
  );

  // Which free-tier cap a template actually counts against — was hardcoded
  // to 'daily' back when every template was a daily habit; board 115's
  // weekly/monthly templates need their own real cap checked (and, if it's
  // hit, the matching paywall copy — see utils/entitlements.js's
  // paywallCopy, which already had correct weekly/monthly copy that this
  // call site just never reached).
  const handleAddTemplateHabit = useCallback(
    async (template) => {
      const cap = template.weeklyTarget ? 'weekly' : template.monthlyTarget ? 'monthly' : 'daily';
      if (isAtCap(cap, countByCap(habits), isPro)) {
        setPendingTemplate(template);
        setPaywallCap(cap);
        return;
      }
      await performAddTemplateHabit(template);
    },
    [habits, isPro, performAddTemplateHabit],
  );

  // First run (board 34): no habits at all. Not while the very first load is
  // still in flight, or a returning user would flash the empty state — and
  // not when the load itself failed (habitsError), or a returning user with
  // a full skyline who opened the app offline would see "lay your first
  // foundation" and read it as their data having vanished.
  const isEmpty = !loading && !habitsError && habits.length === 0;

  // Board 117 (owner-approved via design-review, 2026-12-08): a failed load
  // with genuinely nothing to show now gets its own "Couldn't load your
  // skyline" card with a real Try again action, instead of silently falling
  // through to the normal empty-of-towers view — which, for a brand-new
  // account whose very first load failed, looked like a broken blank
  // screen (a single dashed tile, an empty bottom sheet, no copy at all).
  // Still falls through to the normal populated view when habits.length > 0
  // (stale cached data) — a returning user who opened the app offline
  // shouldn't see their skyline replaced by an error card when there's
  // perfectly good data already on screen.
  const loadFailed = !loading && !!habitsError && habits.length === 0;
  const [retrying, setRetrying] = useState(false);
  const handleRetryLoad = useCallback(async () => {
    setRetrying(true);
    try {
      await refreshHabits();
    } finally {
      setRetrying(false);
    }
  }, [refreshHabits]);

  // Keyed on the message so a second distinct failure re-toasts, but a
  // repeat of the same one (e.g. useHabits.js's periodic retry-less
  // refresh) doesn't spam it every render. The load-failed card itself is
  // the primary signal now (board 117); this toast still fires for the
  // stale-data case above, where there's no card to show it instead.
  useEffect(() => {
    if (habitsError && habits.length > 0) showToast(habitsError, 'error');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [habitsError]);

  // Tower-cap notices (boards 52/55): an announcement for an automatic
  // top-out, or a pop-up in the last three days before a tower's cap. Held
  // back while another form/sheet is open so two layers never stack.
  const notices = useTopOutNotices(habits, !loading && !isEmpty && !towerFormVisible && !addHabitVisible);
  const [noticeBusy, setNoticeBusy] = useState(false);
  const handleWarningTopOut = async () => {
    const w = notices.warning;
    if (!w) return;
    setNoticeBusy(true);
    try {
      await topOutHabit(w.habit.id);
    } catch (err) {
      // The sheet is a Modal, so a toast would sit behind it; close it first.
      showToast(`Could not top out — ${err instanceof Error ? err.message : 'Unknown error'}`, 'error');
    } finally {
      notices.markWarned(w.habit);
      setNoticeBusy(false);
    }
  };
  const handleAnnouncementChangeCap = () => {
    const a = notices.announcement;
    if (!a) return;
    notices.markAnnounced(a.segment);
    handleOpenTowerForm(a.habit);
  };

  // Has a tower but has never built a floor (board 36). Derived from data, so
  // there is nothing to persist and it can't come back.
  const showFirstHoldHint =
    !loading && habits.length > 0 && view === 'daily' && !habits.some((h) => (h.checkIns || []).length > 0);

  return (
    <View style={styles.pageRoot}>
      <View style={StyleSheet.absoluteFill}>
        <SkyBackdrop
          stops={skyStops}
          kind={currentSkyKind}
          now={today}
          width={windowWidth}
          height={windowHeight}
          iconY={headerAreaHeight > 0 ? insets.top + headerAreaHeight + 55 : undefined}
          headerTop={insets.top}
          headerHeight={headerAreaHeight}
          clouds={view === 'daily'}
          mode={effectiveMode}
        />
      </View>
      <SafeAreaView style={styles.root} edges={['top']}>
        <View onLayout={(e) => setHeaderAreaHeight(e.nativeEvent.layout.height)}>
        {/* Boards 94/96 (design/skyline/, owner-approved 2026-11-26): the
            header card is always a dark translucent card regardless of the
            app's light/dark theme — clouds from SkyBackdrop show through it
            — not the theme's own background color. Opacity is lighter on
            light skies (day/overcast/snow) than dark ones (dawn/rain/night)
            so it still reads against a brighter sky. */}
        <View
          style={[
            styles.header,
            { backgroundColor: hexToRgba(skylineUI.dark.background, DARK_SKY_KINDS.has(currentSkyKind) ? 0.42 : 0.55) },
          ]}
        >
          <View style={styles.headerText}>
            <Text style={[styles.title, { color: HEADER_TITLE_COLOR }]} numberOfLines={1}>Skyline</Text>
            {/* Boards 01/16: two lines on Daily (date, then the built count),
                one line (date only) on Weekly & monthly. */}
            <Text style={[styles.subtitle, { color: HEADER_TEXT_COLOR }]} numberOfLines={1}>
              {loadFailed ? 'Not loaded yet' : isEmpty ? 'Your skyline starts here' : formatHeaderDate(today)}
            </Text>
            {view === 'daily' && !isEmpty && !loadFailed && (
              <Text style={[styles.subtitleLine2, { color: HEADER_TEXT_COLOR }]} numberOfLines={1}>
                {dueTodayCount.done} of {dueTodayCount.total} built today
              </Text>
            )}
          </View>
          <Pressable
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Finished and retired towers"
            onPress={() => setArchivedTowersVisible(true)}
            testID="skyline-archived-towers-icon"
          >
            <MaterialCommunityIcons name="archive-outline" size={20} color={HEADER_TITLE_COLOR} />
          </Pressable>
          {COACH_ENABLED && (
          <Pressable
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="Open Ask Habituate"
            onPress={() => {
              // Always clear any stale tower-scoped question before opening
              // from this plain icon — AskHabituateModal auto-sends
              // initialQuestion on becoming visible, so a leftover value
              // from a prior "Ask about this tower" would re-send it here.
              setChatInitialQuestion(null);
              setChatVisible(true);
            }}
          >
            <MaterialCommunityIcons name="chat-processing-outline" size={20} color={HEADER_TITLE_COLOR} />
          </Pressable>
          )}
          <Pressable
            style={styles.iconBtn}
            accessibilityRole="button"
            accessibilityLabel="My stats"
            onPress={() => setMyStatsVisible(true)}
          >
            <AvatarImage uri={user?.photoURL} name={user?.displayName} size={36} />
          </Pressable>
        </View>

        <View style={styles.viewSwitch}>
          <Pressable
            testID="skyline-view-daily"
            accessibilityRole="button"
            accessibilityLabel={`Daily view${view !== 'daily' && dailyOpenToday > 0 ? `, ${dailyOpenToday} open today` : ''}`}
            onPress={() => setView('daily')}
            style={[
              styles.viewSwitchSeg,
              { backgroundColor: hexToRgba(ui.background, 0.55) },
              view === 'daily' && { borderColor: ui.amber, borderWidth: 1.5 },
            ]}
          >
            <Text style={[styles.viewSwitchText, { color: ui.text }]}>Daily</Text>
            {view !== 'daily' && dailyOpenToday > 0 && (
              <View style={[styles.badge, { backgroundColor: ui.amber }]}>
                <Text style={styles.badgeText}>{dailyOpenToday}</Text>
              </View>
            )}
          </Pressable>
          <Pressable
            testID="skyline-view-lots"
            accessibilityRole="button"
            accessibilityLabel={`Weekly and monthly view${view !== 'lots' && lots.openToday > 0 ? `, ${lots.openToday} open today` : ''}`}
            onPress={() => setView('lots')}
            style={[
              styles.viewSwitchSeg,
              { backgroundColor: hexToRgba(ui.background, 0.55) },
              view === 'lots' && { borderColor: ui.amber, borderWidth: 1.5 },
            ]}
          >
            <Text style={[styles.viewSwitchText, { color: ui.text }]}>Weekly & Monthly</Text>
            {view !== 'lots' && lots.openToday > 0 && (
              <View style={[styles.badge, { backgroundColor: ui.amber }]}>
                <Text style={styles.badgeText}>{lots.openToday}</Text>
              </View>
            )}
          </Pressable>
        </View>
        </View>

        {loading && habits.length === 0 ? (
          // Only the true cold-start case blanks the screen — `loading` also
          // flips true→false on every refresh after a check-in
          // (useHabits.js's `run()` wraps every mutation in a refresh), and
          // gating the whole tree on that alone unmounted/remounted the
          // entire skyline on every single floor build, flashing blank each
          // time.
          <Text style={[styles.loading, { color: HEADER_TEXT_COLOR }]}>Loading your skyline…</Text>
        ) : loadFailed ? (
          <LoadFailedCard theme={ui} mode={effectiveMode} retrying={retrying} onRetry={handleRetryLoad} testID="skyline-load-failed" />
        ) : isEmpty ? (
          <FirstRunEmptyState onLayFoundation={() => setAddHabitVisible('daily')} theme={ui} skyColors={skyTextColors(currentSkyKind, effectiveMode)} />
        ) : (
          // Both tabs stay mounted at once, toggled with `display` instead
          // of a `view === 'lots' ? A : B` ternary — the ternary used to
          // fully unmount/remount whichever tab wasn't active, which is what
          // made switching tabs laggy (rebuilding the SVG tower scene or the
          // lot strip from scratch every time), not anything React.memo
          // could fix. `display: 'none'` removes a view from layout *and*
          // touch routing in RN, so the hidden tab can't receive taps or let
          // its hold gesture fire — verified on-device, not just assumed.
          <>
            <View style={[styles.stage, view !== 'lots' && styles.hidden]}>
              <LotsView
                rows={lots.rows}
                habitsById={habitsById}
                getCanBuild={getCanBuild}
                onBuild={handleBuild}
                onOpenSheet={handleOpenLotSheet}
                onAddHabit={() => setAddHabitVisible('period')}
                tapToBuild={tapToBuild}
                theme={ui}
                towerTheme={towerTheme}
                skyKind={currentSkyKind}
                mode={effectiveMode}
              />
              <LotSheet
                // Keyed by the period being shown — see LotSheet.js's doc
                // comment on why this must force a fresh mount per period
                // rather than letting stale local state (the selected day)
                // survive from whichever period was open before.
                key={lotSheetKey ? `${lotSheetKey.habitId}-${lotSheetKey.periodKey}` : 'none'}
                visible={!!lotSheetKey}
                onClose={closeLotSheet}
                row={lotSheetRow}
                period={lotSheetPeriod}
                habit={lotSheetKey ? habitsById[lotSheetKey.habitId] : null}
                tapToBuild={tapToBuild}
                theme={ui}
                onBuildDay={handleBuildForDay}
                onRemoveCheckIn={removeCheckIn}
              />
            </View>
            <View
              style={[styles.stage, view !== 'daily' && styles.hidden]}
              onLayout={(e) => setStageHeight(e.nativeEvent.layout.height)}
            >
              {/* Cropped from the top (sky), never the bottom — a short screen
                  shows less sky above the towers, not a tower's base/labels
                  clipped off behind the collapsed sheet (see sheetPeekHeight,
                  which grows when the floating tab bar is on). */}
              <View
                ref={tourSceneRef}
                collapsable={false}
                style={[
                  styles.sceneWrap,
                  stageHeight > 0 && { height: Math.min(560, stageHeight - sheetPeekHeight) },
                ]}
              >
                <View style={styles.sceneAnchorBottom}>
                  <SkylineView
                    habits={sceneHabits}
                    scene={scene}
                    containerWidth={windowWidth}
                    showTouchables={false}
                    skyKind={currentSkyKind}
                    mode={effectiveMode}
                    onAddHabit={() => setAddHabitVisible('daily')}
                    interactiveOverlay={
                      <>
                        <SkylineHoldLayer
                          hitTargets={scene.hitTargets}
                          labels={scene.accessibilityLabels}
                          getCanBuild={getCanBuild}
                          onBuild={handleBuild}
                          onOpenSheet={handleOpenTowerSheet}
                          tapToBuild={tapToBuild}
                          theme={ui}
                        />
                        {/* Invisible tour-target marker over the first tower's
                            hold zone (same rect as its hit target). */}
                        {scene.hitTargets[0] ? (
                          <View
                            ref={tourHoldTowerRef}
                            collapsable={false}
                            pointerEvents="none"
                            style={{
                              position: 'absolute',
                              left: scene.hitTargets[0].x,
                              top: scene.hitTargets[0].y,
                              width: scene.hitTargets[0].width,
                              height: scene.hitTargets[0].height,
                            }}
                          />
                        ) : null}
                      </>
                    }
                  />
                </View>
              </View>
              <SkylineHabitSheet
                habits={sceneHabits}
                habitsById={habitsById}
                getCanBuild={getCanBuild}
                onBuild={handleBuild}
                onOpenSheet={handleOpenTowerSheet}
                tapToBuild={tapToBuild}
                theme={ui}
                stageHeight={stageHeight}
              />
              {/* Invisible tour-target marker over the collapsed sheet peek. */}
              <View
                ref={tourSheetRef}
                collapsable={false}
                pointerEvents="none"
                style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: sheetPeekHeight }}
              />
              {showFirstHoldHint && <FirstHoldHint theme={ui} />}
              <TowerSheet
                // No key here on purpose, unlike LotSheet.js — this is now a
                // permanent bottom sheet (design-review board 03), not a
                // Modal that can remount for free; forcing a remount per
                // habit would skip the slide-down close animation entirely.
                // TowerSheet.js resets its own local backdate-picker state
                // (selectedDateKey, showBackdate) via an effect keyed off
                // habit.id instead.
                visible={!!towerSheetHabitId}
                onClose={closeTowerSheet}
                habit={towerSheetHabit}
                theme={ui}
                towerTheme={towerTheme}
                tapToBuild={tapToBuild}
                categoryColors={categoryColors}
                stageHeight={stageHeight}
                onAskAboutTower={COACH_ENABLED ? handleAskAboutTower : undefined}
                onOpenInsideView={handleOpenInsideView}
                onEdit={handleOpenTowerForm}
              />
              <TowerInsideView
                visible={!!insideViewHabitId}
                onClose={closeInsideView}
                habit={insideViewHabit}
                sceneHabit={insideViewSceneHabit}
                today={today}
                uiTheme={ui}
                towerTheme={towerTheme}
                tapToBuild={tapToBuild}
                onAskAboutTower={COACH_ENABLED ? handleAskAboutTower : undefined}
                onAskAboutDay={COACH_ENABLED ? handleAskAboutDay : undefined}
              />
            </View>
          </>
        )}

      {/* ArchivedTowersSheet and TowerForm used to be nested inside the
          view==='daily'-only stage wrapper right above (styles.hidden
          applies display:'none' to it on the Weekly & Monthly tab) — both
          are universal, reachable from either tab's own header icon/CTA,
          so they belong down here with the other always-mounted modals,
          not trapped behind a tab-specific display:none ancestor. */}
      <ArchivedTowersSheet
        visible={archivedTowersVisible}
        onClose={() => setArchivedTowersVisible(false)}
        theme={ui}
        towerTheme={towerTheme}
        effectiveMode={effectiveMode}
        categoryColors={categoryColors}
        onAskAboutTower={COACH_ENABLED ? handleAskAboutTower : undefined}
        onAskAboutDay={COACH_ENABLED ? handleAskAboutDay : undefined}
      />
      <TowerForm
        key={towerFormHabitId ?? 'new'}
        visible={towerFormVisible}
        onClose={closeTowerForm}
        habit={towerFormHabit}
        theme={ui}
        towerTheme={towerTheme}
        categoryColors={categoryColors}
      />

      <MyStatsModal visible={myStatsVisible} onClose={() => setMyStatsVisible(false)} />
      <Toast toast={toast} onHide={hideToast} />
      <LocationPermissionModal
        visible={hasBuiltOnce && needsLocationPrompt && pushPromptDone}
        onAllow={requestLocation}
        onDismiss={skipLocationPrompt}
      />
      <AskHabituateModal
        visible={chatVisible}
        onClose={closeChat}
        habits={habits}
        initialQuestion={chatInitialQuestion}
      />
      {notices.announcement ? (
        <TopOutNoticeSheet
          visible
          testID="top-out-announcement"
          theme={ui}
          title={`${notices.announcement.habit.name} topped out`}
          body={`It reached ${towerCapDays(notices.announcement.habit)} days, the cap you set when you created this habit. A fresh tower is ready${
            notices.announcement.habit.streak > 0 ? ` and your ${notices.announcement.habit.streak} day run carries over` : ''
          }. You can change the cap any time in Edit.`}
          primaryLabel="Got it"
          secondaryLabel="Change cap"
          onPrimary={() => notices.markAnnounced(notices.announcement.segment)}
          onSecondary={handleAnnouncementChangeCap}
          onDismiss={() => notices.markAnnounced(notices.announcement.segment)}
        />
      ) : notices.warning ? (
        <TopOutNoticeSheet
          visible
          testID="top-out-warning"
          theme={ui}
          busy={noticeBusy}
          title={`${notices.warning.habit.name} tops out in ${notices.warning.daysToGo} ${notices.warning.daysToGo === 1 ? 'day' : 'days'}`}
          body={`It finishes on its own at ${notices.warning.capDays} days, the cap you set when you created it. Top it out now, or change the cap in Edit. Your run carries over and nothing is lost.`}
          primaryLabel="Top out now"
          secondaryLabel="Not now"
          onPrimary={handleWarningTopOut}
          onSecondary={() => notices.markWarned(notices.warning.habit)}
        />
      ) : null}
      <FoundationTemplates
        visible={!!addHabitVisible}
        cadence={addHabitVisible === 'period' ? 'period' : 'daily'}
        onClose={() => setAddHabitVisible(null)}
        onSelectTemplate={handleAddTemplateHabit}
        onCustom={() => {
          setAddHabitVisible(null);
          handleOpenTowerForm(null);
        }}
        theme={ui}
        mode={effectiveMode}
      />
      <PaywallSheet
        visible={!!paywallCap}
        cap={paywallCap}
        counts={countByCap(habits)}
        onClose={() => {
          setPaywallCap(null);
          setPendingTemplate(null);
        }}
        onUnlocked={() => {
          setPaywallCap(null);
          const template = pendingTemplate;
          setPendingTemplate(null);
          if (template) performAddTemplateHabit(template);
        }}
      />
      </SafeAreaView>
      <TourHighlight scope={TOUR_SCOPES.SKYLINE} />
    </View>
  );
}

const styles = StyleSheet.create({
  pageRoot: { flex: 1 },
  root: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginHorizontal: 12,
    marginTop: 8,
    borderRadius: 24,
  },
  headerText: { flex: 1 },
  title: { fontFamily: fonts.extraBold, fontSize: 28 },
  subtitle: { fontFamily: fonts.regular, fontSize: 14, marginTop: 2 },
  subtitleLine2: { fontFamily: fonts.regular, fontSize: 14 },
  // 44dp circles, 8dp gaps (boards 01/16).
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    marginLeft: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(128,140,155,0.22)',
  },
  viewSwitch: { flexDirection: 'row', paddingHorizontal: 12, marginTop: 14, marginBottom: 8, gap: 8 },
  viewSwitchSeg: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  viewSwitchText: { fontFamily: fonts.semiBold, fontSize: 13 },
  badge: {
    marginLeft: 6,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 11, color: '#1A1300' },
  loading: { padding: 24, fontSize: 14 },
  stage: { flex: 1, overflow: 'hidden' },
  hidden: { display: 'none' },
  sceneWrap: { height: 560, overflow: 'hidden' },
  sceneAnchorBottom: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 560 },
});
