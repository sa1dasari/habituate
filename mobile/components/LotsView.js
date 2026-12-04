import React, { useMemo, useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import LotTile, { LotLegend, SIZE as DEFAULT_TILE_SIZE, TILE_GAP } from './LotTile';
import HoldPillButton from './HoldPillButton';
import { useTabBarOverlayInset } from '../hooks/useFloatingTabBar';
import { fonts, skylineUI } from '../theme';

// Must match `styles.list`'s paddingHorizontal below — kept as one constant
// so the tile-fill math and the actual padding can't drift apart.
const LIST_PADDING = 20;
// This row's own name/meta/"This week" text paints directly over the sky
// backdrop (LotTile's calendar cards carry their own background and stay
// correctly theme-aware — only text with no card of its own needs this).
// The sky's brightness follows the real time of day, not the app's
// light/dark setting, so these stay fixed and always-legible, matching the
// header card's own established rule (boards 94/96).
const SKY_LABEL_COLOR = skylineUI.dark.text;
const SKY_LABEL_MUTED_COLOR = skylineUI.dark.muted;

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
export default function LotsView({ rows, habitsById, getCanBuild, onBuild, onOpenSheet, tapToBuild, theme, towerTheme }) {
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

  return (
    <ScrollView contentContainerStyle={[styles.list, { paddingBottom: 24 + overlayInset }]}>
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
        />
      ))}
      {rows.length === 0 && (
        <Text style={[styles.empty, { color: SKY_LABEL_MUTED_COLOR }]}>
          No weekly or monthly habits yet. Lay a foundation with a weekly or monthly target to see it here.
        </Text>
      )}
      {rows.length > 0 && <LotLegend theme={theme} />}
    </ScrollView>
  );
}

const LotRow = React.memo(function LotRow({ row, habit, getCanBuild, onBuild, onOpenSheet, tapToBuild, theme, towerTheme, tileSize }) {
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
          <Text style={[styles.name, { color: SKY_LABEL_COLOR }]}>{row.name}</Text>
          <Text style={[styles.meta, { color: SKY_LABEL_MUTED_COLOR }]}>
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
            onPress={pressHandlers[i]}
            size={tileSize}
            last={i === stripPeriods.length - 1}
          />
        ))}
      </ScrollView>

      <View style={styles.pillRow}>
        <Text style={[styles.pillLabel, { color: SKY_LABEL_MUTED_COLOR }]}>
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
        <Text style={[styles.addAnotherDay, { color: row.color }]}>Add for another day ›</Text>
      </Pressable>
      <View style={[styles.divider, { backgroundColor: 'rgba(128,128,128,0.2)' }]} accessibilityElementsHidden importantForAccessibility="no" />
    </View>
  );
});

const styles = StyleSheet.create({
  list: { paddingHorizontal: LIST_PADDING, paddingTop: 16 },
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
  empty: { fontSize: 14, textAlign: 'center', marginTop: 40 },
});
