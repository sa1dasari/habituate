import { TOUR_STEPS } from './onboardingTour';

describe('onboarding tour', () => {
  test('has the four approved steps in order (board 129)', () => {
    expect(TOUR_STEPS.map((s) => s.id)).toEqual([
      'skyline',
      'hold-to-build',
      'tap-a-tower',
      'profile',
    ]);
    TOUR_STEPS.forEach((s, i) => expect(s.eyebrow).toBe(`${i + 1} OF 4`));
  });

  test('every step has a title, body and a distinct picture index', () => {
    TOUR_STEPS.forEach((s) => {
      expect(s.title.length).toBeGreaterThan(0);
      expect(s.body.length).toBeGreaterThan(0);
      expect(s.picture).toBeGreaterThanOrEqual(0);
    });
    expect(new Set(TOUR_STEPS.map((s) => s.picture)).size).toBe(TOUR_STEPS.length);
  });
});
