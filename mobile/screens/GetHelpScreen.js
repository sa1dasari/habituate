import React, { useMemo } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import StackHeader from '../components/StackHeader';
import Toast from '../components/Toast';
import { useAppTheme } from '../hooks/useAppTheme';
import { useToast } from '../hooks/useToast';
import { useTabBarOverlayInset } from '../hooks/useFloatingTabBar';
import { useEntitlement } from '../hooks/useEntitlement';
import { FREE_SHIELD_BANK_LIMIT } from '../utils/entitlements';
import { fonts, radii, shadow, spacing } from '../theme';

// This FAQ used to describe Shared Habit groups' streak freeze — a
// Community-only mechanic, hidden behind COMMUNITY_ENABLED for v1, so a
// reader had no way to ever see the feature being explained. Replaced with
// the real v1 mechanic (personal Shield Days), matching
// ProtectionInfoModal.js's own already-approved copy.
function faqs(shieldBankLimit) {
  return [
    {
      question: 'How do Shield Days work?',
      answer: `Every time a habit's streak crosses a multiple of 7 days, you earn one Shield Day — banked up to ${shieldBankLimit} at a time. If you miss a day and have one banked, it's spent automatically overnight to protect that habit's streak — no action needed.`,
    },
    {
      question: 'Can I undo a check-in?',
      answer: 'Yes — tap the check-in again, or use the calendar view on a habit to remove a specific day.',
    },
    {
      question: 'How do I get my data out?',
      answer: 'Account Settings → Privacy has JSON and CSV export buttons for all your habits, check-ins, and goals.',
    },
    {
      question: 'Ask Habituate gave me a suggestion — what happens if I confirm it?',
      answer: 'Only the exact change shown in the card is applied, and only once you tap Confirm — nothing changes automatically.',
    },
  ];
}

// A real inbox the user checks — swap for a dedicated support address before store submission.
const SUPPORT_EMAIL = 'sawandasari2@gmail.com';

export default function GetHelpScreen({ navigation }) {
  const { colors, typography } = useAppTheme();
  const overlayInset = useTabBarOverlayInset();
  const styles = useMemo(() => makeStyles(colors, typography), [colors, typography]);
  const { toast, showToast, hideToast } = useToast();
  const { isPro } = useEntitlement();
  const FAQS = useMemo(() => faqs(isPro ? 'unlimited' : FREE_SHIELD_BANK_LIMIT), [isPro]);

  const handleContact = () => {
    Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=Habituate%20help`).catch(() => {
      showToast(`Couldn't open email — reach us directly at ${SUPPORT_EMAIL}.`, 'error');
    });
  };

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StackHeader title="Get Help" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.container, { paddingBottom: spacing.xxl + overlayInset }]}>
        <View style={styles.card}>
          {FAQS.map((faq, index) => (
            <View key={faq.question} style={[styles.faqRow, index === FAQS.length - 1 && styles.faqRowLast]}>
              <Text style={styles.question}>{faq.question}</Text>
              <Text style={styles.answer}>{faq.answer}</Text>
            </View>
          ))}
        </View>

        <Pressable style={styles.secondaryButton} onPress={handleContact}>
          <MaterialCommunityIcons name="email-outline" size={16} color={colors.textSecondary} />
          <Text style={styles.secondaryButtonText}>Contact us</Text>
        </Pressable>
      </ScrollView>
      <Toast toast={toast} onHide={hideToast} />
    </SafeAreaView>
  );
}

function makeStyles(colors, typography) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    container: { padding: spacing.lg, paddingBottom: spacing.xxl },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.lg,
      marginBottom: spacing.lg,
      ...shadow,
    },
    faqRow: { marginBottom: spacing.lg },
    faqRowLast: { marginBottom: 0 },
    question: { fontFamily: fonts.bold, fontSize: 14, color: colors.textPrimary, marginBottom: spacing.xs },
    answer: { ...typography.body, color: colors.textSecondary },
    secondaryButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.xs,
      backgroundColor: colors.surface,
      borderRadius: radii.pill,
      paddingVertical: spacing.sm + 2,
      ...shadow,
    },
    secondaryButtonText: { fontFamily: fonts.bold, fontSize: 13, color: colors.textSecondary },
  });
}
