import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import ConfirmModal from './ConfirmModal';
import PasswordInput from './PasswordInput';
import { useAppTheme } from '../hooks/useAppTheme';
import { useConfirm } from '../hooks/useConfirm';
import { fonts, radii, shadowLg, spacing } from '../theme';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * The "password" row's own sheet on LoginSecurityScreen — same bottom-sheet
 * shape as PersonalInfoFieldSheet/UsernameFieldSheet, but linking a password
 * needs two fields and its own validation, so it's a separate component
 * rather than a readOnly-flavored generic one (same reasoning as
 * UsernameFieldSheet's own doc comment). Only ever shown when the account
 * has no password linked yet (a Google/Facebook/Apple-only sign-in) — once
 * linked, LoginSecurityScreen's row just shows "Linked" with no action.
 */
export default function SetPasswordFieldSheet({ visible, onClose, onSave, defaultEmail }) {
  const { colors, typography } = useAppTheme();
  const styles = useMemo(() => makeStyles(colors, typography), [colors, typography]);
  const { request, confirm, respond } = useConfirm();

  const [email, setEmail] = useState(defaultEmail || '');
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setEmail(defaultEmail || '');
      setPassword('');
      setError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Still counts as "dirty" (needs the discard-changes prompt on close) only
  // once the user has actually typed a password — a prefilled, untouched
  // email alone isn't a real edit worth confirming before discarding.
  const dirty = password.length > 0 || email !== (defaultEmail || '');
  const canSave = EMAIL_PATTERN.test(email.trim()) && password.length >= 6;

  const handleRequestClose = async () => {
    if (dirty) {
      const keepEditing = await confirm({
        title: 'Keep your changes?',
        message: "You started setting a password but haven't saved it yet.",
        confirmLabel: 'Keep editing',
        cancelLabel: 'Discard changes',
      });
      if (keepEditing) return;
    }
    onClose();
  };

  const handleSave = async () => {
    if (!canSave) return;
    setSaving(true);
    setError('');
    try {
      await onSave(email.trim(), password);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save — try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleRequestClose}>
      {/* 'height' on Android, not 'undefined' — transparent custom Modal,
          not auto-resized by Android the way an opaque/pageSheet one is;
          confirmed on-device. See ConfirmModal.js's comment. */}
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Pressable style={styles.backdrop} onPress={handleRequestClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <Text style={styles.title}>Email and password</Text>
          <Text style={styles.helper}>
            Add a password so you can also sign in with an email, not just the account you used to sign up.
          </Text>

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            returnKeyType="next"
            placeholder="you@example.com"
            placeholderTextColor={colors.textMuted}
            autoFocus
          />

          <Text style={styles.label}>Password</Text>
          <PasswordInput
            key={visible}
            style={styles.input}
            value={password}
            onChangeText={setPassword}
            returnKeyType="done"
            onSubmitEditing={handleSave}
            placeholder="At least 6 characters"
            placeholderTextColor={colors.textMuted}
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            style={[styles.saveBtn, (!canSave || saving) && styles.saveBtnDisabled]}
            disabled={!canSave || saving}
            onPress={handleSave}
            testID="login-security-set-password-save"
            accessibilityRole="button"
            accessibilityLabel="Save"
          >
            {saving ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.saveBtnText}>Save</Text>}
          </Pressable>
        </Pressable>
      </Pressable>
      </KeyboardAvoidingView>
      <ConfirmModal request={request} onRespond={respond} />
    </Modal>
  );
}

function makeStyles(colors, typography) {
  return StyleSheet.create({
    flex: { flex: 1 },
    backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(8, 10, 16, 0.5)' },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: 28,
      borderTopRightRadius: 28,
      padding: spacing.lg,
      paddingBottom: spacing.xl,
      ...shadowLg,
    },
    handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border, marginBottom: spacing.md },
    title: { ...typography.screenTitle, marginBottom: spacing.xs },
    helper: { ...typography.body, color: colors.textSecondary, marginBottom: spacing.md },
    label: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textSecondary, marginBottom: spacing.xs },
    input: {
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.accent,
      borderRadius: radii.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
      fontSize: 16,
      color: colors.textPrimary,
      fontFamily: fonts.regular,
      marginBottom: spacing.md,
    },
    errorText: { ...typography.meta, color: colors.atRisk, marginTop: -spacing.xs, marginBottom: spacing.sm },
    saveBtn: {
      marginTop: spacing.xs,
      minHeight: 54,
      backgroundColor: colors.accent,
      borderRadius: radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    saveBtnDisabled: { opacity: 0.5 },
    saveBtnText: { fontFamily: fonts.bold, fontSize: 16, color: '#FFFFFF' },
  });
}
