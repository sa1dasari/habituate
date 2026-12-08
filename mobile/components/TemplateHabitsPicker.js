import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { categoryIcon } from '../constants/habitCategories';
import { useAppTheme } from '../hooks/useAppTheme';
import { radii, spacing } from '../theme';

/**
 * A first-time user's fastest path to a real habit — tapping one of these
 * creates it immediately with sensible defaults (name/category only; plain
 * once-a-day tracking, no targets/reminder) instead of making them fill out
 * the full create form from a blank slate. Shown only on Today's empty
 * state (not duplicated on Habits — its own empty state already sits right
 * under a visible "+ New" button, which is low-friction enough on its own).
 */
export const HABIT_TEMPLATES = [
  { name: 'Drink water', category: 'Health' },
  { name: 'Read 10 minutes', category: 'Learning' },
  { name: 'Meditate', category: 'Mindfulness' },
  { name: 'Go for a walk', category: 'Fitness' },
  { name: 'Sleep by 11pm', category: 'Sleep' },
  { name: 'Tidy up', category: 'Home' },
];

/** Board 115: the Weekly & Monthly tab's own "Lay a foundation" templates —
 * separate from HABIT_TEMPLATES above since these are period-only (a
 * weeklyTarget/monthlyTarget, no daily cadence), shown when the picker is
 * opened from that tab instead of the Daily one. */
export const WEEKLY_HABIT_TEMPLATES = [
  { name: 'Gym', category: 'Fitness', weeklyTarget: 3 },
  { name: 'Long walk', category: 'Fitness', weeklyTarget: 2 },
  { name: 'Call family', category: 'Social', weeklyTarget: 1 },
  { name: 'Meal prep', category: 'Home', weeklyTarget: 1 },
];

export const MONTHLY_HABIT_TEMPLATES = [
  { name: 'Run 5 km', category: 'Fitness', monthlyTarget: 8 },
  { name: 'Review budget', category: 'Learning', monthlyTarget: 1 },
  { name: 'Date night', category: 'Social', monthlyTarget: 2 },
  { name: 'Deep clean', category: 'Home', monthlyTarget: 1 },
];

export default function TemplateHabitsPicker({ onSelect, disabled = false }) {
  const { colors, typography } = useAppTheme();
  const styles = useMemo(() => makeStyles(colors, typography), [colors, typography]);

  return (
    <View style={styles.grid}>
      {HABIT_TEMPLATES.map((template) => (
        <Pressable
          key={template.name}
          style={({ pressed }) => [styles.chip, pressed && !disabled ? styles.chipPressed : null]}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={`Add "${template.name}" as a habit`}
          onPress={() => onSelect(template)}
        >
          <MaterialCommunityIcons name={categoryIcon(template.category)} size={16} color={colors.accent} />
          <Text style={styles.chipText} numberOfLines={1}>
            {template.name}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

function makeStyles(colors, typography) {
  return StyleSheet.create({
    grid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing.sm,
      justifyContent: 'center',
    },
    chip: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      backgroundColor: colors.accentSoft,
      borderRadius: radii.pill,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    chipPressed: { opacity: 0.7 },
    chipText: { ...typography.label, color: colors.accent },
  });
}
