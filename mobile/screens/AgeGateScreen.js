import React, { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import DatePicker from '../components/DatePicker';
import GradientIcon from '../components/GradientIcon';
import api from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { useAppTheme } from '../hooks/useAppTheme';
import { fonts, iconHues, radii, spacing } from '../theme';

/**
 * A mandatory, blocking gate shown by App.js whenever the signed-in user
 * hasn't passed the one-time 16+ age check yet (board 116, 2026-12-08) —
 * every account, new or pre-existing, goes through this once, the same
 * "block until done" shape ChooseUsernameScreen already uses. A passing
 * result calls onDone(); a failing one shows a permanent blocked state in
 * place (owner decision: block outright, not a soft warning) with sign out
 * as the only way out — no retry loop to guess a different date past it.
 */
export default function AgeGateScreen({ onDone }) {
  const { colors, typography, effectiveMode } = useAppTheme();
  const hues = iconHues[effectiveMode];
  const styles = useMemo(() => makeStyles(colors, typography), [colors, typography]);
  const { signOut } = useAuth();

  const [dateOfBirth, setDateOfBirth] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [blocked, setBlocked] = useState(false);

  const handleSubmit = async () => {
    if (!dateOfBirth) return;
    setSubmitting(true);
    setError('');
    try {
      const result = await api.submitAgeGate(dateOfBirth);
      if (result?.eligible) {
        onDone();
      } else {
        setBlocked(true);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong — try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (blocked) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.iconBadge}>
            <GradientIcon name="account-off" size={28} hue={hues.rose} />
          </View>
          <Text style={styles.title}>You must be 16 or older</Text>
          <Text style={styles.subtitle}>
            Habituate isn't available for accounts under 16. This device can't continue with the date you entered.
          </Text>
          <Pressable style={styles.signOutButton} onPress={signOut}>
            <Text style={styles.signOutText}>Sign out</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.scroll}>
        <View style={styles.iconBadge}>
          <GradientIcon name="calendar" size={28} hue={hues.blue} />
        </View>
        <Text style={styles.title}>Confirm your age</Text>
        <Text style={styles.subtitle}>
          Habituate is for ages 16 and up. This is asked once and isn't shown anywhere else in the app.
        </Text>

        <DatePicker value={dateOfBirth} onChange={setDateOfBirth} placeholder="Your date of birth" maximumDate={new Date()} />

        {error ? <Text style={styles.errorText}>{error}</Text> : null}

        <Pressable
          style={[styles.primaryButton, !dateOfBirth && styles.primaryButtonDisabled]}
          disabled={!dateOfBirth || submitting}
          onPress={handleSubmit}
        >
          {submitting ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.primaryButtonText}>Continue</Text>}
        </Pressable>

        <Pressable style={styles.signOutButton} onPress={signOut}>
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

function makeStyles(colors, typography) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    scroll: { flexGrow: 1, padding: spacing.xl, justifyContent: 'center' },
    iconBadge: {
      width: 56,
      height: 56,
      borderRadius: radii.pill,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
      alignSelf: 'center',
      marginBottom: spacing.lg,
    },
    title: { ...typography.screenTitle, textAlign: 'center', marginBottom: spacing.sm },
    subtitle: { ...typography.body, color: colors.textSecondary, textAlign: 'center', marginBottom: spacing.xl },
    errorText: { ...typography.meta, color: colors.atRisk, marginBottom: spacing.md },
    primaryButton: {
      backgroundColor: colors.accent,
      borderRadius: radii.pill,
      paddingVertical: spacing.sm + 4,
      alignItems: 'center',
    },
    primaryButtonDisabled: { opacity: 0.5 },
    primaryButtonText: { color: '#FFFFFF', fontFamily: fonts.bold, fontSize: 15 },
    signOutButton: { alignItems: 'center', marginTop: spacing.lg },
    signOutText: { ...typography.meta, color: colors.textSecondary },
  });
}
