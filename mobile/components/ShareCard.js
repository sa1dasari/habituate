import React, { useCallback, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { G } from 'react-native-svg';
import GradientIcon from './GradientIcon';
import SkyBackdrop from './SkyBackdrop';
import SkylineTower from './SkylineTower';
import AvatarImage from './AvatarImage';
import { useWeatherSky } from '../hooks/useWeatherSky';
import { useSkyOverride } from '../hooks/useSkyOverride';
import { skyKind } from '../utils/sky';
import { buildScene, finishedTowerIllustration, BASE_Y, X0, STEP, TOWER_W, DX } from '../utils/skylineScene';
import { buildShareSkylineHabits } from '../utils/shareCard';
import { toSceneHabit } from '../utils/skylineAdapter';
import { resolveHabitColor } from '../constants/towerColors';
import { buildCategoryTowerColors, fonts, iconHues, skyGradients, skylineTowerTheme, skylineUI, spacing, radii } from '../theme';
import { HABIT_CATEGORY_COLORS } from '../constants/habitCategories';

const categoryColors = buildCategoryTowerColors(HABIT_CATEGORY_COLORS);

// Board 112: a shared image otherwise has no way for the recipient to find
// the app — baked into the footer itself rather than relying on a separate
// share-sheet caption, since that isn't reliably preserved everywhere
// (Instagram Stories drops it outright). One constant so the install
// destination can change without touching the layout; CLAUDE.md flags
// habituate.app as not yet confirmed live, so this needs a real URL before
// store release.
const SHARE_INSTALL_URL_LABEL = 'habituate.app';

// Board 80/81 export sizes, scaled down to a comfortable on-screen/capture
// size — react-native-view-shot captures at the view's own rendered size
// (times device pixel ratio), not these exact pixel counts; this repo's
// existing MyStatsModal.js share card does the same, not forcing an exact
// output resolution.
const SQUARE = { width: 320, height: 320 };
const STORY = { width: 320, height: 569 }; // 320 * 16/9

// Board 150 (owner-approved 2026-12-29, supersedes board 80/81's choice to
// strip the crane/flag for a "celebratory" plain cap): both share cards now
// draw the real tower exactly as the Skyline tab does, lifecycle shapes
// included — a tower mid-construction shows its crane on a share card the
// same way it does in-app, because "no redesign" means no redesign.

// Board 147 (owner decision 2026-12-29): CityBackdrop — the dim, distant
// city-silhouette decoration boards 80/81 originally added for a single
// tower's ground context — is removed from every share card. With several
// real towers (and now, optionally, faded finished ones) already giving
// scale, the dim blocks read as fake extra towers rather than atmosphere.

// Every structural shape (floor/tower faces, caps, flags) is built via
// skylineScene.js's pointsToPath — a plain `Mx,yLx,yLx,y...Z` straight-line
// path, never a curve. Reading the crop bounds straight out of this d
// string (rather than duplicating skylineScene.js's own layout constants,
// e.g. CLOSED_SEGMENT_STEP_BACK/FLOOR_H, here) is what lets the crop
// correctly include a faded finished tower's geometry — which, unlike the
// active tower, never gets a hitTarget (skylineScene.js: "a hold must only
// ever land on the live segment").
const PATH_POINT = /(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g;
function shapesBoundingBox(shapes, idPredicate) {
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  shapes.forEach((s) => {
    if (s.kind !== 'path' || !idPredicate(s.id) || typeof s.d !== 'string') return;
    PATH_POINT.lastIndex = 0;
    let match = PATH_POINT.exec(s.d);
    while (match) {
      const x = Number(match[1]);
      const y = Number(match[2]);
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      match = PATH_POINT.exec(s.d);
    }
  });
  return minX === Infinity ? null : { minX, maxX, minY, maxY };
}

/**
 * The actual shareable artwork (boards 80/81/83/84/150) for either a single
 * tower (`subject="tower"`, default — pass `habit`) or the whole skyline
 * (`subject="skyline"` — pass `habits`, the full active daily-habit list).
 * Board 150: both run the real habit through the same toSceneHabit/
 * buildScene/SkylineTower pipeline the Skyline tab itself uses — real floor
 * history (open floors, Shield Days, lifecycle shapes included), not a
 * synthesized clean run — so this is the tab's own tower, cropped and
 * scaled, not a hand-drawn approximation. Follows the Skyline tab's own
 * sky/weather rule rather than a fixed "always night" sky.
 */
export default function ShareCard({
  habit,
  habits,
  row,
  subject = 'tower',
  format = 'square',
  showUsername = true,
  showFinishedTowers = true,
  showTowerNames = true,
  username,
  avatarUri,
  mode = 'dark',
}) {
  const { weatherCode, sunrise, sunset } = useWeatherSky();
  const { skyOverride } = useSkyOverride();
  const towerTheme = skylineTowerTheme[mode];
  const ui = skylineUI[mode];
  const hues = iconHues[mode];
  const dims = format === 'story' ? STORY : SQUARE;
  const isSkyline = subject === 'skyline';
  const isFinished = subject === 'finished';
  // Board 147's panel-overlap rule, measured rather than guessed (owner
  // report 2026-12-29: a fixed estimated panel height under-counted a
  // 4-line chip and the faded towers overlapped it) — the chip's real
  // rendered height drives how far below it the tower wrap starts. `null`
  // until the first layout pass; PANEL_H_FALLBACK below covers that one
  // frame so the wrap isn't positioned at 0 before a measurement exists.
  const [panelHeight, setPanelHeight] = useState(null);
  const handlePanelLayout = useCallback((e) => {
    const h = e.nativeEvent.layout.height;
    setPanelHeight((prev) => (prev === h ? prev : h));
  }, []);

  // Board 149: the whole-skyline card's stats are an in-flow header band,
  // not an overlay — dropping the measured-PANEL_H overlay above for this
  // one. The tower area below the band is itself measured (onLayout) so
  // tower-name labels (board 149) can be positioned at each tower's real
  // on-screen x, replicating the Svg's own "meet" scale-and-center math
  // rather than drawing labels inside the Svg's own coordinate space, which
  // would make their size scale with the skyline instead of staying ~9px.
  const [towerAreaSize, setTowerAreaSize] = useState(null);
  const handleTowerAreaLayout = useCallback((e) => {
    const { width, height } = e.nativeEvent.layout;
    setTowerAreaSize((prev) => (prev && prev.width === width && prev.height === height ? prev : { width, height }));
  }, []);

  // The 14%-80% safe-zone clarification was given for the whole-skyline
  // card specifically — the single-tower Story layout (chipStory/
  // towerWrapStory) already has its own, separately-tuned top/bottom
  // numbers from board 80/81, so this only applies to the skyline branch
  // to avoid moving the footer into those existing towerWrapStory bounds.
  const styles = useMemo(
    () => makeStyles(ui, dims, panelHeight, format === 'story' && subject === 'skyline'),
    [ui, dims, panelHeight, format, subject],
  );

  const today = useMemo(() => new Date(), []);
  // skyOverride is checked after the hook call, not short-circuited before
  // it — useMemo (a Hook) must run unconditionally on every render.
  const autoSkyKind = useMemo(() => skyKind({ now: today, sunrise, sunset, weatherCode }), [today, sunrise, sunset, weatherCode]);
  const currentSkyKind = skyOverride || autoSkyKind;
  const skyStops = skyGradients[mode][currentSkyKind];

  const empty = { shapes: [], crop: null };

  const { shapes, towerGroups, crop, run, floors, stood, bestRun, labelTargets, step } = useMemo(() => {
    if (isFinished) {
      if (!row) return { ...empty, run: 0, floors: 0, stood: 0, bestRun: 0 };
      // categoryColors here is this module's own full {dark,light} map (line 16), unlike
      // FinishedTowerSheet's same-named prop which is already mode-indexed — index it here.
      const illustration = finishedTowerIllustration(row.floorCount, resolveHabitColor(row, mode, categoryColors[mode]), towerTheme);
      const topPad = 20;
      const groundPad = 16;
      const sidePad = format === 'story' ? 90 : 140;
      const centerX = illustration.width / 2;
      // Same "stood N days" calc FinishedTowerSheet.js itself uses.
      const stoodDays = row.startedAt && row.toppedOutAt
        ? Math.max(1, Math.round((new Date(row.toppedOutAt) - new Date(row.startedAt)) / 86400000) + 1)
        : row.floorCount || 0;
      return {
        shapes: illustration.shapes, // finishedTowerIllustration is already the "closed" look — nothing to strip
        crop: {
          x: centerX - illustration.width / 2 - sidePad,
          y: -topPad,
          width: illustration.width + sidePad * 2,
          height: illustration.height + topPad + groundPad,
        },
        run: 0,
        floors: row.floorCount || 0,
        stood: stoodDays,
        bestRun: row.bestRunInSegment || 0,
      };
    }
    if (isSkyline) {
      const { sceneHabits, towersStanding, bestRun, floorsBuilt } = buildShareSkylineHabits(
        habits,
        categoryColors[mode],
        mode,
        showFinishedTowers,
      );
      if (!sceneHabits.length) return { ...empty, run: 0, floors: 0 };
      const scene = buildScene(sceneHabits, { today, theme: towerTheme });
      const targets = scene.hitTargets;
      const n = targets.length;
      const topPad = 20;
      // Board 150: names wrap to up to 2 lines now instead of one truncated
      // line, so the ground strip below each tower needs roughly double the
      // clearance it did under board 149 — approximated here as scene-space
      // padding (same units as topPad/sidePad above) rather than measured
      // pixels, since the label's own height is only known after this same
      // crop fixes the scale that converts between the two. Unverified
      // against the board's exact pixel figures.
      const groundPad = 32;
      // Board 151: replaces the old fixed sidePad (30 Square/60 Story) —
      // towers now spread to use the card's own width instead of leaving
      // it blank on both sides, so the margin is a small constant rather
      // than a format-dependent pad.
      const margin = 18;
      const towerFullW = TOWER_W + DX; // 46 — matches each hitTarget's own width

      // Board 151's "cardW" is a scene-unit budget, not a pixel one: the
      // tower area's real pixel box (derived analytically from the same
      // band/footer/Story-safe-zone constants makeStyles uses below, so it
      // doesn't need onLayout to exist yet) converted back through the
      // scale height alone would impose, i.e. "how wide could the crop be
      // and still exactly fill this pixel width once scaled to fill the
      // pixel height." Height is purely data-driven (tallest real tower)
      // and never depends on spacing, so it's computed off the tab's own
      // untouched positions before any repositioning below.
      const isStoryFmt = format === 'story';
      const bandHeightPx = dims.height * BAND_HEIGHT_FRACTION;
      const layoutTop = isStoryFmt ? dims.height * STORY_SAFE_TOP : 0;
      const layoutBottom = isStoryFmt ? dims.height * (1 - STORY_SAFE_BOTTOM) + FOOTER_H : FOOTER_H;
      const towerAreaWidthPx = dims.width;
      const towerAreaHeightPx = dims.height - layoutTop - layoutBottom - bandHeightPx;
      const minY0 = Math.min(...targets.map((t) => t.y));
      const maxY0 = Math.max(...targets.map((t) => t.y + t.height));
      const cropHeight0 = maxY0 - minY0 + topPad + groundPad;
      const scaleFromHeight = towerAreaHeightPx / cropHeight0;
      const cardWScene = towerAreaWidthPx / scaleFromHeight;

      // Step = (cardW - 2 margins - one tower's width) / (gaps between n
      // towers), capped so 3-4 towers don't scatter, floored at the tab's
      // own native spacing so towers never compress tighter than the tab
      // itself draws them — past that floor, the existing min(widthScale,
      // heightScale) below naturally shrinks the whole card uniformly to
      // fit, which is what "scale the whole row uniformly" amounts to here.
      const idealStep = n > 1 ? (cardWScene - margin * 2 - towerFullW) / (n - 1) : 0;
      const step = n > 1 ? Math.min(84, Math.max(STEP, idealStep)) : 0;

      // Re-position each tower from the tab's own fixed STEP spacing to
      // this card's step — a per-tower translate only; the tower's own art
      // (width/height/floors/crane) is never touched, still exactly what
      // buildScene drew for the real habit.
      const dxByTower = new Map();
      targets.forEach((t, i) => {
        const oldX = X0 + i * STEP;
        const newX = margin + i * step;
        dxByTower.set(t.towerId, newX - oldX);
      });
      const shapesByTower = new Map();
      scene.shapes.forEach((s) => {
        if (!shapesByTower.has(s.towerId)) shapesByTower.set(s.towerId, []);
        shapesByTower.get(s.towerId).push(s);
      });
      const towerGroups = [];
      shapesByTower.forEach((shapeList, towerId) => {
        towerGroups.push({ towerId, dx: dxByTower.get(towerId) || 0, shapes: shapeList });
      });

      let minX = Infinity;
      let maxX = -Infinity;
      let minY = Infinity;
      let maxY = -Infinity;
      targets.forEach((t) => {
        const dx = dxByTower.get(t.towerId) || 0;
        minX = Math.min(minX, t.x + dx);
        maxX = Math.max(maxX, t.x + t.width + dx);
        minY = Math.min(minY, t.y);
        maxY = Math.max(maxY, t.y + t.height);
      });
      // Closed (faded finished) segments never get a hitTarget (a hold must
      // only ever land on the live segment) — board 147 needs the crop to
      // include them anyway, or a finished tower taller/further back than
      // its active successor gets clipped at the top/side. Each one moves
      // with its own tower's dx, read per-tower since they're no longer at
      // a single shared offset.
      towerGroups.forEach((g) => {
        const closedBox = shapesBoundingBox(g.shapes, (id) => id.includes('-closed'));
        if (closedBox) {
          minX = Math.min(minX, closedBox.minX + g.dx);
          maxX = Math.max(maxX, closedBox.maxX + g.dx);
          minY = Math.min(minY, closedBox.minY);
          maxY = Math.max(maxY, closedBox.maxY);
        }
      });
      // Board 150: one name label per active tower, in the same order as
      // `targets`/`habits` (buildScene pushes one hitTarget per habit, in
      // input order) — never per closed segment, which has none. The full
      // name is kept (no manual truncation) — the label Text's own
      // numberOfLines={2} wraps at word breaks and only ellipsizes if a
      // word still overflows the 2nd line.
      const labelTargets = targets.map((t, i) => ({
        x: t.x + t.width / 2 + (dxByTower.get(t.towerId) || 0),
        name: habits?.[i]?.name || '',
      }));
      return {
        towerGroups,
        crop: {
          x: minX - margin,
          y: minY - topPad,
          width: maxX - minX + margin * 2,
          height: maxY - minY + topPad + groundPad,
        },
        run: bestRun,
        floors: floorsBuilt,
        towersStanding,
        labelTargets,
        step,
      };
    }
    if (!habit) return { ...empty, run: 0, floors: 0 };
    const sceneHabit = toSceneHabit(habit, categoryColors[mode], mode, showFinishedTowers);
    const scene = buildScene([sceneHabit], { today, theme: towerTheme });
    const target = scene.hitTargets[0];
    if (!target) return { ...empty, shapes: scene.shapes, run: 0, floors: 0 };
    const shapes = scene.shapes;
    const topPad = 20;
    const groundPad = 16;
    const sidePad = format === 'story' ? 90 : 140;
    const closedBox = shapesBoundingBox(shapes, (id) => id.includes('-closed'));
    const minX = Math.min(target.x, closedBox ? closedBox.minX : Infinity);
    const maxX = Math.max(target.x + target.width, closedBox ? closedBox.maxX : -Infinity);
    const minY = Math.min(target.y, closedBox ? closedBox.minY : Infinity);
    const maxY = Math.max(target.y + target.height, closedBox ? closedBox.maxY : -Infinity);
    return {
      shapes,
      crop: {
        x: minX - sidePad,
        y: minY - topPad,
        width: maxX - minX + sidePad * 2,
        height: maxY - minY + topPad + groundPad,
      },
      run: habit?.streak ?? habit?.currentRun ?? 0,
      floors: (habit?.checkIns || []).length,
    };
  }, [isFinished, isSkyline, habit, habits, row, mode, today, towerTheme, format, showFinishedTowers]);

  const towersStanding = isSkyline ? (habits || []).length : 0;

  // Board 149/150: show names for up to 8 towers (ShareSheet.js disables
  // the toggle itself past that, with its own hint — this is a second,
  // cheaper backstop in case a caller ever passes the prop directly).
  const nameLabels = useMemo(() => {
    if (!isSkyline || !showTowerNames || !crop || !labelTargets || !towerAreaSize || towersStanding > 8) return null;
    const scale = Math.min(towerAreaSize.width / crop.width, towerAreaSize.height / crop.height);
    const offsetX = (towerAreaSize.width - crop.width * scale) / 2;
    const offsetY = (towerAreaSize.height - crop.height * scale) / 2;
    // Board 151: "Name slot = step - 4" — step is the scene-unit spacing
    // chosen above (board 151), converted to on-screen px by the same
    // scale the towers themselves are drawn at, so the slot always matches
    // the real gap between towers rather than a card-width/count estimate.
    const slotWidth = Math.max(0, (step || 0) * scale - 4);
    return labelTargets.map((t) => ({
      name: t.name,
      left: offsetX + (t.x - crop.x) * scale - slotWidth / 2,
      top: offsetY + (BASE_Y - crop.y) * scale,
      width: slotWidth,
    }));
  }, [isSkyline, showTowerNames, crop, labelTargets, towerAreaSize, towersStanding, step]);

  return (
    <View style={[styles.card, format === 'story' ? styles.cardStory : styles.cardSquare]}>
      <View style={StyleSheet.absoluteFill}>
        <Svg width={dims.width} height={dims.height} viewBox={`0 0 ${dims.width} ${dims.height}`}>
          <SkyBackdrop stops={skyStops} kind={currentSkyKind} width={dims.width} height={dims.height} mode={mode} />
        </Svg>
      </View>

      {isSkyline ? (
        // Board 149 (chosen over an overlay panel): the stats are a full-
        // width header band IN THE LAYOUT, not floating over the art — the
        // tower area is just whatever space is left below it, so no amount
        // of band content or skyline height can ever overlap a tower. Same
        // structure for Square and Story (and, per the board, eventually
        // Clip) — no per-format split needed here, unlike the old overlay
        // approach this replaces.
        <View style={styles.skylineLayout}>
          <View style={styles.skylineBand}>
            <Text style={styles.eyebrow}>SKYLINE</Text>
            <View style={styles.skylineBandRow}>
              <Text style={styles.habitName} numberOfLines={1}>
                {towersStanding} tower{towersStanding === 1 ? '' : 's'} standing
              </Text>
              <Text style={styles.skylineBandRun} numberOfLines={1}>
                {run} day best run
              </Text>
            </View>
            <Text style={styles.floorsLine}>{floors} floor{floors === 1 ? '' : 's'} built</Text>
          </View>
          <View style={styles.skylineTowerArea} onLayout={handleTowerAreaLayout}>
            {crop ? (
              <Svg width="100%" height="100%" viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`}>
                <G>
                  {/* Board 151: each tower is its own translated group —
                      the tower's own art is never redrawn, only repositioned
                      to this card's own (possibly wider) spacing. */}
                  {(towerGroups || []).map((g) => (
                    <G key={g.towerId} transform={`translate(${g.dx}, 0)`}>
                      <SkylineTower shapes={g.shapes} />
                    </G>
                  ))}
                </G>
              </Svg>
            ) : null}
            {nameLabels
              ? nameLabels.map((l) => (
                  // Board 150: wraps to at most 2 lines at word breaks, and
                  // only ellipsizes if a word still overflows line 2 — RN's
                  // own numberOfLines + default tail ellipsizing does this
                  // without any manual truncation of the name.
                  <Text
                    key={l.name + l.left}
                    style={[styles.towerNameLabel, { left: l.left, top: l.top, width: l.width }]}
                    numberOfLines={2}
                  >
                    {l.name}
                  </Text>
                ))
              : null}
          </View>
        </View>
      ) : (
        <>
          {crop ? (
            <View style={format === 'story' ? styles.towerWrapStory : styles.towerWrapSquare}>
              <Svg
                width="100%"
                height="100%"
                viewBox={`${crop.x} ${crop.y} ${crop.width} ${crop.height}`}
                // Design review (board 80, re-confirmed 2026-12-29): the
                // single-tower Square card keeps its side panel on the
                // right, so this is anchored left instead of centered — a
                // closed (faded finished) segment only ever extends the
                // crop further LEFT of the active tower
                // (skylineScene.js's CLOSED_SEGMENT_STEP_BACK), so
                // left-anchoring keeps the whole column, closed segment
                // included, away from chipSquare rather than letting
                // default center-anchoring drift it rightward under the
                // panel as the crop widens. Story still centers (its panel
                // is a full-width top band, not a side column).
                preserveAspectRatio={format !== 'story' ? 'xMinYMid meet' : 'xMidYMid meet'}
              >
                <G>
                  <SkylineTower shapes={shapes} />
                </G>
              </Svg>
            </View>
          ) : null}

          <View
            onLayout={format === 'story' ? handlePanelLayout : undefined}
            style={format === 'story' ? styles.chipStory : styles.chipSquare}
          >
            <Text style={styles.eyebrow}>TOWER</Text>
            <Text style={styles.habitName} numberOfLines={2}>
              {isFinished ? row?.habitName || '' : habit?.name || ''}
            </Text>
            {isFinished ? (
              <>
                <View style={styles.runRow}>
                  <Text style={styles.runNumber}>{stood}</Text>
                  <Text style={styles.runWord}>{` day${stood === 1 ? '' : 's'} stood`}</Text>
                </View>
                <Text style={styles.floorsLine}>{`Best run: ${bestRun} day${bestRun === 1 ? '' : 's'}`}</Text>
              </>
            ) : (
              <View style={styles.runRow}>
                <Text style={styles.runNumber}>{run}</Text>
                <Text style={styles.runWord}> day run</Text>
              </View>
            )}
            {format === 'square' ? <Text style={styles.floorsLine}>{floors} floor{floors === 1 ? '' : 's'} built</Text> : null}
          </View>
        </>
      )}

      <View style={styles.footer}>
        <View style={styles.footerLeft}>
          {showUsername ? (
            <>
              <AvatarImage uri={avatarUri} name={username} size={22} fontSize={11} />
              <Text style={styles.footerText}>@{username}</Text>
            </>
          ) : null}
        </View>
        <View style={styles.footerRight}>
          <GradientIcon name="office-building" size={14} hue={hues.amber} />
          <Text style={styles.wordmark} numberOfLines={1}>
            Get Habituate<Text style={styles.wordmarkDomain}> · {SHARE_INSTALL_URL_LABEL}</Text>
          </Text>
        </View>
      </View>
    </View>
  );
}

// Board 147's clearance figure (12 at the board's 1080 export width) scaled
// into this component's own `dims.width`-based preview coordinates. The
// panel HEIGHT is no longer a guessed constant (owner report 2026-12-29: a
// fixed 90 under-counted a real 4-line chip, and the faded towers
// overlapped it) — it's measured live via the chip's own onLayout and
// passed in as `panelHeight`. PANEL_H_FALLBACK only covers the one frame
// before that measurement exists, so the wrap box doesn't start at the very
// top of the card before layout settles. Board 149 moved the whole-skyline
// card off this overlay approach entirely (see skylineBand/skylineTowerArea
// below) — this panel math now only applies to the single-tower Story
// layout, which keeps the overlay per board 80.
const EXPORT_WIDTH = 1080;
const PANEL_CLEAR_EXPORT = 12;
const PANEL_H_FALLBACK = 90;
// Board 149: the header band is 78 of a 350-tall reference card, i.e. a
// fixed fraction of the card's own height — same fraction for Square and
// Story (and, per the board, eventually Clip) rather than two more numbers
// to keep in sync.
const BAND_HEIGHT_FRACTION = 78 / 350;
const FOOTER_H = 44;
// Design-review clarification on board 149 (2026-12-29): Stories/Reels
// cover the top ~14% and bottom ~20% of the frame with their own UI, so a
// Story card's band/tower-names/footer must stay inside that 14%-80%
// window — Square has no such viewer chrome and keeps the plain layout.
const STORY_SAFE_TOP = 0.14;
const STORY_SAFE_BOTTOM = 0.8;

function makeStyles(ui, dims, panelHeight, isStory) {
  const scale = dims.width / EXPORT_WIDTH;
  const PANEL_H = panelHeight != null ? panelHeight : PANEL_H_FALLBACK * scale;
  const PANEL_CLEAR = PANEL_CLEAR_EXPORT * scale;
  const storyBottomMargin = dims.height * (1 - STORY_SAFE_BOTTOM);
  return StyleSheet.create({
    card: {
      width: dims.width,
      height: dims.height,
      borderRadius: radii.lg,
      overflow: 'hidden',
      backgroundColor: ui.background,
    },
    cardSquare: {},
    cardStory: {},
    towerWrapSquare: {
      position: 'absolute',
      left: 0,
      bottom: 44,
      width: dims.width * 0.66,
      height: dims.height * 0.78,
    },
    // Board 147's layout rule: the stats panel (200x90 at the board's 1080
    // export width, so PANEL_W/H/CLEAR below are those figures scaled into
    // this component's own `dims.width`-based coordinate system) never
    // overlaps a tower — the wrap box starts PANEL_CLEAR below the panel's
    // own bottom edge instead of a fixed fraction of the card, so a taller
    // skyline (faded finished towers included) shrinks to fit via the Svg's
    // own aspect-preserving scaling rather than growing into the panel.
    towerWrapStory: {
      position: 'absolute',
      left: 0,
      right: 0,
      bottom: 60,
      width: '100%',
      top: dims.height * 0.14 + PANEL_H + PANEL_CLEAR,
    },
    // Board 149: the whole-skyline card's layout, in-flow rather than an
    // overlay — band fixed height, tower area takes whatever's left above
    // the footer. No measuring needed, and no amount of band content can
    // overlap the towers since they're never in the same stacking position.
    skylineLayout: {
      position: 'absolute',
      // Story: sky shows through the top 14% (viewer chrome), and the
      // tower area clears both the story-safe bottom margin and the
      // footer bar sitting just above it. Square: unaffected, top 0 /
      // clears only the footer.
      top: isStory ? dims.height * STORY_SAFE_TOP : 0,
      left: 0,
      right: 0,
      bottom: isStory ? storyBottomMargin + FOOTER_H : FOOTER_H,
    },
    skylineBand: {
      height: dims.height * BAND_HEIGHT_FRACTION,
      backgroundColor: 'rgba(10,12,20,0.82)',
      justifyContent: 'center',
      paddingHorizontal: spacing.md,
    },
    skylineBandRow: {
      flexDirection: 'row',
      alignItems: 'baseline',
      gap: spacing.xs,
      marginTop: 2,
    },
    skylineBandRun: {
      fontFamily: fonts.semiBold,
      fontSize: 13,
      color: ui.text,
    },
    skylineTowerArea: {
      flex: 1,
      position: 'relative',
    },
    // Board 150: ~9px at preview scale, fixed regardless of how much the
    // towers themselves shrink to fit. Width is set per-label (card width
    // ÷ tower count, minus 4 — the "slot") and `left` already accounts for
    // centering that slot under the tower, so no negative margin here.
    towerNameLabel: {
      position: 'absolute',
      textAlign: 'center',
      fontFamily: fonts.semiBold,
      fontSize: 9,
      lineHeight: 11,
      color: ui.text,
    },
    chipSquare: {
      position: 'absolute',
      right: 20,
      top: dims.height * 0.19,
      left: dims.width * 0.46,
      backgroundColor: 'rgba(10,12,20,0.82)',
      borderRadius: radii.lg,
      padding: spacing.md,
    },
    chipStory: {
      position: 'absolute',
      top: dims.height * 0.14,
      left: 20,
      right: 20,
      backgroundColor: 'rgba(10,12,20,0.82)',
      borderRadius: radii.lg,
      padding: spacing.md,
      alignItems: 'center',
    },
    eyebrow: {
      fontFamily: fonts.extraBold,
      fontSize: 10,
      letterSpacing: 1,
      color: ui.muted,
    },
    habitName: {
      fontFamily: fonts.extraBold,
      fontSize: 18,
      color: ui.text,
      marginTop: 2,
    },
    runRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: spacing.sm },
    runNumber: { fontFamily: fonts.extraBold, fontSize: 24, color: ui.text },
    runWord: { fontFamily: fonts.semiBold, fontSize: 13, color: ui.text },
    floorsLine: { fontFamily: fonts.regular, fontSize: 11, color: ui.muted, marginTop: 2 },
    footer: {
      position: 'absolute',
      left: 0,
      right: 0,
      // Story: lifted so its bottom edge lands on the 80% safe line
      // instead of the viewer-chrome-covered true bottom (board 149
      // clarification); Square keeps the plain flush-bottom bar.
      bottom: isStory ? storyBottomMargin : 0,
      height: FOOTER_H,
      backgroundColor: ui.background,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.md,
    },
    footerLeft: { flexDirection: 'row', alignItems: 'center', gap: 6 },
    footerRight: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    footerText: { fontFamily: fonts.semiBold, fontSize: 12, color: ui.text },
    wordmark: { fontFamily: fonts.extraBold, fontSize: 13, color: ui.text },
    // Board 112's own literal value — lighter than ui.muted on purpose, so
    // the domain reads clearly without competing with "Get Habituate".
    wordmarkDomain: { fontFamily: fonts.semiBold, fontSize: 13, color: '#C9CED4' },
  });
}
