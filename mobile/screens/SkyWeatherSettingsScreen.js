import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import GradientIcon from '../components/GradientIcon';
import * as Location from 'expo-location';
import StackHeader from '../components/StackHeader';
import SkyOptionSwatch from '../components/SkyOptionSwatch';
import { useAppTheme } from '../hooks/useAppTheme';
import { useTabBarOverlayInset } from '../hooks/useFloatingTabBar';
import { useSkyOverride } from '../hooks/useSkyOverride';
import { fonts, iconHues, radii, shadow, skylineUI, spacing } from '../theme';

// Board 110, owner-approved 2026-12-04. Display order (not SKY_KINDS' own
// order, which has dawn/day/overcast/rain/snow/night).
const SKY_OPTIONS = [
  { kind: 'dawn', label: 'Dawn' },
  { kind: 'day', label: 'Day' },
  { kind: 'overcast', label: 'Overcast' },
  { kind: 'rain', label: 'Rain' },
  { kind: 'snow', label: 'Snow' },
  { kind: 'night', label: 'Night' },
];

/**
 * New for board 15's "Sky and weather" Profile row — SKYLINE.md section 14
 * item 2/5 never had a dedicated screen; the only location UI before this was
 * the one-time LocationPermissionModal explainer fired from SkylineScreen
 * after the first floor. Status is read live from expo-location on every
 * focus (not cached in useWeatherSky, which only tracks whether the one-time
 * prompt banner has been shown/skipped, a different concern). Once denied,
 * iOS/Android won't let the app re-prompt — Linking.openSettings() is the
 * only way back, same convention every OS uses for a blocked permission.
 *
 * Board 110 (owner-approved 2026-12-04): a new "Your sky" card above the
 * location card — Automatic or one of SKY_KINDS, overriding the real
 * time/weather computation everywhere it's read (Skyline tab, Weekly &
 * Monthly tab, share cards — see useSkyOverride.js).
 */
export default function SkyWeatherSettingsScreen({ navigation }) {
  const { colors, typography, effectiveMode } = useAppTheme();
  const ui = skylineUI[effectiveMode];
  const hues = iconHues[effectiveMode];
  const styles = useMemo(() => makeStyles(colors, typography, ui), [colors, typography, ui]);
  const overlayInset = useTabBarOverlayInset();
  const { skyOverride, setSkyOverride } = useSkyOverride();
  const [status, setStatus] = useState(null); // Location.PermissionStatus | null while checking

  const checkStatus = useCallback(() => {
    Location.getForegroundPermissionsAsync()
      .then(({ status: s }) => setStatus(s))
      .catch(() => setStatus(Location.PermissionStatus.UNDETERMINED));
  }, []);

  // Re-check on every focus, not just mount — covers the user granting or
  // revoking location in OS Settings and coming straight back to this screen.
  useFocusEffect(
    useCallback(() => {
      checkStatus();
    }, [checkStatus]),
  );

  const granted = status === Location.PermissionStatus.GRANTED;
  const denied = status === Location.PermissionStatus.DENIED;

  const handleAllow = async () => {
    const { status: s, canAskAgain } = await Location.requestForegroundPermissionsAsync();
    if (s === Location.PermissionStatus.GRANTED || !canAskAgain) {
      setStatus(s);
    }
    if (s !== Location.PermissionStatus.GRANTED && !canAskAgain) {
      // Already denied once — the OS won't show its own dialog again.
      Linking.openSettings().catch(() => {});
    }
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StackHeader title="Sky and weather" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: spacing.xxl + overlayInset }]}>
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Your sky</Text>
          <Text style={styles.cardNote}>
            Choose a sky for your skyline, or let it follow the time of day and the weather.
          </Text>

          <Pressable
            onPress={() => setSkyOverride(null)}
            style={[styles.autoRow, skyOverride == null ? styles.optionSelected : styles.optionUnselected]}
            accessibilityRole="radio"
            accessibilityState={{ checked: skyOverride == null }}
            accessibilityLabel="Sky: Automatic"
            testID="sky-option-automatic"
          >
            <View style={[styles.radio, skyOverride == null && styles.radioSelected]} />
            <View style={{ flex: 1 }}>
              <Text style={styles.autoRowLabel}>Automatic</Text>
              <Text style={styles.autoRowSub}>Follows the time of day and the weather</Text>
            </View>
          </Pressable>

          <View style={styles.grid}>
            {SKY_OPTIONS.map((option) => {
              const selected = skyOverride === option.kind;
              return (
                <Pressable
                  key={option.kind}
                  onPress={() => setSkyOverride(option.kind)}
                  style={[styles.tile, selected ? styles.optionSelected : styles.optionUnselected]}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={`Sky: ${option.label}${selected ? ', selected' : ''}`}
                  testID={`sky-option-${option.kind}`}
                >
                  <SkyOptionSwatch kind={option.kind} mode={effectiveMode} />
                  <Text style={styles.tileLabel}>{option.label}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.cardFootnote}>
            {skyOverride == null
              ? 'Weather shows only if you allow approximate location below.'
              : 'This sky stays until you choose Automatic. It also appears on your share cards.'}
          </Text>
        </View>

        <View style={[styles.card, styles.cardSpacing]}>
          <View style={styles.statusRow}>
            <View style={[styles.iconTile, { backgroundColor: 'rgba(124,196,245,0.18)' }]}>
              <GradientIcon name="weather-partly-cloudy" size={22} hue={hues.blue} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>Approximate location</Text>
              <Text style={styles.statusValue}>{granted ? 'On' : 'Off'}</Text>
            </View>
          </View>
          <Text style={styles.cardNote}>
            With your approximate location, your skyline's sky can show real clouds, rain or snow — not
            just the clock. It's never shown precisely, never shared, and stays on this device. Without
            it, the sky still follows the time of day.
          </Text>
          {!granted ? (
            <Pressable
              style={styles.allowBtn}
              onPress={handleAllow}
              accessibilityRole="button"
              accessibilityLabel={denied ? 'Open Settings to allow location' : 'Allow location'}
            >
              <Text style={styles.allowText}>{denied ? 'Open Settings' : 'Allow location'}</Text>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(colors, typography, ui) {
  // Board 110's exact selected/unselected fills — not theme.js tokens (same
  // pattern as PaywallSheet.js's own board-106 amber pair).
  const selectedFill = ui === skylineUI.light ? '#FBEBD3' : '#2B2717';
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
    cardFootnote: { ...typography.meta, marginTop: spacing.md },
    allowBtn: {
      minHeight: 48,
      borderRadius: radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.accent,
    },
    allowText: { fontFamily: fonts.bold, fontSize: 15, color: '#1A1300' },
    optionSelected: { borderWidth: 1.5, borderColor: ui.amber, backgroundColor: selectedFill },
    optionUnselected: { borderWidth: 1.5, borderColor: 'transparent', backgroundColor: ui.surfaceHigh },
    autoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
      minHeight: 64,
      borderRadius: radii.lg,
      paddingHorizontal: 14,
    },
    radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: colors.border },
    radioSelected: { borderWidth: 7, borderColor: ui.amber },
    autoRowLabel: { fontFamily: fonts.bold, fontSize: 16, color: colors.textPrimary },
    autoRowSub: { ...typography.meta, marginTop: 1 },
    grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.md },
    tile: { flexBasis: '31%', flexGrow: 0, borderRadius: 14, padding: spacing.sm, alignItems: 'center' },
    tileLabel: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textPrimary, marginTop: spacing.xs },
  });
}
