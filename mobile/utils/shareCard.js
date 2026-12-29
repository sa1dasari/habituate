import { toSceneHabit } from './skylineAdapter';

/**
 * Board 83/84/150's "whole skyline" card: every currently active
 * daily-cadence habit (period lots aren't drawn as towers, so they're
 * excluded — matches SkylineScreen.js's own towerHabits filter), each
 * converted via the same toSceneHabit the Skyline tab itself uses — board
 * 150 dropped the earlier synthesized gap-free run (board 80/81) in favor
 * of the real floor history (open floors, Shield Days, flag/crane and all)
 * so the share card is byte-for-byte the tab's own scene, just cropped and
 * scaled. Aggregate stats mirror the board's own copy: "N towers standing",
 * the best current run across them, and total floors built (lit/dark
 * floors only — open and Shield Day floors aren't "built").
 */
export function buildShareSkylineHabits(habits, categoryColors, mode, showFinishedTowers = true) {
  const list = habits || [];
  const sceneHabits = list.map((h) => toSceneHabit(h, categoryColors, mode, showFinishedTowers));
  const towersStanding = list.length;
  const bestRun = sceneHabits.reduce((max, h) => Math.max(max, h.currentRun), 0);
  const floorsBuilt = list.reduce((sum, h) => sum + (h.checkIns || []).length, 0);
  return { sceneHabits, towersStanding, bestRun, floorsBuilt };
}
