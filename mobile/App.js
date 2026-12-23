import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Linking, Platform, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as SplashScreen from 'expo-splash-screen';
import * as Sentry from '@sentry/react-native';
import Purchases from 'react-native-purchases';
import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/nunito';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import GradientIcon from './components/GradientIcon';
import ProfileTabIcon from './components/ProfileTabIcon';
import { iconHues, skylineIconWindowColor } from './theme';
import { HabitsProvider, useHabits } from './hooks/useHabits';
import { FriendsProvider } from './hooks/useFriends';
import { GroupsProvider } from './hooks/useGroups';
import { ChallengesProvider } from './hooks/useChallenges';
import { GroupActivityProvider } from './hooks/useGroupActivity';
import { NotificationsProvider } from './hooks/useNotifications';
import { CelebrationProvider } from './hooks/useCelebration';
import { ThemeProvider, useAppTheme } from './hooks/useAppTheme';
import { TapToBuildProvider } from './hooks/useTapToBuild';
import { ShowFinishedTowersProvider } from './hooks/useShowFinishedTowers';
import { FloatingTabBarProvider } from './hooks/useFloatingTabBar';
import { SkyOverrideProvider } from './hooks/useSkyOverride';
import FloatingTabBar from './components/FloatingTabBar';
import { WindowCountProvider } from './hooks/useWindowCount';
import { AuthProvider, useAuth } from './hooks/useAuth';
import { isExpoGo, usePushToken, usePushPermissionPrompt } from './hooks/usePushToken';
import PushPermissionModal from './components/PushPermissionModal';
import { PushPromptContext } from './hooks/PushPromptContext';
import { TourProvider, useAutoStartTour } from './hooks/useOnboardingTour';
import TourHighlight from './components/TourHighlight';
import api from './api/client';
import { scrollToTop } from './utils/scrollToTopRegistry';
import { navigateToTab, navigationRef } from './utils/navigationRef';
import { COMMUNITY_ENABLED } from './constants/featureFlags';
import {
  AgeGateScreen,
  ChooseUsernameScreen,
  CommunityScreen,
  LoginScreen,
  SignupScreen,
} from './screens';
import ProfileStack from './navigation/ProfileStack';
import InsightsStack from './navigation/InsightsStack';
// SkylineScreen is now the live 'Today'-route/"Skyline"-tab screen (SKYLINE.md
// section 14 #20, 2026-11-25) — TodayScreen.js and the __DEV__-only
// SkylineEngine/SkylineReal preview tabs are deleted, not just hidden.
import SkylineScreen from './screens/SkylineScreen';
import CommunityComingSoonScreen from './screens/CommunityComingSoonScreen';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Launch readiness (SKYLINE.md Phase 8), owner picked Sentry 2026-11-24.
// No-ops without a DSN (unset in local dev/this device, like the backend's
// SENTRY_DSN) so nobody needs a Sentry account to run the app. DSNs are
// meant to be public/client-embeddable — unlike the backend's secrets,
// this is intentionally an EXPO_PUBLIC_* var, not something gitignored.
// tracesSampleRate 0: error reporting only for v1, same reasoning as the
// backend half.
if (process.env.EXPO_PUBLIC_SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
    tracesSampleRate: 0,
  });
}

// RevenueCat (SKYLINE.md Phase 8a, IAP item). SDK plumbing only, added ahead
// of the paywall design/entitlement work landing (owner go-ahead
// 2026-11-24) — same no-op-without-a-key convention as Sentry's DSN, so
// nobody needs a RevenueCat project to run the app. Deliberately does not
// call Purchases.logIn with the Firebase uid yet; that, and every actual
// entitlement check, lands with the real paywall UI, not before.
const revenueCatApiKey =
  Platform.OS === 'ios' ? process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY : process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY;
if (revenueCatApiKey) {
  Purchases.configure({ apiKey: revenueCatApiKey });
}

const Tab = createBottomTabNavigator();

// Board 139 (owner-approved 2026-12-19): each tab's own gradient-icon shape
// and concept hue — colour follows the concept the same way everywhere else
// in the app, not a per-tab pick. Insights/Community each get a distinct
// concept hue so every tab reads as a different thing, not an amber/muted
// binary. Profile isn't here — board 141 excludes it from the gradient
// system entirely (its own ProfileTabIcon below). Insights uses 'trend' (a
// rising trend line, board 141), not 'insights' (bars) — bars are already
// Skyline's own glyph, so Insights needed a visually distinct one. Skyline's
// own `hue` is an array (board 143's one multi-colour exception, see
// GradientIcon.js) — its three towers get three different hues instead of
// the single amber every other active tab icon uses.
const TAB_CONCEPTS = {
  Today: { name: 'skyline', hue: ['coral', 'teal', 'purple'] },
  Insights: { name: 'trend', hue: 'teal' },
  Community: { name: 'community', hue: 'purple' },
};

