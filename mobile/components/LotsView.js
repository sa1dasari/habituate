import React, { useMemo, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import LotTile, { LotLegend, SIZE as DEFAULT_TILE_SIZE, TILE_GAP } from './LotTile';
import HoldPillButton from './HoldPillButton';
import { useTabBarOverlayInset } from '../hooks/useFloatingTabBar';
import { skyTextColors } from '../utils/sky';
import { fonts, radii } from '../theme';

// Must match `styles.list`'s paddingHorizontal below — kept as one constant
// so the tile-fill math and the actual padding can't drift apart.
const LIST_PADDING = 20;

/**
 * The Weekly/monthly ("lots") view (SKYLINE.md section 4a) — one row per
 * habit: a header (color dot, name, cadence, run), a horizontal strip of
 * lots scrolling back through history (newest on the right, scrolled there
 * by default), and a persistent Hold/Tap pill for the current, in-progress
 * period — not one you have to scroll the strip to find, same as a daily
 * row's pill sits outside the tower art. Reuses `getCanBuild`/`onBuild` from
 * the screen as-is: both already key off `habit.checkedInToday`, which the
 * backend sets from any check-in today regardless of cadence (SKYLINE.md
 * section 4a), so a BOOLEAN weekly/monthly habit is correctly blocked from
 * a second same-day hold and a COUNT one isn't, with no extra plumbing.
 */
export default function LotsView({ rows, habitsById, getCanBuild, onBuild, onOpenSheet, onAddHabit, tapToBuild, theme, towerTheme, skyKind, mode }) {
  const skyColors = useMemo(() => skyTextColors(skyKind, mode), [skyKind, mode]);
  // Each tile's square size (LotTile.js's SIZE) is a fixed 76dp regardless of
  // device width, so the strip almost never divides evenly into whole tiles
  // — scrolled to the newest period, the leftmost tile was sliced by
  // whatever fraction was left over, reading as a cut-off edge rather than
  // flush against the screen. Computing the tile size from the real,
  // measured screen width instead — keeping the tile count close to what
  // the fixed 76dp default would have shown — makes a whole number of tiles
  // exactly fill the strip, on every device, so there is never a partial
  // tile at either edge: scrolled fully right, the first visible tile's
  // left edge lands exactly at the strip's left edge and the last tile's
  // right edge exactly at its right edge, by construction.
  const { width: windowWidth } = useWindowDimensions();
  const tileSize = useMemo(() => {
    const availableWidth = windowWidth - LIST_PADDING * 2;
    const defaultPitch = DEFAULT_TILE_SIZE + TILE_GAP;
    const tileCount = Math.max(3, Math.round((availableWidth + TILE_GAP) / defaultPitch));
    return (availableWidth - (tileCount - 1) * TILE_GAP) / tileCount;
  }, [windowWidth]);

  const overlayInset = useTabBarOverlayInset();

  const isEmpty = rows.length === 0;

  // The add-habit button + its context (empty text, or nothing for the
  // populated case) — a separate block so the empty case can be centered in
  // the leftover vertical space below instead of sitting right under the
  // stage, where it collided with SkyBackdrop's sun (that icon's position is
  // tuned for the Daily tab's tower scene, not this list, which starts much
  // higher up with nothing above it when there are no rows yet).
  const addHabitBlock = (
    <>
      {isEmpty && (
        <Text style={[styles.empty, { color: skyColors.meta }]}>
          No weekly or monthly habits yet. Lay a foundation with a weekly or monthly target to see it here.
        </Text>
      )}
      {/* Board 113: the same FoundationTemplates picker the Daily tab's
          dashed "+ New" tile already opens — shown whether or not the tab
          has any habits yet, since an empty tab has no other way in. */}
      <Pressable
        onPress={onAddHabit}
        style={[
          styles.addHabitBtn,
          {
            borderColor: theme.amber,
            backgroundColor: mode === 'dark' ? 'rgba(22,27,33,0.82)' : 'rgba(255,255,255,0.84)',
          },
        ]}
        testID="lots-add-habit"
        accessibilityRole="button"
        accessibilityLabel="Add a weekly or monthly habit"
      >
        <MaterialCommunityIcons name="plus" size={20} color={theme.amber} />
        <Text style={[styles.addHabitText, { color: theme.amber }]}>Add a weekly or monthly habit</Text>
      </Pressable>
      {!isEmpty && <LotLegend theme={theme} />}
    </>
  );

  return (
    <ScrollView contentContainerStyle={[styles.list, { paddingBottom: 24 + overlayInset, flexGrow: 1 }]}>
      {rows.map((row) => (
        <LotRow
          key={row.habitId}
          row={row}
          habit={habitsById[row.habitId]}
          getCanBuild={getCanBuild}
          onBuild={onBuild}
          onOpenSheet={onOpenSheet}
          tapToBuild={tapToBuild}
          theme={theme}
          towerTheme={towerTheme}
          tileSize={tileSize}
          skyColors={skyColors}
        />
      ))}
      {isEmpty ? <View style={styles.emptyCenter}>{addHabitBlock}</View> : addHabitBlock}
    </ScrollView>
  );
}

const LotRow = React.memo(function LotRow({ row, habit, getCanBuild, onBuild, onOpenSheet, tapToBuild, theme, towerTheme, tileSize, skyColors }) {
  const stripRef = useRef(null);
  const canBuild = habit ? getCanBuild(habit.id) : false;
  // `row.periods` can reach back years (the lot sheet's own backdating
  // range) — the horizontal strip only ever shows the recent default
  // window (`row.recentPeriods`, a plain suffix of `periods`), or it would
  // render a tile per period going back that far. The sheet itself still
  // gets the full `row.periods` for its own prev/next navigation.
  const stripPeriods = row.recentPeriods || row.periods;
  const currentPeriod = stripPeriods[stripPeriods.length - 1];
  // One stable callback per period, not a fresh arrow on every render — a
  // memoized LotTile only skips re-rendering if `onPress` is referentially
  // the same across renders, and `row`/`period` are themselves stable
  // (SkylineScreen's `lots` useMemo only rebuilds them when habits/today
  // actually change), so these can genuinely stay put.
  const pressHandlers = useMemo(
    () => stripPeriods.map((period) => () => onOpenSheet?.(row, period)),
    [row, stripPeriods, onOpenSheet],
  );

  return (
    <View style={styles.row}>
      <View style={styles.header}>
        <View style={[styles.dot, { backgroundColor: row.color }]} />
        <View style={styles.headerText}>
          <Text style={[styles.name, { color: skyColors.main }]}>{row.name}</Text>
          <Text style={[styles.meta, { color: skyColors.meta }]}>
            {row.cadenceLabel}
            {row.runLabel ? ` · ${row.runLabel}` : ''}
          </Text>
        </View>
      </View>

      <ScrollView
        ref={stripRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.strip}
        snapToInterval={tileSize + TILE_GAP}
        decelerationRate="fast"
        onContentSizeChange={() => stripRef.current?.scrollToEnd({ animated: false })}
      >
        {stripPeriods.map((period, i) => (
          <LotTile
            key={period.key}
            period={period}
            color={row.color}
            theme={theme}
            towerTheme={towerTheme}
            skyColors={skyColors}
            onPress={pressHandlers[i]}
            size={tileSize}
            last={i === stripPeriods.length - 1}
          />
        ))}
      </ScrollView>

      <View style={styles.pillRow}>
        <Text style={[styles.pillLabel, { color: skyColors.meta }]}>
          {row.periodKind === 'monthly' ? 'This month' : 'This week'}
        </Text>
        <HoldPillButton
          built={!canBuild}
          canBuild={canBuild}
          tapToBuild={tapToBuild}
          onBuild={() => onBuild(row.habitId)}
          color={row.color}
          label={row.name}
          theme={theme}
        />
      </View>

      <Pressable
        onPress={() => onOpenSheet?.(row, currentPeriod)}
        hitSlop={8}
        testID={`lot-add-another-day-${row.habitId}`}
        accessibilityRole="button"
        accessibilityLabel={`Add a ${row.name} check-in for another day`}
      >
        <Text style={[styles.addAnotherDay, { color: skyColors.link }]}>Add for another day ›</Text>
      </Pressable>
      <View style={[styles.divider, { backgroundColor: 'rgba(128,128,128,0.2)' }]} accessibilityElementsHidden importantForAccessibility="no" />
    </View>
  );
});

const styles = StyleSheet.create({
  list: { paddingHorizontal: LIST_PADDING, paddingTop: 16 },
  // Centers the empty-state text + add-habit button in the available space
  // below the sky's sun icon, instead of both sitting right at the top of
  // the scroll area where they collided with it.
  emptyCenter: { flex: 1, justifyContent: 'center' },
  row: { marginBottom: 20 },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  dot: { width: 14, height: 14, borderRadius: 4, marginRight: 10 },
  headerText: { flex: 1 },
  name: { fontFamily: fonts.bold, fontSize: 17 },
  meta: { fontFamily: fonts.regular, fontSize: 13, marginTop: 2 },
  // No paddingRight here (there was an 8px one before) — any trailing
  // padding would throw off the "N whole tiles exactly fill the strip"
  // math above, reintroducing a partial tile at the edge.
  strip: {},
  pillRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  pillLabel: { fontFamily: fonts.semiBold, fontSize: 13 },
  addAnotherDay: { fontFamily: fonts.semiBold, fontSize: 13, marginTop: 10 },
  divider: { height: StyleSheet.hairlineWidth, marginTop: 16 },
  // marginTop was 40 before — redundant now that emptyCenter vertically
  // centers this block itself, and that fixed value was part of what
  // collided with the sun icon.
  empty: { fontSize: 14, textAlign: 'center', marginBottom: 8 },
  // Board 113: dashed border, own translucent backing fill so it stays
  // legible over any sky kind behind it, 12 gap down to the legend card.
  addHabitBtn: {
    height: 56,
    borderRadius: 20,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 16,
    marginBottom: 12,
  },
  addHabitText: { fontFamily: fonts.bold, fontSize: 14 },
});
