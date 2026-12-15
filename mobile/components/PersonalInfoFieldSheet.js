import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ConfirmModal from './ConfirmModal';
import { useAppTheme } from '../hooks/useAppTheme';
import { useConfirm } from '../hooks/useConfirm';
import { fonts, radii, shadowLg, spacing } from '../theme';

/**
 * Board 116 (owner-approved via design-review, 2026-12-08): the one-field-
 * per-sheet editor every row in PersonalInfoScreen opens — a bottom sheet
 * (top radius 28), one text field, an optional character count, one primary
 * Save (disabled until the value actually changes), and a plain helper line.
 * Closing with unsaved edits asks "Keep your changes?" via useConfirm, never
 * Alert.alert. Read-only mode (no onSave) just shows body/helper text with no
 * input or Save button, for Age check/Time zone's info rows.
 */
export default function PersonalInfoFieldSheet({
  visible,
  onClose,
  title,
  helper,
  value,
  onSave,
  placeholder,
  maxLength,
  multiline = false,
  readOnly = false,
  readOnlyValue,
}) {
  const { colors, typography } = useAppTheme();
  const styles = useMemo(() => makeStyles(colors, typography), [colors, typography]);
  const { request, confirm, respond } = useConfirm();

  const [draft, setDraft] = useState(value || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (visible) {
      setDraft(value || '');
      setError('');
    }
  }, [visible, value]);

  const dirty = !readOnly && draft !== (value || '');

  const handleRequestClose = async () => {
    if (dirty) {
      const keepEditing = await confirm({
        title: 'Keep your changes?',
        message: "You changed this but haven't saved it yet.",
        confirmLabel: 'Keep editing',
        cancelLabel: 'Discard changes',
      });
      if (keepEditing) return;
    }
    onClose();
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await onSave(draft.trim());
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save — try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={handleRequestClose}>
      {/* 'height' on Android, not 'undefined' — this is a transparent custom
          Modal, which Android doesn't auto-resize the way it does an opaque/
          pageSheet one; confirmed on-device. See ConfirmModal.js's comment. */}
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
      <Pressable style={styles.backdrop} onPress={handleRequestClose}>
        <Pressable style={styles.sheet} onPress={() => {}}>
          <View style={styles.handle} />
          <Text style={styles.title}>{title}</Text>
          {helper ? <Text style={styles.helper}>{helper}</Text> : null}

          {readOnly ? (
            <Text style={styles.readOnlyValue}>{readOnlyValue}</Text>
          ) : (
            <>
              <TextInput
                style={[styles.input, multiline && styles.inputMultiline]}
                value={draft}
                onChangeText={setDraft}
                placeholder={placeholder}
                placeholderTextColor={colors.textMuted}
                maxLength={maxLength}
                multiline={multiline}
                autoFocus
              />
              {maxLength ? (
                <Text style={styles.count}>
                  {draft.length} of {maxLength}
                </Text>
              ) : null}
            </>
          )}

          {error ? <Text style={styles.errorText}>{error}</Text> : null}

          {!readOnly && (
            <Pressable
              style={[styles.saveBtn, (!dirty || saving) && styles.saveBtnDisabled]}
              disabled={!dirty || saving}
              onPress={handleSave}
              testID="personal-info-sheet-save"
              accessibilityRole="button"
              accessibilityLabel="Save"
            >
              {saving ? <ActivityIndicator color="#FFFFFF" size="small" /> : <Text style={styles.saveBtnText}>Save</Text>}
            </Pressable>
          )}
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
    readOnlyValue: { ...typography.body, color: colors.textPrimary },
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
    },
    inputMultiline: { minHeight: 96, textAlignVertical: 'top' },
    count: { ...typography.meta, color: colors.textMuted, textAlign: 'right', marginTop: spacing.xs },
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
