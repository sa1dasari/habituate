import Constants from 'expo-constants';
import { NativeModules, Platform } from 'react-native';
import { auth } from '../firebase';

const API_PORT = 8080;
const REQUEST_TIMEOUT_MS = 10000;

const LOOPBACK = ['localhost', '127.0.0.1', '::1', '0.0.0.0'];

function cleanHost(value) {
  if (typeof value !== 'string' || value.length === 0) return null;

  // Accepts "192.168.1.5:8081", "http://192.168.1.5:8081/index.bundle", "exp://192.168.1.5:8081".
  const withoutScheme = value.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  const host = withoutScheme.split('/')[0].split('?')[0].split('#')[0].split(':')[0];

  if (!host || LOOPBACK.includes(host)) return null;
  return host;
}

/**
 * The dev machine's LAN address, discovered from whatever channel Expo exposes
 * it on. A physical device resolves `localhost` to itself, so without this every
 * request dies with a connection timeout. The sources are tried in order because
 * which ones are populated varies between Expo Go, dev builds, and emulators.
 */
function resolveDevHost() {
  const candidates = [
    Constants.expoConfig && Constants.expoConfig.hostUri,
    Constants.expoGoConfig && Constants.expoGoConfig.debuggerHost,
    Constants.manifest2 &&
      Constants.manifest2.extra &&
      Constants.manifest2.extra.expoGo &&
      Constants.manifest2.extra.expoGo.debuggerHost,
    Constants.experienceUrl,
    Constants.linkingUri,
    NativeModules && NativeModules.SourceCode && NativeModules.SourceCode.scriptURL,
  ];

  for (const candidate of candidates) {
    const host = cleanHost(candidate);
    if (host) return host;
  }

  return null;
}

function resolveBaseUrl() {
  // Set EXPO_PUBLIC_API_URL when the API is not on the Metro host (tunnels, staging).
  const override =
    process.env.EXPO_PUBLIC_API_URL ||
    (Constants.expoConfig && Constants.expoConfig.extra && Constants.expoConfig.extra.apiUrl);
  if (override) return String(override).replace(/\/+$/, '');

  if (Platform.OS === 'web') return `http://localhost:${API_PORT}`;

  const host = resolveDevHost();
  if (host) return `http://${host}:${API_PORT}`;

  // Emulators only: the Android emulator maps the host machine to 10.0.2.2.
  return Platform.OS === 'android'
    ? `http://10.0.2.2:${API_PORT}`
    : `http://localhost:${API_PORT}`;
}

export const API_BASE_URL = resolveBaseUrl();

if (__DEV__) {
  console.log(`[habituate] API base URL: ${API_BASE_URL}`);
}

