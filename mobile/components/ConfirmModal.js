import React, { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import GradientIcon from './GradientIcon';
import { useAppTheme } from '../hooks/useAppTheme';
import { fonts, iconHues, radii, shadowLg, spacing } from '../theme';

/**
 * Replaces Alert.alert's destructive-confirmation pattern (title, message,
 * Cancel + a destructive/primary action) with this app's own visual
 * language instead of the OS's native dialog — see Toast.js's comment for
 * why that matters (same reasoning, for the blocking-choice case instead of
 * the ephemeral-notice case).
 *
 * Pair with useConfirm(): `const ok = await confirm({ title, message,
 * confirmLabel, destructive });` then render
 * `<ConfirmModal request={request} onRespond={respond} />` once nearby.
 *
 * An optional `confirmPhrase` (e.g. 'DELETE') adds a type-to-confirm field
 * (Danger zone's reset/delete actions) — reuses the same bordered TextInput
 * style already established in PersonalInfoFieldSheet/UsernameFieldSheet/
 * SetPasswordFieldSheet rather than inventing a new input look. The confirm
 * button stays disabled until the typed text matches, case-insensitively.
 */
export default function ConfirmModal({ request, onRespond }) {
  const { colors, typography, effectiveMode } = useAppTheme();
  const hues = iconHues[effectiveMode];
  const styles = useMemo(() => makeStyles(colors, typography), [colors, typography]);
  const [typed, setTyped] = useState('');

  // Keyed off `request` itself (a fresh object per confirm() call), not just
  // visibility — otherwise a second type-to-confirm dialog could open
  // pre-satisfied with whatever was typed into the previous one.
  useEffect(() => {
    setTyped('');
  }, [request]);

  const phraseRequired = !!request?.confirmPhrase;
  const phraseMatches = !phraseRequired || typed.trim().toUpperCase() === request.confirmPhrase.toUpperCase();

  return (
    <Modal visible={!!request} transparent animationType="fade" onRequestClose={() => onRespond(false)}>
      {/* 'height', not the usual 'undefined', on Android — this is a
          transparent custom Modal (its own translucent Window), not a
          presentationStyle="pageSheet" one. Android's native adjustResize
          only auto-shrinks a pageSheet/opaque Dialog's window; a transparent
          one needs KeyboardAvoidingView to do the work explicitly, same as
          iOS — confirmed on-device, 'undefined' silently did nothing here. */}
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Pressable style={styles.backdrop} onPress={() => onRespond(false)}>
        <Pressable style={styles.card} onPress={() => {}}>
          {request?.destructive ? (
            <View style={[styles.iconTile, { backgroundColor: colors.atRiskSoft }]}>
              <GradientIcon name="alert" size={22} hue={hues.amber} />
            </View>
          ) : null}
          <Text style={styles.title}>{request?.title}</Text>
          {request?.message ? <Text style={styles.message}>{request.message}</Text> : null}

          {phraseRequired ? (
            <>
              <Text style={styles.phraseHint}>
                Type <Text style={styles.phraseHintStrong}>{request.confirmPhrase}</Text> to confirm
              </Text>
              <TextInput
                style={styles.phraseInput}
                value={typed}
                onChangeText={setTyped}
                autoCapitalize="characters"
                autoCorrect={false}
                placeholder={request.confirmPhrase}
                placeholderTextColor={colors.textMuted}
                testID="confirm-modal-phrase-input"
              />
            </>
          ) : null}

          <View style={styles.buttonRow}>
            <Pressable style={styles.cancelBtn} onPress={() => onRespond(false)}>
              <Text style={styles.cancelText}>{request?.cancelLabel || 'Cancel'}</Text>
            </Pressable>
            <Pressable
              style={[
                styles.confirmBtn,
                { backgroundColor: request?.destructive ? colors.atRisk : colors.accent },
                !phraseMatches && styles.confirmBtnDisabled,
              ]}
              disabled={!phraseMatches}
              onPress={() => onRespond(true)}
            >
              <Text style={styles.confirmText}>{request?.confirmLabel || 'OK'}</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
      </KeyboardAvoidingView>
    </Modal>
  );
}

function makeStyles(colors, typography) {
  return StyleSheet.create({
    flex: { flex: 1 },
    backdrop: {
      flex: 1,
      backgroundColor: 'rgba(8, 10, 16, 0.5)',
      alignItems: 'center',
      justifyContent: 'center',
      padding: spacing.xl,
    },
    card: {
      width: '100%',
      maxWidth: 360,
      backgroundColor: colors.surface,
      borderRadius: radii.lg,
      padding: spacing.lg,
      alignItems: 'center',
      ...shadowLg,
    },
    iconTile: {
      width: 44,
      height: 44,
      borderRadius: radii.md,
      alignItems: 'center',
      justifyContent: 'center',
      marginBottom: spacing.sm,
    },
    title: {
      ...typography.cardTitle,
      textAlign: 'center',
      marginBottom: spacing.xs,
    },
    message: {
      ...typography.body,
      color: colors.textSecondary,
      textAlign: 'center',
      marginBottom: spacing.lg,
    },
    phraseHint: {
      ...typography.meta,
      color: colors.textSecondary,
      textAlign: 'center',
      marginBottom: spacing.sm,
    },
    phraseHintStrong: { fontFamily: fonts.bold, color: colors.textPrimary },
    phraseInput: {
      width: '100%',
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.accent,
      borderRadius: radii.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
      fontSize: 16,
      color: colors.textPrimary,
      fontFamily: fonts.regular,
      marginBottom: spacing.lg,
      textAlign: 'center',
    },
    buttonRow: { flexDirection: 'row', gap: spacing.sm, width: '100%' },
    cancelBtn: {
      flex: 1,
      paddingVertical: spacing.sm + 2,
      borderRadius: radii.pill,
      alignItems: 'center',
      backgroundColor: colors.background,
    },
    cancelText: { fontFamily: fonts.bold, fontSize: 14, color: colors.textSecondary },
    confirmBtn: {
      flex: 1,
      paddingVertical: spacing.sm + 2,
      borderRadius: radii.pill,
      alignItems: 'center',
    },
    confirmBtnDisabled: { opacity: 0.5 },
    confirmText: { fontFamily: fonts.bold, fontSize: 14, color: '#FFFFFF' },
  });
}
