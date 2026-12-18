import { createContext, createElement, useCallback, useContext, useMemo, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { TOUR_STEPS } from '../constants/onboardingTour';

const STORAGE_KEY = '@habituate/hasCompletedTour';

const TourContext = createContext(null);

/**
 * Drives the first-time-user onboarding tour (board 129): a single centered
 * popup over the whole app, 4 steps, Previous/Next/Done and a close (X).
 * No real UI element is spotlighted anymore — the popup's own drawn
 * illustrations (TourIllustration.js) replace that, so this hook is just
 * step-index bookkeeping plus the "seen it" flag, unlike the old
 * target-measuring version.
 */
export function TourProvider({ children }) {
  const [active, setActive] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);

  const currentStep = active ? TOUR_STEPS[stepIndex] : null;

  const finish = useCallback(() => {
    setActive(false);
    setStepIndex(0);
    AsyncStorage.setItem(STORAGE_KEY, 'true').catch(() => {});
  }, []);

  const start = useCallback(() => {
    setStepIndex(0);
    setActive(true);
    // Set immediately, not on completion — a force-quit mid-tour must not
    // retrigger it on next launch.
    AsyncStorage.setItem(STORAGE_KEY, 'true').catch(() => {});
  }, []);

  const next = useCallback(() => {
    setStepIndex((i) => {
      if (i + 1 >= TOUR_STEPS.length) {
        finish();
        return i;
      }
      return i + 1;
    });
  }, [finish]);

  const back = useCallback(() => {
    setStepIndex((i) => Math.max(0, i - 1));
  }, []);

  const value = useMemo(
    () => ({
      active,
      currentStep,
      stepIndex,
      totalSteps: TOUR_STEPS.length,
      start,
      next,
      back,
      skip: finish,
      finish,
    }),
    [active, currentStep, stepIndex, start, next, back, finish]
  );

  return createElement(TourContext.Provider, { value }, children);
}

export function useOnboardingTour() {
  const ctx = useContext(TourContext);
  if (!ctx) {
    throw new Error('useOnboardingTour must be used inside a TourProvider');
  }
  return ctx;
}

/**
 * First-login detection: this device has never started (or finished) the
 * tour before. Call once, right after AppGate clears the username gate for
 * the first time on a session — see App.js's <TourAutoStart/>. Deliberately
 * NOT "account just created" — see SKILLS.md's note on why an unset flag on
 * a pre-existing account is an accepted, documented tradeoff for v1.
 */
export function useAutoStartTour() {
  const { start } = useOnboardingTour();
  const triedRef = useRef(false);

  return useCallback(() => {
    if (triedRef.current) return;
    triedRef.current = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) start();
      })
      .catch((e) => {
        if (__DEV__) console.warn('useAutoStartTour: AsyncStorage.getItem failed', e);
      });
  }, [start]);
}

/** Account Settings → "Replay tour" calls this directly — the flag is
 * already set, so this just re-activates the walkthrough from step one. */
export function useReplayTour() {
  const { start } = useOnboardingTour();
  return start;
}
