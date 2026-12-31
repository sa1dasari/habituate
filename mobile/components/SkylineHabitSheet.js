import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Gesture, GestureDetector } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import HoldPillButton from './HoldPillButton';
import { useTabBarOverlayInset } from '../hooks/useFloatingTabBar';
import { useAppTheme } from '../hooks/useAppTheme';
import { isCountMode } from '../utils/cadence';
import { fonts } from '../theme';

export const SHEET_PEEK_HEIGHT_BASE = 170;
const EXPANDED_RATIO = 0.6; // how much of the stage the sheet covers when pulled up

// Board 105 (owner-approved 2026-12-04): same amber family as
// FloatingTabBar.js's active-tab color/pill, reused here for the
// COUNT-mode "N today" chip.
const COUNT_BADGE_COLORS = {
  dark: { text: '#F2C14E', fill: 'rgba(242,193,78,0.16)' },
  light: { text: '#B45309', fill: 'rgba(180,83,9,0.12)' },
};

/**
 * The actual peek height to use — base + however much room the floating tab
 * bar's overlay needs (0 when docked), board 101: "on the Skyline tab the
 * sheet peek height grows by the same amount, so the sheet never rests
 * under the bar." SkylineScreen.js calls this too (its scene height and
 * tour-target marker both key off the same number) so the two can't drift.
 */
export function useSheetPeekHeight() {
  return SHEET_PEEK_HEIGHT_BASE + useTabBarOverlayInset();
}

/**
 * The persistent bottom sheet list below the skyline scene
 * (design/skyline/01-skyline.png). A draggable card, not a sheet
 * locked to the bottom of the screen: collapsed it peeks a couple of rows
 * above the screen edge; dragging the handle up to roughly the middle of
 * the stage lets it scroll the full habit list on top of the skyline, same
 * as a native bottom sheet. `stageHeight` comes from the screen's own
 * onLayout (no hardcoded device height — CLAUDE.md section 7). Also the
 * full non-visual equivalent of the skyline for a screen reader (section
 * 13): every tower's name, run length, and build action are plain rows
 * here, not just shapes.
 */
