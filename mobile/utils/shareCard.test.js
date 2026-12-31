const { buildShareSkylineHabits } = require('./shareCard');

const categoryColors = { Fitness: '#f97316', Other: '#6b7280' };

function ci(day, value = 1) {
  return { occurredAt: `${day}T12:00:00`, value };
}

describe('buildShareSkylineHabits', () => {
  test('aggregates towers standing, best run, and total floors across habits using real history', () => {
    const habits = [
      {
        id: 1,
        name: 'Read',
        category: 'Fitness',
        cadenceType: 'DAILY',
        cadenceTarget: 1,
        trackingMode: 'BOOLEAN',
        createdAt: '2026-11-01T00:00:00',
        // A real gap (11-18 missing) stays a real gap — board 150 dropped
        // the clean-run synthesis, so this is drawn exactly as the tab
        // would: an open floor in the middle, not papered over.
        checkIns: [ci('2026-11-16'), ci('2026-11-19'), ci('2026-11-20')],
        streak: 2,
        longestStreak: 2,
      },
      {
        id: 2,
        name: 'Stretch',
        category: 'Other',
        cadenceType: 'DAILY',
        cadenceTarget: 1,
        trackingMode: 'BOOLEAN',
        createdAt: '2026-10-01T00:00:00',
        checkIns: [ci('2026-11-16'), ci('2026-11-17'), ci('2026-11-18'), ci('2026-11-19'), ci('2026-11-20')],
        streak: 5,
        longestStreak: 5,
      },
    ];

    const result = buildShareSkylineHabits(habits, categoryColors, 'dark');

    expect(result.towersStanding).toBe(2);
    expect(result.bestRun).toBe(5);
    // floorsBuilt counts only real check-ins (lit/dark floors) — the open
    // gap in habit 1's history doesn't count as a floor "built".
    expect(result.floorsBuilt).toBe(8);
    expect(result.sceneHabits).toHaveLength(2);
    expect(result.sceneHabits[0].currentRun).toBe(2);
    expect(result.sceneHabits[0].shieldDays).toEqual([]);
  });

  test('an empty habit list produces zeroed stats, not a crash', () => {
    const result = buildShareSkylineHabits([], categoryColors, 'dark');
    expect(result).toEqual({ sceneHabits: [], towersStanding: 0, bestRun: 0, floorsBuilt: 0 });
  });
});
