import React, { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { HABIT_TEMPLATES, WEEKLY_HABIT_TEMPLATES, MONTHLY_HABIT_TEMPLATES } from './TemplateHabitsPicker';
import Toast from './Toast';
import { useHabits } from '../hooks/useHabits';
import { useEntitlement } from '../hooks/useEntitlement';
import { useToast } from '../hooks/useToast';
import { countByCap, FREE_SHIELD_BANK_LIMIT, FREE_TIER_LIMITS } from '../utils/entitlements';
import { fonts } from '../theme';

// Per-template icon + tint, as drawn on design-review board 35 (daily) and
// board 115 (weekly/monthly). Tints are icon-chip decoration only — the
// tower's own colour still comes from the habit's category once created.
const TEMPLATE_LOOK = {
  'Drink water': { icon: 'heart-outline', color: '#EF5B63', bg: 'rgba(239,91,99,0.20)' },
  'Read 10 minutes': { icon: 'book-open-page-variant-outline', color: '#2DD4BF', bg: 'rgba(45,212,191,0.20)' },
  Meditate: { icon: 'meditation', color: '#A78BFA', bg: 'rgba(167,139,250,0.20)' },
  'Go for a walk': { icon: 'dumbbell', color: '#FB923C', bg: 'rgba(251,146,60,0.20)' },
  'Sleep by 11pm': { icon: 'weather-night', color: '#818CF8', bg: 'rgba(129,140,248,0.20)' },
  'Tidy up': { icon: 'home-outline', color: '#C2652A', bg: 'rgba(194,101,42,0.22)' },
  // Board 115's weekly/monthly templates — same 4-color rhythm repeats
  // across both sections rather than a unique color per tile.
  Gym: { icon: 'dumbbell', color: '#F97316', bg: 'rgba(249,115,22,0.20)' },
  'Long walk': { icon: 'weather-cloudy', color: '#14B8A6', bg: 'rgba(20,184,166,0.20)' },
  'Call family': { icon: 'heart', color: '#EF4444', bg: 'rgba(239,68,68,0.20)' },
  'Meal prep': { icon: 'home-outline', color: '#92400E', bg: 'rgba(146,64,14,0.22)' },
  'Run 5 km': { icon: 'dumbbell', color: '#F97316', bg: 'rgba(249,115,22,0.20)' },
  'Review budget': { icon: 'book-open-page-variant-outline', color: '#14B8A6', bg: 'rgba(20,184,166,0.20)' },
  'Date night': { icon: 'heart', color: '#EF4444', bg: 'rgba(239,68,68,0.20)' },
  'Deep clean': { icon: 'home-outline', color: '#92400E', bg: 'rgba(146,64,14,0.22)' },
};

/** "N a week"/"N a month" meta line for a weekly/monthly template tile. */
function templateMeta(template) {
  if (template.weeklyTarget) return `${template.weeklyTarget} a week`;
  if (template.monthlyTarget) return `${template.monthlyTarget} a month`;
  return null;
}

/**
 * Boards 35/115 (owner-approved via design-review, 2026-12-08): the free-plan
 * usage card shown under the subtitle on both pickers. Every count is muted
 * except whichever cadence(s) this picker is actually adding — a daily
 * picker bolds only "daily"; the weekly/monthly picker bolds both weekly and
 * monthly, since either section's templates can be picked from the same
 * screen and there's no single "the" cadence to single out. Pro users get a
 * flat "no limits" line instead of a count, since nothing here is capped.
 */
function PlanLineCard({ cadence, theme, mode }) {
  const { habits, shieldsAvailable } = useHabits();
  const { isPro } = useEntitlement();
  const counts = countByCap(habits);
  const chipFill = mode === 'dark' ? '#2B2717' : '#FBEBD3';
  const boldKeys = cadence === 'period' ? ['weekly', 'monthly'] : ['daily'];

  const parts = isPro
    ? null
    : [
        { key: 'daily', label: `${counts.daily} of ${FREE_TIER_LIMITS.daily} daily` },
        { key: 'weekly', label: `${counts.weekly} of ${FREE_TIER_LIMITS.weekly} weekly` },
        { key: 'monthly', label: `${counts.monthly} of ${FREE_TIER_LIMITS.monthly} monthly` },
        { key: 'shield', label: `${shieldsAvailable} of ${FREE_SHIELD_BANK_LIMIT} Shield Days` },
      ];

  return (
    <View style={[styles.planCard, { backgroundColor: theme.surfaceLow }]} testID="picker-plan-line">
      <View
        style={[
          styles.planChip,
          isPro
            ? { backgroundColor: theme.amber, borderColor: theme.amber }
            : { backgroundColor: chipFill, borderColor: theme.amber },
        ]}
      >
        <Text style={[styles.planChipText, { color: isPro ? (mode === 'dark' ? '#2B2717' : '#FFFFFF') : theme.amber }]}>
          {isPro ? 'PRO' : 'FREE PLAN'}
        </Text>
      </View>
      {isPro ? (
        <Text style={[styles.planText, { color: theme.text }]}>No limits</Text>
      ) : (
        <Text style={styles.planText}>
          {parts.map((part, i) => (
            <Text key={part.key} style={{ color: boldKeys.includes(part.key) ? theme.text : theme.muted, fontFamily: boldKeys.includes(part.key) ? fonts.bold : fonts.regular }}>
              {i > 0 ? ' · ' : ''}
              {part.label}
            </Text>
          ))}
        </Text>
      )}
    </View>
  );
}

/**
 * "Lay a foundation" templates screen: six one-tap starter habits plus
 * Custom when opened from the Daily tab (design-review board 35), or the
 * weekly/monthly equivalents grouped by cadence plus Custom when opened from
 * the Weekly & Monthly tab (board 115, `cadence="period"`) — same screen,
 * different template set and copy. A template creates the habit straight
 * away (SkylineScreen's handleAddTemplateHabit); Custom opens the full tower
 * form. Full screen, not a sheet, so it reads as its own step of the
 * first-run flow.
 */
export default function FoundationTemplates({ visible, onClose, onSelectTemplate, onCustom, theme, mode = 'dark', busy: busyProp, cadence = 'daily' }) {
  const isPeriod = cadence === 'period';
  const templates = isPeriod ? null : HABIT_TEMPLATES;
  const { toast, showToast, hideToast } = useToast();
  const [submitting, setSubmitting] = useState(false);
  const busy = busyProp || submitting;

  // onSelectTemplate (SkylineScreen's handleAddTemplateHabit) throws on a
  // failed create — this modal is the front-most one on screen at that
  // point, so it owns showing the error, not the Skyline screen sitting
  // behind it (whose own toast would be invisible until this modal closes —
  // see CLAUDE.md section 4's "a modal owns its own error feedback" rule).
  // A cap-hit isn't an error here (handleAddTemplateHabit opens the paywall
  // sheet instead of throwing), so nothing extra happens in that case.
  const handleSelect = async (template) => {
    setSubmitting(true);
    try {
      await onSelectTemplate(template);
    } catch (err) {
      showToast(`Could not add habit — ${err instanceof Error ? err.message : 'Unknown error'}`, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const renderTile = (template) => {
    const look = TEMPLATE_LOOK[template.name] || TEMPLATE_LOOK['Tidy up'];
    const meta = templateMeta(template);
    return (
      <Pressable
        key={template.name}
        onPress={() => handleSelect(template)}
        disabled={busy}
        style={[styles.tile, { backgroundColor: theme.surfaceLow, opacity: busy ? 0.6 : 1 }]}
        testID={`foundation-template-${template.name}`}
        accessibilityRole="button"
        accessibilityLabel={meta ? `${template.name}, ${meta}, lay a foundation` : `${template.name}, lay a foundation`}
      >
        <View style={[styles.iconChip, { backgroundColor: look.bg }]}>
          <MaterialCommunityIcons name={look.icon} size={22} color={look.color} />
        </View>
        <View>
          <Text style={[styles.tileText, { color: theme.text }]} numberOfLines={2}>
            {template.name}
          </Text>
          {meta ? (
            <Text style={[styles.tileMeta, { color: theme.muted }]} numberOfLines={1}>
              {meta}
            </Text>
          ) : null}
        </View>
      </Pressable>
    );
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
        <ScrollView contentContainerStyle={styles.content}>
          <Pressable
            onPress={onClose}
            hitSlop={12}
            style={styles.cancelBtn}
            testID="foundation-templates-cancel"
            accessibilityRole="button"
            accessibilityLabel="Cancel"
          >
            <Text style={[styles.cancelText, { color: theme.muted }]}>Cancel</Text>
          </Pressable>

          <Text style={[styles.title, { color: theme.text }]}>Lay a foundation</Text>
          <Text style={[styles.subtitle, { color: theme.muted }]}>
            {isPeriod
              ? 'Weekly and monthly habits aim for a target. Pick one to start, or make your own.'
              : 'Pick one to start, or make your own. You can change anything later.'}
          </Text>
          <PlanLineCard cadence={cadence} theme={theme} mode={mode} />

          {isPeriod ? (
            <>
              <Text style={[styles.sectionLabel, { color: theme.muted }]}>WEEKLY</Text>
              <View style={styles.grid}>{WEEKLY_HABIT_TEMPLATES.map(renderTile)}</View>
              <Text style={[styles.sectionLabel, { color: theme.muted }]}>MONTHLY</Text>
              <View style={styles.grid}>{MONTHLY_HABIT_TEMPLATES.map(renderTile)}</View>
            </>
          ) : (
            <View style={styles.grid}>{templates.map(renderTile)}</View>
          )}

          <Pressable
            onPress={onCustom}
            style={[styles.custom, { borderColor: theme.muted }]}
            testID="foundation-template-custom"
            accessibilityRole="button"
            accessibilityLabel="Custom, make your own tower"
          >
            <MaterialCommunityIcons name="pencil-outline" size={18} color={theme.text} />
            <Text style={[styles.customText, { color: theme.text }]}>Custom</Text>
          </Pressable>
        </ScrollView>
        <Toast toast={toast} onHide={hideToast} />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 40 },
  cancelBtn: { alignSelf: 'flex-start', minHeight: 44, justifyContent: 'center' },
  cancelText: { fontFamily: fonts.semiBold, fontSize: 15 },
  title: { fontFamily: fonts.extraBold, fontSize: 32, marginTop: 8 },
  subtitle: { fontFamily: fonts.regular, fontSize: 15, marginTop: 8, lineHeight: 22 },
  planCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginTop: 10,
    marginBottom: 20,
  },
  planChip: {
    height: 24,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  planChipText: { fontFamily: fonts.extraBold, fontSize: 12 },
  planText: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 18, flexShrink: 1 },
  sectionLabel: { fontFamily: fonts.extraBold, fontSize: 12, letterSpacing: 1, marginBottom: 10, marginTop: 4 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginBottom: 16 },
  tile: {
    width: '48%',
    minHeight: 108,
    borderRadius: 20,
    padding: 14,
    justifyContent: 'space-between',
  },
  iconChip: { width: 36, height: 36, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  tileText: { fontFamily: fonts.bold, fontSize: 16, marginTop: 10 },
  tileMeta: { fontFamily: fonts.regular, fontSize: 12, marginTop: 2 },
  custom: {
    marginTop: 2,
    minHeight: 60,
    borderRadius: 20,
    borderWidth: 1,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  customText: { fontFamily: fonts.bold, fontSize: 16 },
});