function Tabs() {
  const { colors, effectiveMode } = useAppTheme();
  const hues = iconHues[effectiveMode];
  const windowColor = skylineIconWindowColor[effectiveMode];
  const { user } = useAuth();

  return (
    <Tab.Navigator
      // Boards 97/98/101 (owner-approved 2026-11-26): FloatingTabBar fully
      // replaces the default bar so it can render either docked (today's
      // look) or a floating, translucent, position:absolute bar off the
      // useFloatingTabBar setting. tabBarStyle/tabBarIconStyle/
      // tabBarLabelStyle below are no longer read by anything (the default
      // renderer they targeted is gone) but tabBarIcon/tabBarActiveTintColor/
      // tabBarInactiveTintColor stay — FloatingTabBar reads those straight
      // off each route's resolved options, same as the default bar did.
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ color, size, focused }) => {
          const concept = TAB_CONCEPTS[route.name];
          if (!concept) return <MaterialCommunityIcons name="circle-medium" size={size} color={color} />;
          const hue = Array.isArray(concept.hue) ? concept.hue.map((key) => hues[key]) : hues[concept.hue];
          return (
            <GradientIcon
              name={concept.name}
              size={size}
              active={focused}
              hue={hue}
              mutedColor={color}
              detailColor={windowColor}
            />
          );
        },
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
      })}
    >
      <Tab.Screen
        name="Today"
        component={SkylineScreen}
        // Route name stays 'Today' (code name, same as habit/check-in/
        // streak elsewhere — every navigation.navigate('Today', ...) call
        // site keeps working unchanged). Only the visible label changes,
        // per CLAUDE.md's UI-wording table and the design-review-approved
        // small fixes (2026-11-13). SkylineScreen replaces TodayScreen as
        // this route's component 2026-11-25 (section 14 #20) — no
        // tabPress scroll-to-top listener here: SkylineScreen's root is a
        // fixed stage + draggable sheet, not a ScrollView, so there is
        // nothing for scrollToTop('Today') to do (TodayScreen's own
        // listener was a no-op the instant nothing registered under that
        // key, same safe-no-op as this absence).
        options={{ tabBarLabel: 'Skyline' }}
      />
      <Tab.Screen
        name="Insights"
        component={InsightsStack}
        listeners={{ tabPress: () => scrollToTop('Insights') }}
      />
      <Tab.Screen
        name="Community"
        // v1 (COMMUNITY_ENABLED false): tab stays in the bar, but shows a
        // "coming soon" stand-in rather than the real screen — unlike the
        // coach entry points, which are removed outright. See
        // CommunityComingSoonScreen.js / SKYLINE.md section 14 #21.
        component={COMMUNITY_ENABLED ? CommunityScreen : CommunityComingSoonScreen}
        listeners={{ tabPress: () => scrollToTop('Community') }}
      />
      <Tab.Screen
        name="Profile"
        component={ProfileStack}
        options={{
          // Board 141: never gradient-coloured (board 139 applies only to
          // Skyline/Insights/Community's glyph icons) — the user's own
          // picture, or a dashed-outline placeholder, muted when inactive
          // and amber when active either way, with a 2dp amber ring added
          // around whichever one when the tab is active.
          tabBarIcon: ({ color, focused }) => (
            <ProfileTabIcon photoURL={user?.photoURL} displayName={user?.displayName} active={focused} activeColor={hues.amber} mutedColor={color} />
          ),
        }}
        listeners={{ tabPress: () => scrollToTop('Profile') }}
      />
    </Tab.Navigator>
  );
}

/**
 * Degraded fallback for the home-screen widgets (SKILLS.md Phase 7): when
 * in-widget interactivity isn't available — iOS 16 and below (no App
 * Intents / interactive widget buttons) or Android's own task-handler path
 * hitting an error, see `widgets/widgetTaskHandler.js` — the widget opens
 * `habituate://checkin?habitId=<id>&source=widget` instead, which lands
 * here. The app is already authenticated by the time this runs (it's a
 * normal foreground launch, not a background task), so the check-in just
 * goes through the same `toggleCheckIn` the Today screen itself uses.
 * Renders nothing — this only ever has a side effect.
 */
