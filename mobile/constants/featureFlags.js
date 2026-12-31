/**
 * Lean v1 launch flags (SKYLINE.md Phase 8a, section 14 #21). Community,
 * Challenges and the AI coach are fully built but held back for the v1
 * build rather than deleted — flip these back to true to re-enable them
 * for v2.
 *
 * COMMUNITY_ENABLED: the Community tab itself always stays in the tab bar
 * (revised 2026-11-23, owner decision) — false just swaps its screen for
 * CommunityComingSoonScreen (App.js) instead of removing the tab.
 * COACH_ENABLED: unlike Community, false removes the coach entry points
 * outright (TodayScreen.js) rather than showing a stand-in.
 * NOTIFICATIONS_ENABLED: flipped back on 2026-12-31 (owner decision) — the
 * push-reminder-permission confusion this flag was hiding made the
 * Notifications row (status + "Open notification settings") worth shipping
 * for v1 after all. Screen itself (NotificationSettingsScreen.js) was never
 * touched; only the Profile row's visibility changes here.
 */
export const COMMUNITY_ENABLED = false;
export const COACH_ENABLED = false;
export const NOTIFICATIONS_ENABLED = true;
