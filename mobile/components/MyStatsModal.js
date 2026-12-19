import React, { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import ViewShot from 'react-native-view-shot';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import AvatarImage from './AvatarImage';
import FlameIcon from './FlameIcon';
import Toast from './Toast';
import { useAppTheme } from '../hooks/useAppTheme';
import { useAuth } from '../hooks/useAuth';
import { useEntitlement } from '../hooks/useEntitlement';
import { useToast } from '../hooks/useToast';
import { useGroups } from '../hooks/useGroups';
import { COMMUNITY_ENABLED } from '../constants/featureFlags';
import api from '../api/client';
import { tierDisplayName } from '../utils/entitlements';
import { navigateToTab } from '../utils/navigationRef';
import { gradients, radii, shadow, shadowLg, spacing } from '../theme';

function buildShareMessage(stats, firstName) {
  const bits = [`🔥 ${stats.bestCurrentStreak}-day streak`];
  if (stats.bestLongestStreak > stats.bestCurrentStreak) {
    bits.push(`🏆 ${stats.bestLongestStreak}-day best ever`);
  }
  bits.push(`📊 ${stats.consistencyPercent30d}% consistent this month`);
  return `${firstName ? `${firstName} is` : "I'm"} building better habits with Habituate — ${bits.join(' · ')}.`;
}

/**
 * Opened by tapping Profile's own "Hi {name}, you're doing great" hero card —
 * the same aggregate-stats shape FriendProfileModal shows for a friend's
 * PUBLIC profile (best streak, longest streak, active habits, consistency),
 * just for yourself. Deliberately not gated by your own profileVisibility
 * setting — that controls what OTHERS see about you, not what you see about
 * your own account — and skips FriendProfileModal's visibility badge and
 * "shared with you" section, which don't apply when the viewer and the
 * subject are the same person.
 */
export default function MyStatsModal({ visible, onClose, onOpenPaywall }) {
  const { colors, typography } = useAppTheme();
  const styles = React.useMemo(() => makeStyles(colors, typography), [colors, typography]);
  const { user } = useAuth();
  const { isPro, plan } = useEntitlement();

  const { toast, showToast, hideToast } = useToast();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [shieldDays, setShieldDays] = useState(null);
  const { groups } = useGroups();
  const shareCardRef = useRef(null);

  // Shared Habits aren't part of v1 (COMMUNITY_ENABLED false) — the group
  // providers still fetch in the background regardless (SKYLINE.md Phase
  // 8a), so this stays null outright rather than showing a stat for a
  // feature that's unreachable everywhere else in the app right now.
  const bestGroupStreak = COMMUNITY_ENABLED && groups.length > 0 ? Math.max(0, ...groups.map((g) => g.streak || 0)) : null;

  const goTo = (tab) => {
    onClose();
    navigateToTab(tab);
  };

  // Board 136 (owner-approved 2026-12-19): the free-plan state of
  // YourPlanScreen isn't designed yet, so a free account's tile routes to
  // the existing paywall entry point instead of a screen that doesn't exist
  // for it yet.
  const handlePlanTilePress = () => {
    onClose();
    if (isPro) {
      navigateToTab('YourPlan');
    } else {
      onOpenPaywall?.();
    }
  };

  const handleShare = async () => {
    if (!stats) return;
    const firstName = (user?.displayName || '').split(' ')[0];
    try {
      // A data: URI through RN's own Share module (the old approach here)
      // isn't a real file — Android's share sheet needs an actual
      // content-resolvable file with a real extension/MIME type, same bug
      // class already fixed in ShareSheet.js ("Application not found" on
      // this exact pattern). capture() reads its format/result from the
      // <ViewShot options={...}> prop below (png/base64), not an argument
      // passed here. expo-sharing only attaches one file, not a file plus a
      // separate caption, so the text message only applies to the
      // image-less fallback path below.
      const base64 = await shareCardRef.current?.capture?.();
      if (base64) {
        const file = new File(Paths.cache, `habituate-stats-${Date.now()}.png`);
        if (file.exists) file.delete();
        file.create();
        file.write(base64, { encoding: 'base64' });

        const canShare = await Sharing.isAvailableAsync();
        if (!canShare) {
          throw new Error('Sharing is not available on this device.');
        }
        await Sharing.shareAsync(file.uri, { mimeType: 'image/png', dialogTitle: 'Share my stats' });
        return;
      }
      await Share.share({ message: buildShareMessage(stats, firstName) });
    } catch (err) {
      try {
        await Share.share({ message: buildShareMessage(stats, firstName) });
      } catch (fallbackErr) {
        showToast(fallbackErr instanceof Error ? fallbackErr.message : "Couldn't share — try again.", 'error');
      }
    }
  };

  useEffect(() => {
    if (!visible) {
      setStats(null);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getMyStats()
      .then((data) => {
        if (!cancelled) setStats(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Something went wrong');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [visible]);

  useEffect(() => {
    if (!visible) {
      setShieldDays(null);
      return;
    }
    let cancelled = false;
    api
      .getShields()
      .then((data) => {
        if (!cancelled) setShieldDays(typeof data?.available === 'number' ? data.available : null);
      })
      .catch(() => {
        // Shield Days banked is a bonus tile, not core stats — a failed
        // fetch just means the tile doesn't render, no error state needed.
        if (!cancelled) setShieldDays(null);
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
          <Text style={styles.headerTitle} numberOfLines={1}>
            My Stats
          </Text>
          <Pressable
            onPress={handleShare}
            hitSlop={12}
            style={styles.closeBtn}
            disabled={!stats}
            accessibilityRole="button"
            accessibilityLabel="Share my stats"
          >
            <MaterialCommunityIcons
              name="share-variant-outline"
              size={20}
              color={stats ? colors.accent : colors.textMuted}
            />
          </Pressable>
        </View>

        {loading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="small" color={colors.accent} />
          </View>
        ) : error ? (
          <View style={styles.loaderWrap}>
            <MaterialCommunityIcons name="alert-circle-outline" size={28} color={colors.textMuted} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : stats ? (
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            <ViewShot
              ref={shareCardRef}
              style={styles.shareCardWrap}
              options={{ format: 'png', result: 'base64' }}
            >
              <View style={styles.heroCard}>
                <View style={styles.avatarLg}>
                  <AvatarImage uri={user?.photoURL} name={user?.displayName} size={64} fontSize={22} />
                </View>
                <Text style={styles.heroName}>{user?.displayName || 'You'}</Text>
                <View style={styles.heroStreakRow}>
                  <FlameIcon width={28} height={28} streak={stats.bestCurrentStreak} />
                  <Text style={styles.heroStreakValue}>{stats.bestCurrentStreak}-day streak</Text>
                </View>
                <Text style={styles.heroConsistencyLabel}>
                  {stats.consistencyPercent30d}% consistency · last 30 days
                </Text>
                <View style={[styles.progressTrack, styles.heroProgressTrack]}>
                  <LinearGradient
                    colors={gradients.accent}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[
                      styles.progressFill,
                      { width: `${Math.max(4, Math.min(100, stats.consistencyPercent30d))}%` },
                    ]}
                  />
                </View>
              </View>
            </ViewShot>

            <View style={styles.statsCard}>
              <Text style={styles.sectionTitle}>Overview</Text>
              <View style={styles.statsGrid}>
                <StatTile
                  styles={styles}
                  colors={colors}
                  icon={<FlameIcon width={20} height={20} streak={stats.bestCurrentStreak} />}
                  label="Best current streak"
                  value={`${stats.bestCurrentStreak}d`}
                />
                <StatTile
                  styles={styles}
                  colors={colors}
                  icon={<MaterialCommunityIcons name="trophy-outline" size={20} color={colors.accent} />}
                  label="Longest streak"
                  value={`${stats.bestLongestStreak}d`}
                />
                <StatTile
                  styles={styles}
                  colors={colors}
                  icon={<MaterialCommunityIcons name="target" size={20} color={colors.accent} />}
                  label="Active habits"
                  value={String(stats.activeHabitCount)}
                  onPress={() => goTo('Today')}
                  actionHint="View all habits"
                />
                {shieldDays !== null ? (
                  <StatTile
                    styles={styles}
                    colors={colors}
                    icon={<MaterialCommunityIcons name="shield-check-outline" size={20} color={colors.accent} />}
                    label="Shield Days banked"
                    value={String(shieldDays)}
                  />
                ) : null}
                {bestGroupStreak !== null ? (
                  <StatTile
                    styles={styles}
                    colors={colors}
                    icon={<MaterialCommunityIcons name="account-group-outline" size={20} color={colors.accent} />}
                    label="Best shared-habit streak"
                    value={`${bestGroupStreak}d`}
                  />
                ) : null}
                <StatTile
                  styles={styles}
                  colors={colors}
                  icon={<MaterialCommunityIcons name="calendar-check-outline" size={20} color={colors.accent} />}
                  label="Member since"
                  value={stats.memberSince || '—'}
                />
                <StatTile
                  styles={styles}
                  colors={colors}
                  icon={<MaterialCommunityIcons name="crown-outline" size={20} color={colors.accent} />}
                  label="Current plan"
                  value={isPro ? tierDisplayName(plan?.tier) || 'Pro' : 'Free'}
                  onPress={handlePlanTilePress}
                  testID="stats-current-plan-tile"
                />
              </View>

              <Text style={styles.consistencyLabel}>
                {stats.consistencyPercent30d}% consistency · last 30 days (all habits)
              </Text>
              <View style={styles.progressTrack}>
                <LinearGradient
                  colors={gradients.accent}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.progressFill, { width: `${Math.max(4, Math.min(100, stats.consistencyPercent30d))}%` }]}
                />
              </View>
            </View>
          </ScrollView>
        ) : null}
        <Toast toast={toast} onHide={hideToast} />
      </SafeAreaView>
    </Modal>
  );
}

/** Tiles with an onPress become real buttons (e.g. "Active habits" jumps to the Today
 * tab) — "Member since" has nothing reasonable to act on, so it stays a static fact. */
function StatTile({ icon, label, value, styles, colors, onPress, actionHint, testID }) {
  const content = (
    <>
      <View style={styles.statTileTopRow}>
        {icon}
        {onPress ? <MaterialCommunityIcons name="chevron-right" size={16} color={colors.textMuted} /> : null}
      </View>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {actionHint ? <Text style={styles.statActionHint}>{actionHint}</Text> : null}
    </>
  );

  if (!onPress) {
    return (
      <View style={styles.statTile} testID={testID}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      style={({ pressed }) => [styles.statTile, pressed && styles.statTilePressed]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={actionHint ? `${label}: ${value}. ${actionHint}` : `${label}: ${value}`}
      testID={testID}
    >
      {content}
    </Pressable>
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
    headerTitle: { ...typography.sectionTitle, flex: 1, textAlign: 'center' },
    closeBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
    loaderWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.xl },
    errorText: { ...typography.meta, textAlign: 'center' },
    scroll: { padding: spacing.lg, paddingBottom: spacing.xxl },
    // Owns the bottom margin itself (rather than heroCard) so the margin
    // isn't swept into the ViewShot capture as blank space below the card.
    shareCardWrap: { marginBottom: spacing.lg },
    heroCard: {
      alignItems: 'center',
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.xl,
      ...shadowLg,
    },
    avatarLg: {
      width: 64,
      height: 64,
      borderRadius: radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accentSoft,
      overflow: 'hidden',
      marginBottom: spacing.sm,
    },
    heroName: { ...typography.cardTitle, fontSize: 18, textAlign: 'center' },
    heroStreakRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      marginTop: spacing.md,
    },
    heroStreakValue: { ...typography.cardTitle, fontSize: 16 },
    heroConsistencyLabel: {
      fontSize: 13,
      fontWeight: '700',
      color: colors.textSecondary,
      marginTop: spacing.sm,
      marginBottom: spacing.sm,
    },
    heroProgressTrack: { alignSelf: 'stretch', width: '100%' },
    statsCard: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.lg,
      marginBottom: spacing.lg,
      ...shadow,
    },
    sectionTitle: { ...typography.sectionTitle, marginBottom: spacing.md },
    statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
    statTile: {
      width: '47%',
      backgroundColor: colors.background,
      borderRadius: radii.md,
      padding: spacing.md,
      gap: 4,
    },
    statTilePressed: { opacity: 0.7 },
    statTileTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
    statValue: { fontSize: 18, fontWeight: '800', color: colors.textPrimary },
    statLabel: { ...typography.meta },
    statActionHint: { fontSize: 11, fontWeight: '700', color: colors.accent, marginTop: 2 },
    consistencyLabel: { fontSize: 13, fontWeight: '700', color: colors.textPrimary, marginBottom: spacing.sm },
    progressTrack: {
      height: 8,
      borderRadius: radii.pill,
      backgroundColor: colors.ringTrack,
      overflow: 'hidden',
    },
    progressFill: { height: '100%', borderRadius: radii.pill },
  });
}