function WidgetDeepLinkBridge() {
  const { toggleCheckIn, loading } = useHabits();

  useEffect(() => {
    const handleUrl = ({ url }) => {
      if (!url) return;
      // Regex rather than the `URL` global — RN's URL polyfill handles
      // custom schemes inconsistently across SDK versions, and these
      // patterns (`habituate://checkin?habitId=123`,
      // `habituate://insights?habitId=123`) are simple enough not to need
      // a real parser.
      if (/^habituate:\/\/checkin\b/.test(url)) {
        const match = url.match(/habitId=(\d+)/);
        const habitId = match ? Number(match[1]) : null;
        if (!habitId || loading) return;
        toggleCheckIn(habitId).catch(() => {});
        navigateToTab('Today');
        return;
      }
      // A widget row for an already-done habit has nothing left to check
      // in — tapping it instead opens that habit's own Insights detail,
      // same destination Profile's habit list already links to.
      if (/^habituate:\/\/insights\b/.test(url)) {
        const match = url.match(/habitId=(\d+)/);
        const habitId = match ? Number(match[1]) : null;
        if (!habitId) return;
        navigateToTab('Insights', { screen: 'InsightsMain', params: { openHabitId: habitId } });
      }
    };

    Linking.getInitialURL().then((url) => url && handleUrl({ url }));
    const subscription = Linking.addEventListener('url', handleUrl);
    return () => subscription.remove();
  }, [toggleCheckIn, loading]);

  return null;
}

/**
 * Routes a tap on a real OS push notification (habit/challenge reminder) to
 * the right screen, same destination the in-app Notification Center already
 * uses for the same notification types (see NotificationCenterModal's
 * handlePress). No handling existed for this at all before — tapping a push
 * did nothing but open the app to wherever it last was.
 *
 * `expo-notifications` is dynamically imported, never statically — see the
 * comment on usePushToken's isExpoGo for why a static import crashes inside
 * Expo Go. getLastNotificationResponseAsync() catches the response that
 * cold-started the app (a plain listener alone only sees one received while
 * the JS runtime is already alive), same getInitialURL()-then-subscribe
 * shape WidgetDeepLinkBridge above uses for its own deep links.
 */
function PushNotificationTapBridge() {
  useEffect(() => {
    if (isExpoGo()) return undefined;

    let cancelled = false;
    let subscription;

    const route = (data) => {
      if (!data) return;
      if (data.habitId != null) {
        navigateToTab('Today', { highlightHabitId: Number(data.habitId) });
      } else if (data.challengeId != null) {
        // Lands on CommunityComingSoonScreen when !COMMUNITY_ENABLED (no
        // challenge to open, but the tab itself always exists — see above).
        navigateToTab('Community', { openChallengeId: Number(data.challengeId) });
      }
    };

    (async () => {
      try {
        const Notifications = await import('expo-notifications');
        const handleResponse = (response) => route(response?.notification?.request?.content?.data);

        const last = await Notifications.getLastNotificationResponseAsync();
        if (!cancelled && last) handleResponse(last);

        subscription = Notifications.addNotificationResponseReceivedListener(handleResponse);
      } catch (err) {
        if (__DEV__) console.log('[habituate] Push tap listener skipped:', err?.message);
      }
    })();

    return () => {
      cancelled = true;
      subscription?.remove();
    };
  }, []);

  return null;
}

// Fires the first-time-user tour exactly once, right after AppGate renders
// the main tabs for the first time this session with the AsyncStorage flag
// still unset — see useOnboardingTour.js's useAutoStartTour for the exact
// signal. Mounted inside TourProvider, not inside NavigationContainer, since
// it only needs the tour's own start() (tab-switching goes through the
// module-level navigationRef, not a navigation prop).
function TourAutoStart() {
  const attemptAutoStart = useAutoStartTour();
  useEffect(() => {
    attemptAutoStart();
  }, [attemptAutoStart]);
  return null;
}

// Hosts the notification explainer (design-review board 37): shown after the
// user's first floor, not at launch, and tells the location explainer
// (board 38) when it has been answered so the two never stack.
function PushPromptHost({ enabled, children }) {
  const { habits } = useHabits();
  const hasBuiltFloor = habits.some((h) => (h.checkIns || []).length > 0);
  const prompt = usePushPermissionPrompt(enabled && hasBuiltFloor);
  return (
    <PushPromptContext.Provider value={prompt.decided && !prompt.visible}>
      <PushPermissionModal visible={prompt.visible} onAllow={prompt.onAllow} onDismiss={prompt.onDismiss} />
      {children}
    </PushPromptContext.Provider>
  );
}