export default function SkylineHabitSheet({ habits, habitsById, getCanBuild, onBuild, onOpenSheet, onAddHabit, tapToBuild, theme, stageHeight }) {
  const peekHeight = useSheetPeekHeight();
  const overlayInset = useTabBarOverlayInset();
  const { effectiveMode } = useAppTheme();
  const badgeColors = COUNT_BADGE_COLORS[effectiveMode] || COUNT_BADGE_COLORS.dark;
  const measured = stageHeight > 0;
  const isFirstRun = habits.length === 0;
  const collapsedY = measured ? Math.max(0, stageHeight - peekHeight) : 0;
  // Pulling up `overlayInset` further than the plain 60% ratio when the
  // floating bar is on — not just padding the scrollable content — matters
  // because EXPANDED_RATIO caps how tall the revealed, scrollable window
  // itself can ever be: padding alone adds more to scroll *through*, but if
  // the window has no slack bigger than that padding, the last row can
  // still never clear the bar's band at the window's own bottom edge. Both
  // together (this, plus the content's own bottom padding below) make sure
  // there's real room to scroll the last row clear, not just more content
  // stacked in a window too short to ever reveal it.
  const expandedY = measured ? Math.max(0, stageHeight - stageHeight * EXPANDED_RATIO - overlayInset) : 0;

  const translateY = useSharedValue(collapsedY);
  const startY = useSharedValue(collapsedY);
  // Drives the accessibility toggle's label/state — kept on the JS side
  // (not read off the shared value) since a screen reader needs a plain
  // boolean, not an animated frame value.
  const [expanded, setExpanded] = useState(false);

  // Keep the shared value in step as stageHeight settles (first layout pass
  // reports 0, then the real height) without snapping mid-drag. An effect,
  // not a render-phase write, so a stageHeight change (e.g. rotation) while
  // the sheet is open doesn't yank an expanded sheet shut.
  const lastCollapsedY = useRef(collapsedY);
  useEffect(() => {
    if (!measured || lastCollapsedY.current === collapsedY) return;
    lastCollapsedY.current = collapsedY;
    if (!expanded) translateY.value = collapsedY;
  }, [measured, collapsedY, expanded, translateY]);

  const snapTo = (target, nowExpanded) => {
    translateY.value = withSpring(target, { damping: 50, stiffness: 400 });
    setExpanded(nowExpanded);
  };

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .onStart(() => {
          startY.value = translateY.value;
        })
        .onUpdate((event) => {
          const next = startY.value + event.translationY;
          translateY.value = Math.min(collapsedY, Math.max(expandedY, next));
        })
        .onEnd(() => {
          const midpoint = (collapsedY + expandedY) / 2;
          const nowExpanded = translateY.value < midpoint;
          runOnJS(snapTo)(nowExpanded ? expandedY : collapsedY, nowExpanded);
        }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [collapsedY, expandedY],
  );

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  // Board 119 (owner-approved via design-review, 2026-12-09): true first run
  // (no habits at all) reuses this same sheet shell (handle, radius, surface)
  // instead of the old FirstRunEmptyState card, so there's one bottom-sheet
  // template for every habit count, not a bespoke empty-state layout. No
  // drag/expand here — there's nothing further to reveal — so this skips the
  // pan gesture and just sizes to its own content, with the same
  // tab-bar-safe bottom padding (`overlayInset`) the row list uses.
  if (isFirstRun) {
    return (
      <View style={[styles.sheet, { backgroundColor: theme.surfaceLow }]} testID="skyline-sheet-first-run">
        <View style={styles.handleZone}>
          <View style={[styles.handle, { backgroundColor: theme.muted }]} />
        </View>
        <View style={[styles.firstRunContent, { paddingBottom: 24 + overlayInset }]}>
          <Text style={[styles.firstRunTitle, { color: theme.text }]}>Lay your first foundation</Text>
          <Text style={[styles.firstRunBody, { color: theme.muted }]}>
            Tap New to start a tower. Each time you build a floor, it grows.
          </Text>
          <Pressable
            style={[styles.firstRunCta, { backgroundColor: theme.amber }]}
            onPress={onAddHabit}
            testID="skyline-sheet-lay-foundation"
            accessibilityRole="button"
            accessibilityLabel="Lay a foundation"
          >
            <Text style={styles.firstRunCtaText}>Lay a foundation</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  return (
    <>
      {/* Pulled up, the sheet only covers the bottom ~40% of the stage,
          leaving towers exposed above it — without this, a tap there fell
          straight through to whichever tower sat behind the sheet's own
          now-exposed gap and opened that tower's own details instead of
          just closing the list first (same convention every other
          popup/sheet in the app already follows). Rendered as this
          component's own earlier sibling, not nested inside the sheet's
          box, so it only ever covers the area the sheet itself doesn't —
          the sheet (painted after it, same stacking order TowerSheet.js's
          own backdrop+sheet pair relies on) still receives its own taps
          normally. */}
      {expanded && (
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => snapTo(collapsedY, false)}
          testID="skyline-sheet-backdrop"
          accessibilityRole="button"
          accessibilityLabel="Collapse habit list"
        />
      )}
    <Animated.View
      style={[
        measured ? styles.sheet : styles.unmeasuredFallback,
        { backgroundColor: theme.surfaceLow },
        measured && { height: stageHeight },
        measured && animatedStyle,
      ]}
    >
      <GestureDetector gesture={panGesture}>
        <View
          style={styles.handleZone}
          testID="skyline-sheet-handle"
          accessibilityRole="button"
          accessibilityLabel={expanded ? 'Collapse habit list' : 'Expand habit list'}
          accessible
          onAccessibilityTap={() => snapTo(expanded ? collapsedY : expandedY, !expanded)}
        >
          <View style={[styles.handle, { backgroundColor: theme.muted }]} />
        </View>
      </GestureDetector>
      <ScrollView
        style={styles.scrollFlex}
        contentContainerStyle={[styles.list, { paddingBottom: 24 + overlayInset }]}
      >
        {habits.map((habit) => {
          const canBuild = getCanBuild(habit.id);
          // Board 105: a count-today chip beside the name, COUNT-mode
          // habits only — `habits` (sceneHabits) carries enough to know
          // trackingMode, but not todayCount; that lives on the raw habit
          // object (habitsById), already kept in step with every optimistic
          // check-in patch (useHabits.js's patchHabitCheckIns).
          const fullHabit = habitsById?.[habit.id];
          const countToday = isCountMode(habit) ? fullHabit?.todayCount || 0 : null;
          return (
            <View key={habit.id} style={styles.row}>
              <Pressable
                style={styles.rowPress}
                onPress={() => onOpenSheet?.(habit.id)}
                accessibilityRole="button"
                accessibilityLabel={
                  countToday !== null
                    ? `${habit.name}, ${countToday} ${countToday === 1 ? 'time' : 'times'} today`
                    : `Open ${habit.name}'s tower details`
                }
                testID={`skyline-sheet-row-${habit.id}`}
              >
                <View style={[styles.dot, { backgroundColor: habit.color }]} />
                <View style={styles.labelWrap}>
                  <View style={styles.nameRow}>
                    <Text style={[styles.name, { color: theme.text }]}>{habit.name}</Text>
                    {countToday !== null && (
                      <View
                        style={[
                          styles.countBadge,
                          { backgroundColor: countToday > 0 ? badgeColors.fill : 'transparent' },
                          countToday === 0 && { borderWidth: 1, borderColor: theme.muted },
                        ]}
                        testID={`skyline-sheet-count-badge-${habit.id}`}
                      >
                        <Text style={[styles.countBadgeText, { color: countToday > 0 ? badgeColors.text : theme.muted }]}>
                          {countToday}×
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.meta, { color: theme.muted }]}>
                    {habit.currentRun > 0 ? `${habit.currentRun}-day run` : 'No run yet'}
                  </Text>
                </View>
              </Pressable>
              <HoldPillButton
                // Already built today = can't hold again — true only for a
                // BOOLEAN habit that's checked in; COUNT habits can always
                // hold more, so they never show "Built" here.
                built={!canBuild}
                canBuild={canBuild}
                tapToBuild={tapToBuild}
                onBuild={() => onBuild(habit.id)}
                color={habit.color}
                label={habit.name}
                theme={theme}
              />
            </View>
          );
        })}
      </ScrollView>
    </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    // Board 119: bumped from 20 to 28 to match the reused first-run content's
    // radius — one shape for this sheet regardless of habit count.
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    // Without this, the ScrollView's content could render past this
    // View's own bounds when expanded (the list taller than the revealed
    // area) rather than scrolling internally — the overflow didn't get
    // clipped, it just carried on past the sheet and under the tab bar,
    // reading as the last rows being cropped off by the tab bar itself.
    overflow: 'hidden',
  },
  unmeasuredFallback: { flex: 1, borderTopLeftRadius: 28, borderTopRightRadius: 28, overflow: 'hidden' },
  // First run reuses `sheet` as-is (absolute, bottom:0, left:0, right:0) —
  // with no explicit height set (unlike the populated case's
  // `height: stageHeight`), RN sizes it to its own content, so it hugs the
  // bottom edge at its natural height instead of filling the whole stage.
  firstRunContent: { paddingHorizontal: 20, paddingTop: 4 },
  firstRunTitle: { fontFamily: fonts.extraBold, fontSize: 22, lineHeight: 28 },
  firstRunBody: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, marginTop: 8, marginBottom: 18 },
  firstRunCta: { minHeight: 54, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  firstRunCtaText: { fontFamily: fonts.bold, fontSize: 18, color: '#1A1300' },
  handleZone: { height: 44, justifyContent: 'center', alignItems: 'center' },
  handle: { width: 36, height: 4, borderRadius: 2, opacity: 0.4 },
  // flex:1 so the ScrollView itself is bounded by the sheet's fixed height
  // (contentContainerStyle alone only sizes the content, not the scroller).
  scrollFlex: { flex: 1 },
  list: { paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(128,128,128,0.2)' },
  // Tapping the dot/name/run opens the tower sheet, same as tapping the
  // tower itself — the Hold/Built pill stays a separate sibling (not
  // nested inside this Pressable) so its own hold gesture never has to
  // compete with this row's simple tap.
  rowPress: { flex: 1, flexDirection: 'row', alignItems: 'center' },
  dot: { width: 14, height: 14, borderRadius: 4, marginRight: 14 },
  labelWrap: { flex: 1 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  name: { fontFamily: fonts.bold, fontSize: 17 },
  // Board 105: 24 high, radius 12, 12/800 — "0x" is the outlined/muted
  // variant (transparent fill, border instead), everything else is the
  // filled amber chip.
  countBadge: { height: 24, minWidth: 24, paddingHorizontal: 7, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  countBadgeText: { fontFamily: fonts.extraBold, fontSize: 12 },
  meta: { fontFamily: fonts.regular, fontSize: 13, marginTop: 2 },
});
