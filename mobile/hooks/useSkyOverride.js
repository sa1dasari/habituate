import { createContext, createElement, useCallback, useContext, useEffect, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SKY_KINDS } from '../utils/sky';

const STORAGE_KEY = '@habituate/skyOverride';

const SkyOverrideContext = createContext(null);

/**
 * Lets the user manually pin the Skyline's sky background to one of
 * utils/sky.js's SKY_KINDS instead of the automatic real-time/weather
 * computation (`skyKind()`) — `null` means automatic (the default).
 * A Context provider, not a bare AsyncStorage-backed hook, same reasoning
 * as useTapToBuild.js: the settings screen that sets this and
 * SkylineScreen.js (where it changes what's drawn) are different screens
 * mounted at the same time once the app is past login, so two independent
 * hook instances would go stale relative to each other the moment one of
 * them wrote a new value.
 */
export function SkyOverrideProvider({ children }) {
  const [skyOverride, setSkyOverrideState] = useState(null);

  useEffect(() => {
    let cancelled = false;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!cancelled && raw && SKY_KINDS.includes(raw)) setSkyOverrideState(raw);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const setSkyOverride = useCallback((value) => {
    // null = automatic, never persisted as the literal string "null" —
    // AsyncStorage only stores strings, so "automatic" is removing the key
    // entirely rather than storing a sentinel the read side has to parse.
    setSkyOverrideState(value);
    if (value == null) {
      AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    } else {
      AsyncStorage.setItem(STORAGE_KEY, value).catch(() => {});
    }
  }, []);

  return createElement(SkyOverrideContext.Provider, { value: { skyOverride, setSkyOverride } }, children);
}

export function useSkyOverride() {
  const ctx = useContext(SkyOverrideContext);
  if (!ctx) throw new Error('useSkyOverride must be used within a SkyOverrideProvider');
  return ctx;
}
