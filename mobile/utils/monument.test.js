const { restorePayload } = require('./monument');

const habit = {
  id: 7,
  name: 'Write 300 words',
  category: 'Health',
  cadenceType: 'DAILY',
  cadenceTarget: 1,
  weeklyTarget: null,
  monthlyTarget: null,
  trackingMode: 'BOOLEAN',
  featuredGoal: false,
  scheduledTime: null,
  reminderEnabled: false,
  motivation: 'Keep going',
  topOutThresholdDays: 45,
  createdAt: '2026-03-03T10:00:00Z',
  longestStreak: 12,
};

describe('restorePayload', () => {
  test('re-sends every optional field and un-archives', () => {
    const p = restorePayload(habit);
    expect(p.archived).toBe(false);
    expect(p.topOutThresholdDays).toBe(45);
    expect(p.motivation).toBe('Keep going');
    expect(p.name).toBe('Write 300 words');
    expect(p).not.toHaveProperty('color');
  });

  test('includes color only when the habit has one', () => {
    expect(restorePayload({ ...habit, color: 'teal' }).color).toBe('teal');
    expect(restorePayload({ ...habit, color: '' })).not.toHaveProperty('color');
  });
});
