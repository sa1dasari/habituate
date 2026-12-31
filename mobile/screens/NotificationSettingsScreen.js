import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import GradientIcon from '../components/GradientIcon';
import StackHeader from '../components/StackHeader';
import { useAppTheme } from '../hooks/useAppTheme';
import { useNotificationSwipePrefs } from '../hooks/useNotificationSwipePrefs';
import { useTabBarOverlayInset } from '../hooks/useFloatingTabBar';
import { fonts, iconHues, radii, shadow, spacing } from '../theme';

const STATUS_LABELS = {
  granted: 'Allowed',
  denied: 'Blocked',
  undetermined: 'Not asked yet',
};

const SWIPE_OPTIONS = [
  {
    key: 'outlook',
    deleteOnLeft: false,
    title: 'Mark as read on the left',
    subtitle: 'Swipe left for Mark as read, swipe right for Delete.',
    leftIcon: 'check',
    rightIcon: 'trash-can-outline',
  },
  {
    key: 'mail',
    deleteOnLeft: true,
    title: 'Delete on the left',
    subtitle: 'Swipe left for Delete, swipe right for Mark as read: like iOS Mail.',
    leftIcon: 'trash-can-outline',
    rightIcon: 'check',
  },
];

export default function NotificationSettingsScreen({ navigation }) {
  const { colors, typography, effectiveMode } = useAppTheme();
  const hues = iconHues[effectiveMode];
  const overlayInset = useTabBarOverlayInset();
  const styles = useMemo(() => makeStyles(colors, typography), [colors, typography]);
  const [status, setStatus] = useState(null);
  const { deleteOnLeft, setDeleteOnLeft, loaded: swipePrefsLoaded } = useNotificationSwipePrefs();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const Notifications = await import('expo-notifications');
        const result = await Notifications.getPermissionsAsync();
        if (!cancelled) setStatus(result.status);
      } catch {
        if (!cancelled) setStatus('undetermined');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const granted = status === 'granted';

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StackHeader title="Notifications" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: spacing.xxl + overlayInset }]}>
        {/* Same card/statusRow/iconTile pattern as SkyWeatherSettingsScreen's
            "Approximate location" status section — this screen predated that
            convention and never got updated to match. */}
        <View style={styles.card}>
          <View style={styles.statusRow}>
            <View style={[styles.iconTile, { backgroundColor: hexToRgba(hues.amber, 0.18) }]}>
              {status === null ? (
                <ActivityIndicator size="small" color={colors.accent} />
              ) : (
                <GradientIcon name="bell" size={22} hue={hues.amber} />
              )}
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Push notifications</Text>
              <Text style={styles.statusValue}>{status === null ? '' : STATUS_LABELS[status] || status}</Text>
            </View>
          </View>
          <Text style={styles.cardNote}>
            Habit reminders, weekly recaps and other Habituate notifications arrive through push, same as any
            other app.
          </Text>
          {!granted && status !== null ? (
            <Pressable
              style={styles.allowBtn}
              onPress={() => Linking.openSettings()}
              accessibilityRole="button"
              accessibilityLabel="Open notification settings"
            >
              <MaterialCommunityIcons name="cog-outline" size={16} color="#1A1300" />
              <Text style={styles.allowText}>Open notification settings</Text>
            </Pressable>
          ) : null}
        </View>

        <Text style={styles.note}>
          Reminders are set per-habit: open any habit's settings to turn its reminder on or off.
        </Text>

        <View style={[styles.card, styles.cardSpacing]}>
          <Text style={styles.cardTitle}>Notification swipe actions</Text>
          <Text style={styles.cardNote}>
            Choose which way you swipe a notification in the notification center to mark it read or delete it.
          </Text>
          {SWIPE_OPTIONS.map((option) => {
            const selected = swipePrefsLoaded && deleteOnLeft === option.deleteOnLeft;
            return (
              <Pressable
                key={option.key}
                style={[styles.swipeOption, selected && styles.swipeOptionSelected]}
                onPress={() => setDeleteOnLeft(option.deleteOnLeft)}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
              >
                <View style={styles.swipePreview}>
                  <View style={[styles.swipeChip, { backgroundColor: colors.accent }]}>
                    <MaterialCommunityIcons name={option.leftIcon} size={14} color="#FFFFFF" />
                  </View>
                  <MaterialCommunityIcons name="arrow-left-right" size={14} color={colors.textMuted} />
                  <View style={[styles.swipeChip, { backgroundColor: colors.atRisk }]}>
                    <MaterialCommunityIcons name={option.rightIcon} size={14} color="#FFFFFF" />
                  </View>
                </View>
                <View style={styles.rowInfo}>
                  <Text style={styles.rowLabel}>{option.title}</Text>
                  <Text style={styles.rowMeta}>{option.subtitle}</Text>
                </View>
                <MaterialCommunityIcons
                  name={selected ? 'radiobox-marked' : 'radiobox-blank'}
                  size={20}
                  color={selected ? colors.accent : colors.textMuted}
                />
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function hexToRgba(hex, alpha) {
  const n = parseInt(hex.replace('#', ''), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

function makeStyles(colors, typography) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    container: { padding: spacing.lg, paddingBottom: spacing.xxl },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.lg,
      ...shadow,
    },
    cardSpacing: { marginTop: spacing.md },
    statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.md },
    iconTile: {
      width: 44,
      height: 44,
      borderRadius: radii.md,
      alignItems: 'center',
      justifyContent: 'center',
    },
    cardTitle: { ...typography.cardTitle },
    statusValue: { ...typography.meta, marginTop: 2 },
    cardNote: { ...typography.meta, marginBottom: spacing.lg },
    allowBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xs,
      minHeight: 48,
      borderRadius: radii.pill,
      backgroundColor: colors.accent,
    },
    allowText: { fontFamily: fonts.bold, fontSize: 15, color: '#1A1300' },
    note: { ...typography.meta, marginTop: spacing.lg, marginBottom: spacing.md },
    swipeOption: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      borderRadius: radii.lg,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.md,
      marginTop: spacing.md,
      borderWidth: 1.5,
      borderColor: 'transparent',
    },
    swipeOptionSelected: { borderColor: colors.accent },
    swipePreview: { flexDirection: 'row', alignItems: 'center', gap: 4 },
    swipeChip: {
      width: 26,
      height: 26,
      borderRadius: radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    rowInfo: { flex: 1 },
    rowLabel: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textPrimary },
    rowMeta: { ...typography.meta, marginTop: 1 },
  });
}