/** Returns the current user's Firebase ID token, or null in demo mode. */
async function getIdToken() {
  try {
    const user = auth.currentUser;
    if (!user) return null;
    return await user.getIdToken();
  } catch {
    return null;
  }
}

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;

  const idToken = await getIdToken();
  const authHeader = idToken ? { Authorization: `Bearer ${idToken}` } : {};

  // Lets the API bucket streaks by the device's own calendar day instead of
  // UTC, so a streak shown here always matches CalendarModal's local-time math.
  let timezone;
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    timezone = null;
  }
  const timezoneHeader = timezone ? { 'X-Timezone': timezone } : {};

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response;
  try {
    response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        ...authHeader,
        ...timezoneHeader,
        ...(options.headers || {}),
      },
    });
  } catch (err) {
    const timedOut = controller.signal.aborted || (err && err.name === 'AbortError');
    // Real users just see "offline" — the dev-only diagnostic (host, timeout,
    // firewall) is still useful while building, so it goes to the console
    // instead of a toast nobody but a developer can act on.
    if (__DEV__) {
      console.warn(
        `[habituate] ${options.method || 'GET'} ${path} could not reach the API at ${API_BASE_URL}` +
          `${timedOut ? ' (timed out)' : ''}. Check that the Spring Boot API is running, that this device ` +
          'is on the same network, and that the host firewall allows inbound TCP 8080. If the address above ' +
          'is wrong, set EXPO_PUBLIC_API_URL (or expo.extra.apiUrl in app.json).'
      );
    }
    throw new Error(timedOut ? 'That took too long. Check your connection and try again.' : "Couldn't reach Habituate. Check your connection and try again.");
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    // The backend's GlobalExceptionHandler sends a specific, user-facing
    // reason as JSON ({"error": "..."}) for every handled exception (e.g.
    // "User is already invited or a member of this group") — parse it out
    // so callers can show that real message instead of a generic fallback.
    // Falls back to the raw response text/status for anything unhandled.
    let message = detail;
    try {
      const parsed = JSON.parse(detail);
      if (parsed && typeof parsed === 'object') {
        message = parsed.error || parsed.message || detail;
      }
    } catch {
      // Not JSON — keep the raw text (or it's empty, handled below).
    }
    const error = new Error(message || `${options.method || 'GET'} ${path} failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  if (response.status === 204) return null;

  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export const api = {
  health: () => request('/api/health'),

  listHabits: () => request('/api/habits'),

  getShields: () => request('/api/habits/shields'),

  activateShield: (habitId) => request(`/api/habits/${habitId}/shield`, { method: 'POST' }),

  deactivateShield: (habitId) => request(`/api/habits/${habitId}/shield`, { method: 'DELETE' }),

  repairStreak: (habitId) => request(`/api/habits/${habitId}/repair-streak`, { method: 'POST' }),

  listArchivedHabits: () => request('/api/habits?archived=true'),

  createHabit: (habit) =>
    request('/api/habits', { method: 'POST', body: JSON.stringify(habit) }),

  // Archiving/restoring (reversible — history is kept) goes through this same
  // PUT, with the caller sending the habit's full current field set alongside
  // `archived`: the backend applies optional fields unconditionally, so a
  // partial body would silently wipe weeklyTarget/monthlyTarget/motivation.
  updateHabit: (habitId, changes) =>
    request(`/api/habits/${habitId}`, { method: 'PUT', body: JSON.stringify(changes) }),

  // Permanent: removes the habit and every check-in logged against it.
  deleteHabit: (habitId) => request(`/api/habits/${habitId}`, { method: 'DELETE' }),

  listCheckIns: (habitId) => request(`/api/habits/${habitId}/check-ins`),

  createCheckIn: (habitId, body = { value: 1, source: 'manual' }) =>
    request(`/api/habits/${habitId}/check-ins`, { method: 'POST', body: JSON.stringify(body) }),

  deleteCheckIn: (checkInId) => request(`/api/check-ins/${checkInId}`, { method: 'DELETE' }),

  // Every date (yyyy-MM-dd) a habit was shielded — backs the inside view's
  // glass/shield floors (SKYLINE.md section 6/14 #1).
  getShieldedDates: (habitId) => request(`/api/habits/${habitId}/shielded-dates`),

  // Closes the habit's current tower segment and starts a new one — daily-cadence only.
  topOutHabit: (habitId) => request(`/api/habits/${habitId}/top-out`, { method: 'POST' }),

  // Every closed tower segment of the caller's own non-archived habits, flat
  // and uncapped (board 58's combined Finished + Retired towers list).
  listFinishedTowers: () => request('/api/habits/finished-towers'),

  listFriends: () => request('/api/friendships'),

  listPendingFriendRequests: () => request('/api/friendships/pending'),

  sendFriendRequest: (email) =>
    request('/api/friendships', { method: 'POST', body: JSON.stringify({ email }) }),

  sendFriendRequestByUsername: (username) =>
    request('/api/friendships/by-username', { method: 'POST', body: JSON.stringify({ username }) }),

  acceptFriendRequest: (friendshipId) =>
    request(`/api/friendships/${friendshipId}/accept`, { method: 'POST' }),

  declineFriendRequest: (friendshipId) =>
    request(`/api/friendships/${friendshipId}/decline`, { method: 'POST' }),

  listGroups: () => request('/api/groups'),

  listPendingGroupInvites: () => request('/api/groups/pending'),

  createGroup: (group) => request('/api/groups', { method: 'POST', body: JSON.stringify(group) }),

  updateGroup: (groupId, group) =>
    request(`/api/groups/${groupId}`, { method: 'PATCH', body: JSON.stringify(group) }),

  deleteGroup: (groupId) => request(`/api/groups/${groupId}`, { method: 'DELETE' }),

  inviteToGroup: (groupId, friendUserId) =>
    request(`/api/groups/${groupId}/invite`, { method: 'POST', body: JSON.stringify({ friendUserId }) }),

  acceptGroupInvite: (groupId, habitId) =>
    request(`/api/groups/${groupId}/accept`, { method: 'POST', body: JSON.stringify({ habitId }) }),

  nudgeGroupMember: (groupId, targetUserId) =>
    request(`/api/groups/${groupId}/nudge`, { method: 'POST', body: JSON.stringify({ targetUserId }) }),

  listMyChallenges: () => request('/api/challenges'),

  browseChallenges: () => request('/api/challenges/browse'),

  createChallenge: (challenge) =>
    request('/api/challenges', { method: 'POST', body: JSON.stringify(challenge) }),

  updateChallenge: (challengeId, challenge) =>
    request(`/api/challenges/${challengeId}`, { method: 'PATCH', body: JSON.stringify(challenge) }),

  deleteChallenge: (challengeId) => request(`/api/challenges/${challengeId}`, { method: 'DELETE' }),

  joinChallenge: (challengeId) => request(`/api/challenges/${challengeId}/join`, { method: 'POST' }),

  inviteToChallenge: (challengeId, friendUserId) =>
    request(`/api/challenges/${challengeId}/invite`, { method: 'POST', body: JSON.stringify({ friendUserId }) }),

  logChallengeCheckIn: (challengeId, value) =>
    request(`/api/challenges/${challengeId}/check-ins`, { method: 'POST', body: JSON.stringify({ value }) }),

  unlogChallengeCheckIn: (challengeId) =>
    request(`/api/challenges/${challengeId}/check-ins/today`, { method: 'DELETE' }),

  registerPushToken: (token, platform) =>
    request('/api/push-tokens', { method: 'POST', body: JSON.stringify({ token, platform }) }),

  unregisterPushToken: (token) =>
    request('/api/push-tokens', { method: 'DELETE', body: JSON.stringify({ token }) }),

  listGroupActivity: () => request('/api/groups/activity'),

  cheerCheckIn: (checkInId) => request(`/api/groups/activity/${checkInId}/cheer`, { method: 'POST' }),

  dismissActivity: (checkInId) => request(`/api/groups/activity/${checkInId}/dismiss`, { method: 'POST' }),

  getUserProfile: () => request('/api/users/me'),

  updateUserProfile: (changes) =>
    request('/api/users/me', { method: 'PATCH', body: JSON.stringify(changes) }),

  updateProfileVisibility: (profileVisibility) =>
    request('/api/users/me/visibility', { method: 'PATCH', body: JSON.stringify({ profileVisibility }) }),

  // Board 116: the one-time 16+ check every account (new or pre-existing) must pass before
  // reaching the rest of the app. { eligible: false } is a real result, not an error — the
  // caller blocks the account outright rather than retrying.
  submitAgeGate: (dateOfBirth) =>
    request('/api/users/me/age-gate', { method: 'POST', body: JSON.stringify({ dateOfBirth }) }),

  // Friendship-gated server-side — throws a 403 for a non-friend. Powers the tappable
  // friend-profile viewer opened from a friend's name/avatar anywhere it appears.
  getFriendProfile: (userId) => request(`/api/users/${userId}/profile`),

  // Backs Profile's own "Hi {name}, you're doing great" hero card — same aggregate
  // stats shape a friend sees on your PUBLIC profile, just for yourself.
  getMyStats: () => request('/api/users/me/stats'),

  getUsernameAvailable: (value) =>
    request(`/api/users/username/available?value=${encodeURIComponent(value)}`),

  setUsername: (username) =>
    request('/api/users/username', { method: 'PATCH', body: JSON.stringify({ username }) }),

  searchUsers: (q) => request(`/api/users/search?q=${encodeURIComponent(q)}`),

  // Public endpoint (no auth token needed/sent) — lets the login screen accept a
  // username in place of an email before the user has signed in at all.
  resolveUsernameToEmail: (username) =>
    request(`/api/auth/username-email?username=${encodeURIComponent(username)}`),

  listNotifications: () => request('/api/notifications'),

  getUnreadNotificationCount: () => request('/api/notifications/unread-count'),

  markNotificationRead: (id) => request(`/api/notifications/${id}/read`, { method: 'POST' }),

  markNotificationUnread: (id) => request(`/api/notifications/${id}/unread`, { method: 'POST' }),

  markAllNotificationsRead: () => request('/api/notifications/read-all', { method: 'POST' }),

  deleteNotification: (id) => request(`/api/notifications/${id}`, { method: 'DELETE' }),

  uncheerCheckIn: (checkInId) => request(`/api/groups/activity/${checkInId}/cheer`, { method: 'DELETE' }),

  listCoachMessages: () => request('/api/coach/messages'),

  askCoach: (content) =>
    request('/api/coach/messages', { method: 'POST', body: JSON.stringify({ content }) }),

  confirmCoachProposal: (messageId) =>
    request(`/api/coach/messages/${messageId}/proposal/confirm`, { method: 'POST' }),

  rejectCoachProposal: (messageId) =>
    request(`/api/coach/messages/${messageId}/proposal/reject`, { method: 'POST' }),

  clearCoachMessages: () => request('/api/coach/messages', { method: 'DELETE' }),

  // emoji null/undefined clears the user's own reaction on that message (the
  // modal re-sends the same emoji to toggle it off rather than passing null).
  setCoachReaction: (messageId, emoji) =>
    request(`/api/coach/messages/${messageId}/reaction`, {
      method: 'PATCH',
      body: JSON.stringify({ emoji: emoji || null }),
    }),

  submitFeedback: (feedback) =>
    request('/api/feedback', { method: 'POST', body: JSON.stringify(feedback) }),

  deleteAccount: () => request('/api/users/me', { method: 'DELETE' }),
  resetAccount: () => request('/api/users/me/reset', { method: 'POST' }),
};

export default api;