function AppGate() {
  const { user } = useAuth();
  const { colors, effectiveMode } = useAppTheme();
  const [showSignup, setShowSignup] = useState(false);
  // undefined = not checked yet, null = checked and missing, string = set
  const [username, setUsername] = useState(undefined);
  // undefined = not checked yet, then a real boolean once the profile loads
  const [ageConfirmed, setAgeConfirmed] = useState(undefined);

  usePushToken(!!user);

  // Ties RevenueCat's app_user_id to the Firebase uid so EntitlementService's
  // webhook can look the purchaser up by it (SKYLINE.md Phase 8a) — a no-op
  // if Purchases.configure() never ran (no RevenueCat key this build), same
  // defensive-catch convention as useEntitlement.js. loggedInRef skips the
  // logOut call on initial mount / a fresh install where nobody's ever
  // logged in — RevenueCat is already anonymous then, and calling logOut()
  // on an anonymous user just logs its own noisy "current user is anonymous"
  // console warning for no effect.
  const revenueCatLoggedInRef = useRef(false);
  useEffect(() => {
    if (user?.uid) {
      revenueCatLoggedInRef.current = true;
      Purchases.logIn(user.uid).catch(() => {});
    } else if (revenueCatLoggedInRef.current) {
      revenueCatLoggedInRef.current = false;
      Purchases.logOut().catch(() => {});
    }
  }, [user?.uid]);

  // A failed fetch here (network blip, cold-start race before the auth
  // token is ready, a server hiccup) isn't proof the account has no
  // username — treating it that way was sending an EXISTING user with a
  // real username through the mandatory ChooseUsernameScreen gate below on
  // every transient error. profileFetchFailed lets the gate bypass itself
  // instead of guessing "no username" from a request that simply failed;
  // the real backfill check just runs again next launch, when the fetch
  // presumably succeeds.
  const [profileFetchFailed, setProfileFetchFailed] = useState(false);
  useEffect(() => {
    if (!user) {
      setUsername(undefined);
      setAgeConfirmed(undefined);
      setProfileFetchFailed(false);
      return;
    }
    let cancelled = false;
    setProfileFetchFailed(false);
    api
      .getUserProfile()
      .then((profile) => {
        if (!cancelled) {
          setUsername(profile?.username || null);
          setAgeConfirmed(!!profile?.ageConfirmed);
        }
      })
      .catch(() => {
        if (!cancelled) setProfileFetchFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [user]);

  // user === undefined means Firebase hasn't resolved the auth state yet
  if (user === undefined) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  if (!user) {
    return showSignup
      ? <SignupScreen onGoToLogin={() => setShowSignup(false)} />
      : <LoginScreen onGoToSignup={() => setShowSignup(true)} />;
  }

  if ((username === undefined || ageConfirmed === undefined) && !profileFetchFailed) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator size="large" color={colors.accent} />
      </View>
    );
  }

  // Board 116: every account, new or pre-existing, must pass the one-time
  // 16+ check before reaching anything else — checked before the username
  // gate below so an ineligible account is blocked before it's ever asked to
  // pick one. Skipped when the profile fetch itself failed, same
  // profileFetchFailed reasoning as the username gate.
  if (!ageConfirmed && !profileFetchFailed) {
    return <AgeGateScreen onDone={() => setAgeConfirmed(true)} />;
  }

  // Mandatory for every account going forward — existing accounts predate
  // this field, so this gate is also how they get backfilled on next sign-in.
  // Skipped when the profile fetch itself failed (see profileFetchFailed
  // above) rather than when it succeeded and genuinely came back empty.
  if (!username && !profileFetchFailed) {
    return <ChooseUsernameScreen onDone={() => setUsername('set')} />;
  }

  const navigationTheme = {
    ...(effectiveMode === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(effectiveMode === 'dark' ? DarkTheme.colors : DefaultTheme.colors),
      background: colors.background,
      card: colors.surface,
      border: colors.border,
      primary: colors.accent,
      text: colors.textPrimary,
    },
  };

  return (
    <HabitsProvider>
      <FriendsProvider>
        <GroupsProvider>
          <ChallengesProvider>
            <GroupActivityProvider>
              <NotificationsProvider>
                <CelebrationProvider>
                  <TapToBuildProvider>
                    <ShowFinishedTowersProvider>
                      <FloatingTabBarProvider>
                        <SkyOverrideProvider>
                          <WindowCountProvider>
                            <TourProvider>
                              <WidgetDeepLinkBridge />
                              <PushNotificationTapBridge />
                              <PushPromptHost enabled={!!user}>
                                <NavigationContainer ref={navigationRef} theme={navigationTheme}>
                                  <Tabs />
                                </NavigationContainer>
                              </PushPromptHost>
                              <TourAutoStart />
                              <TourHighlight />
                            </TourProvider>
                          </WindowCountProvider>
                        </SkyOverrideProvider>
                      </FloatingTabBarProvider>
                    </ShowFinishedTowersProvider>
                  </TapToBuildProvider>
                </CelebrationProvider>
              </NotificationsProvider>
            </GroupActivityProvider>
          </ChallengesProvider>
        </GroupsProvider>
      </FriendsProvider>
    </HabitsProvider>
  );
}

function AppShell() {
  const { effectiveMode } = useAppTheme();
  return (
    <AuthProvider>
      <AppGate />
      <StatusBar style={effectiveMode === 'dark' ? 'light' : 'dark'} />
    </AuthProvider>
  );
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });

  const ready = fontsLoaded || fontError;

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <ThemeProvider>
          <AppShell />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
