import { createNavigationContainerRef } from '@react-navigation/native';

/**
 * A module-level nav ref (same pattern as scrollToTopRegistry) so deep links
 * and push-notification taps (WidgetDeepLinkBridge, PushNotificationTapBridge
 * in App.js) can switch bottom tabs from outside the NavigationContainer,
 * which has no navigation prop of its own to call there. App.js passes this
 * as the NavigationContainer's `ref`.
 */
export const navigationRef = createNavigationContainerRef();

export function navigateToTab(name, params) {
  if (navigationRef.isReady()) {
    navigationRef.navigate(name, params);
  }
}
