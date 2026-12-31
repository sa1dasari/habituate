import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import GradientIcon from './GradientIcon';
import api from '../api/client';
import { useAppTheme } from '../hooks/useAppTheme';
import { useEntitlement } from '../hooks/useEntitlement';
import { FREE_SHIELD_BANK_LIMIT } from '../utils/entitlements';
import { iconHues, radii, shadow, spacing } from '../theme';

// `bankLimit` was a hardcoded "3" regardless of plan — stale since the
// Phase 8a paywall work capped the free tier at FREE_SHIELD_BANK_LIMIT (2)
// and removed any cap at all for a lifetime-unlock user.
function shieldRules(bankLimit) {
  return [
    {
      icon: 'calendar-check-outline',
      title: 'Earning a Shield',
      body: `Every time any habit's streak crosses a multiple of 7 days, you earn one Shield: banked up to ${bankLimit} at a time.`,
    },
    {
      icon: 'shield-sync-outline',
      title: 'Automatic protection',
      body: "If you miss a day and have a Shield banked, it's spent automatically overnight to protect that habit's streak: no action needed.",
    },
  ];
}

/** Personal Shield Days explainer, trimmed to its two most important rules.
 * The group Streak Freezes explainer (Community tab) was dropped for v1 —
 * Community is gated off entirely (COMMUNITY_ENABLED false), so that tab had
 * no reachable caller left; removed rather than kept as dead UI. */
export default function ProtectionInfoModal({ visible, onClose }) {
  const { colors, typography, effectiveMode } = useAppTheme();
  const hues = iconHues[effectiveMode];
  const { isPro } = useEntitlement();
  const styles = useMemo(() => makeStyles(colors, typography), [colors, typography]);
  const [available, setAvailable] = useState(null);
  const shieldRuleItems = useMemo(
    () => shieldRules(isPro ? 'unlimited' : FREE_SHIELD_BANK_LIMIT),
    [isPro],
  );

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    api
      .getShields()
      .then((result) => {
        if (!cancelled) setAvailable(result?.available || 0);
      })
      .catch(() => {
        if (!cancelled) setAvailable(0);
      });
    return () => {
      cancelled = true;
    };
  }, [visible]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={12} style={styles.closeBtn}>
            <MaterialCommunityIcons name="close" size={22} color={colors.textSecondary} />
          </Pressable>
          <Text style={styles.headerTitle}>Shield Days</Text>
          <View style={{ width: 34 }} />
        </View>

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={[styles.countCard, { backgroundColor: colors.safeSoft }]}>
            {available === null ? (
              <ActivityIndicator color={colors.safe} />
            ) : (
              <>
                <GradientIcon name="shield-check" size={32} hue={hues.teal} />
                <Text style={[styles.countText, { color: colors.safe }]}>{available}</Text>
                <Text style={[styles.countLabel, { color: colors.safe }]}>
                  Shield{available === 1 ? '' : 's'} banked
                </Text>
              </>
            )}
          </View>

          {shieldRuleItems.map((rule) => (
            <View key={rule.title} style={styles.ruleRow}>
              <View style={styles.ruleIcon}>
                <MaterialCommunityIcons name={rule.icon} size={20} color={colors.accent} />
              </View>
              <View style={styles.ruleText}>
                <Text style={styles.ruleTitle}>{rule.title}</Text>
                <Text style={styles.ruleBody}>{rule.body}</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function makeStyles(colors, typography) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.lg,
      paddingVertical: spacing.md,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    headerTitle: { ...typography.sectionTitle },
    closeBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
    scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
    countCard: {
      alignItems: 'center',
      gap: spacing.xs,
      borderRadius: radii.lg,
      paddingVertical: spacing.xl,
      marginBottom: spacing.lg,
    },
    countText: { fontSize: 32, fontWeight: '800' },
    countLabel: { ...typography.meta },
    ruleRow: {
      flexDirection: 'row',
      gap: spacing.md,
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.lg,
      marginBottom: spacing.md,
      ...shadow,
    },
    ruleIcon: {
      width: 36,
      height: 36,
      borderRadius: radii.md,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    ruleText: { flex: 1 },
    ruleTitle: { fontSize: 14, fontWeight: '700', color: colors.textPrimary, marginBottom: 2 },
    ruleBody: { ...typography.body, color: colors.textSecondary, lineHeight: 19 },
  });
}
