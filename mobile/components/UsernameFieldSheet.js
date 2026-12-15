import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ConfirmModal from './ConfirmModal';
import api from '../api/client';
import { useAppTheme } from '../hooks/useAppTheme';
import { useConfirm } from '../hooks/useConfirm';
import { fonts, radii, shadowLg, spacing } from '../theme';

const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
const CHECK_DEBOUNCE_MS = 400;

/**
 * Board 116's username row — same bottom-sheet shape as
 * PersonalInfoFieldSheet, but username needs its own live "Available" check
 * (same debounced api.getUsernameAvailable call ChooseUsernameScreen/the old
 * EditProfileModal already used) and its own save (api.setUsername), so it's
 * a separate component rather than a readOnly-flavored generic one.
 */
export default function UsernameFieldSheet({ visible, onClose, value, onSaved }) {
  const { colors, typography } = useAppTheme();
  const styles = useMemo(() => makeStyles(colors, typography), [colors, typography]);
  const { request, confirm, respond } = useConfirm();

  const [draft, setDraft] = useState(value || '');
  const [status, setStatus] = useState('idle'); // idle | checking | available | taken | invalid
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const debounceRef = useRef(null);

  useEffect(() => {
    if (visible) {
      setDraft(value || '');
      setError('');
    }
  }, [visible, value]);

  const normalized = draft.trim().toLowerCase();
  const dirty = normalized !== (value || '');

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    if (!dirty) {
      setStatus('idle');
      return;
    }
    if (!USERNAME_PATTERN.test(normalized)) {
      setStatus('invalid');
      return;
    }
    setStatus('checking');
    debounceRef.current = setTimeout(async () => {
      try {
        const result = await api.getUsernameAvailable(normalized);
        setStatus(result?.available ? 'available' : 'taken');
      } catch {
        setStatus('idle');
      }
    }, CHECK_DEBOUNCE_MS);
    return () => clearTimeout(debounceRef.current);
  }, [normalized, dirty]);

  const handleRequestClose = async () => {
    if (dirty) {
      const keepEditing = await confirm({
        title: 'Keep your changes?',
        message: "You changed your username but haven't saved it yet.",
        confirmLabel: 'Keep editing',
        cancelLabel: 'Discard changes',
      });
      if (keepEditing) return;
    }
    onClose();
  };

  const handleSave = async () => {
    if (status !== 'available') return;
    setSaving(true);
    setError('');
    try {
      await api.setUsername(normalized);
      onSaved(normalized);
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
          <Text style={styles.title}>Username</Text>
          <Text style={styles.helper}>Friends can find you by this to add you or share a habit.</Text>

          <View style={styles.inputRow}>
            <Text style={styles.atSign}>@</Text>
            <TextInput
              style={styles.input}
              value={draft}
              onChangeText={setDraft}
              placeholder="yourname"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              maxLength={20}
              autoFocus
            />
            {status === 'checking' ? <ActivityIndicator size="small" color={colors.accent} /> : null}
            {status === 'available' ? <MaterialCommunityIcons name="check-circle" size={18} color={colors.safe} /> : null}
            {status === 'taken' || status === 'invalid' ? (
              <MaterialCommunityIcons name="close-circle" size={18} color={colors.atRisk} />
            ) : null}
          </View>
          {status === 'available' ? (
            <Text style={styles.hintSafe}>Available — your old username is free for others to take once you save.</Text>
          ) : status === 'taken' ? (
            <Text style={styles.hintError}>Already taken.</Text>
          ) : status === 'invalid' ? (
            <Text style={styles.hintError}>Letters, numbers, underscore only — 3-20 characters.</Text>
          ) : null}

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          <Pressable
            style={[styles.saveBtn, (status !== 'available' || saving) && styles.saveBtnDisabled]}
            disabled={status !== 'available' || saving}
            onPress={handleSave}
            testID="personal-info-username-save"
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
    inputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: colors.background,
      borderWidth: 1,
      borderColor: colors.accent,
      borderRadius: radii.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm + 2,
    },
    atSign: { fontFamily: fonts.bold, fontSize: 16, color: colors.textMuted },
    input: { flex: 1, fontFamily: fonts.regular, fontSize: 16, color: colors.textPrimary },
    hintSafe: { ...typography.meta, color: colors.safe, marginTop: spacing.sm },
    hintError: { ...typography.meta, color: colors.atRisk, marginTop: spacing.sm },
    errorText: { ...typography.meta, color: colors.atRisk, marginTop: spacing.sm },
    saveBtn: {
      marginTop: spacing.lg,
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
