import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import ViewShot from 'react-native-view-shot';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import ShareCard from './ShareCard';
import Toast from './Toast';
import { useAppTheme } from '../hooks/useAppTheme';
import { useAuth } from '../hooks/useAuth';
import { useHabits } from '../hooks/useHabits';
import { useToast } from '../hooks/useToast';
import { hasDailyTarget } from '../utils/cadence';
import api from '../api/client';
import { fonts, radii, spacing } from '../theme';

/**
 * Board 104 (owner-approved 2026-12-04, revised from board 86): a full
 * page, not a bottom sheet — owner direction was that sharing "can take
 * the full page instead of showing a bar that popped up." Still opened
 * the same way everywhere (`visible`/`onClose` props, no navigation
 * change at any of the three call sites) — only the internal layout
 * changed, from a bottom-anchored sheet with a backdrop/handle to a
 * plain full-screen Modal with a back arrow + title, matching how every
 * other full-page Modal in this app already reads as "took over the
 * screen" (LotSheet.js, ArchivedTowersSheet.js).
 *
 * "This tower" vs "My whole skyline", format Square/Story/Clip, a
 * Show-@username switch, preview, Share, Save to photos. Pass `habit` when
 * opened from a specific tower (TowerSheet) — it's preselected but the
 * skyline option is still offered, matching the board's persistent 2-way
 * switch; pass `habit={null}` when opened from Profile's "Share my skyline"
 * row, which preselects the skyline option instead (board 15). The full
 * active-tower list for the skyline option is fetched here via useHabits()
 * rather than requiring every call site to pass it. Clip is shown per the
 * approved board but not wired yet — tapping it surfaces that plainly
 * rather than silently doing nothing.
 *
 * Pass `row` (a FinishedTowerResponse, from FinishedTowerSheet.js) to share a
 * single topped-out segment instead — there's no "This tower"/"My whole
 * skyline" choice to offer here (a finished segment isn't part of either),
 * so the page locks to subject='finished' and hides the switch entirely
 * when `row` is given.
 */
export default function ShareSheet({ visible, onClose, habit, row }) {
  const { colors } = useAppTheme();
  const { user } = useAuth();
  const { habits } = useHabits();
  const { toast, showToast, hideToast } = useToast();
  const styles = useMemo(() => makeStyles(colors), [colors]);

  const towerHabits = useMemo(() => (habits || []).filter(hasDailyTarget), [habits]);
  const [subject, setSubject] = useState(row ? 'finished' : habit ? 'tower' : 'skyline');
  const [format, setFormat] = useState('square');
  const [showUsername, setShowUsername] = useState(true);
  const [username, setUsername] = useState(null);
  const shareCardRef = React.useRef(null);

  useEffect(() => {
    if (!visible) return;
    setSubject(row ? 'finished' : habit ? 'tower' : 'skyline');
    // A finished tower only ever offers Square (no board covers a Story
    // layout for it) — reset away from a Story/Clip pick left over from a
    // previous tower/skyline share.
    if (row) setFormat('square');
  }, [visible, habit, row]);

  useEffect(() => {
    if (!visible) return undefined;
    let cancelled = false;
    api
      .getUserProfile()
      .then((profile) => {
        if (!cancelled) setUsername(profile?.username || null);
      })
      .catch(() => {
        // Username is a nice-to-have on the card (board 86's toggle), not
        // required to share — a failed fetch just means the switch has
        // nothing to show, handled below by hiding it rather than erroring.
      });
    return () => {
      cancelled = true;
    };
  }, [visible]);

  const handleShare = async () => {
    try {
      const base64 = await shareCardRef.current?.capture?.();
      if (!base64) {
        showToast("Couldn't build the share image — try again.", 'error');
        return;
      }
      // A data: URI (the old approach here) isn't a real file — Android's
      // share sheet and apps like WhatsApp/Instagram need an actual
      // content-resolvable file with a real extension/MIME type, not a raw
      // base64 string. Same pattern utils/dataExport.js already established
      // for CSV/JSON export: write to a temp cache file, then hand that
      // file's URI to expo-sharing rather than React Native's own Share
      // module (whose `url` option is unreliable for images on Android).
      const file = new File(Paths.cache, `habituate-share-${Date.now()}.png`);
      if (file.exists) file.delete();
      file.create();
      file.write(base64, { encoding: 'base64' });

      const canShare = await Sharing.isAvailableAsync();
      if (!canShare) {
        throw new Error('Sharing is not available on this device.');
      }
      await Sharing.shareAsync(file.uri, {
        mimeType: 'image/png',
        dialogTitle: subject === 'skyline' ? 'Share your skyline' : 'Share your tower',
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Couldn't share — try again.", 'error');
    }
  };

  if (!row && !habit && !towerHabits.length) return null;

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.page} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={12} style={styles.backBtn} accessibilityRole="button" accessibilityLabel="Back">
            <MaterialCommunityIcons name="arrow-left" size={24} color={colors.textPrimary} />
          </Pressable>
          <Text style={styles.pageTitle}>Share</Text>
          <View style={styles.backBtn} />
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        <Text style={styles.subtitle}>Choose what to share and how.</Text>

        {row ? (
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>{row.habitName}</Text>
              <Text style={styles.rowSubtitle} numberOfLines={1}>
                Finished tower
              </Text>
            </View>
          </View>
        ) : (
          <>
            {habit ? (
              <Pressable
                style={styles.row}
                onPress={() => setSubject('tower')}
                accessibilityRole="radio"
                accessibilityState={{ checked: subject === 'tower' }}
                accessibilityLabel={`This tower: ${habit.name}`}
              >
                <View style={styles.rowText}>
                  <Text style={styles.rowTitle}>{habit.name}</Text>
                  <Text style={styles.rowSubtitle} numberOfLines={1}>
                    {habit.streak ?? habit.currentRun ?? 0} day run
                  </Text>
                </View>
                <View style={[styles.radio, subject === 'tower' ? styles.radioSelected : null]} />
              </Pressable>
            ) : null}

            <Pressable
              style={styles.row}
              onPress={() => setSubject('skyline')}
              accessibilityRole="radio"
              accessibilityState={{ checked: subject === 'skyline' }}
              accessibilityLabel="My whole skyline"
            >
              <View style={styles.rowText}>
                <Text style={styles.rowTitle}>My whole skyline</Text>
                <Text style={styles.rowSubtitle} numberOfLines={1}>
                  {towerHabits.length} tower{towerHabits.length === 1 ? '' : 's'} standing
                </Text>
              </View>
              <View style={[styles.radio, subject === 'skyline' ? styles.radioSelected : null]} />
            </Pressable>
          </>
        )}

        <Text style={styles.sectionLabel}>FORMAT</Text>
        <View style={styles.formatRow}>
          {(row
            ? [{ key: 'square', label: 'Square' }]
            : [
                { key: 'square', label: 'Square' },
                { key: 'story', label: 'Story' },
                { key: 'clip', label: 'Clip' },
              ]
          ).map((f) => (
            <Pressable
              key={f.key}
              onPress={() => {
                if (f.key === 'clip') {
                  showToast('Clips are coming soon.');
                  return;
                }
                setFormat(f.key);
              }}
              style={[styles.formatPill, format === f.key ? styles.formatPillActive : null]}
              accessibilityRole="button"
              accessibilityLabel={f.label}
              accessibilityState={{ selected: format === f.key }}
            >
              <Text style={[styles.formatPillText, format === f.key ? styles.formatPillTextActive : null]}>
                {f.label}
              </Text>
            </Pressable>
          ))}
        </View>

        {username ? (
          <View style={styles.row}>
            <View style={styles.rowText}>
              <Text style={styles.rowTitle}>Show @{username}</Text>
              <Text style={styles.rowSubtitle}>Adds your username to the card.</Text>
            </View>
            <Pressable
              onPress={() => setShowUsername((v) => !v)}
              accessibilityRole="switch"
              accessibilityState={{ checked: showUsername }}
              accessibilityLabel={`Show @${username} on the card`}
              style={[styles.toggle, showUsername ? styles.toggleOn : null]}
            >
              <View style={[styles.toggleThumb, showUsername ? styles.toggleThumbOn : null]} />
            </Pressable>
          </View>
        ) : null}

        <View style={styles.previewWrap}>
          <ViewShot
            ref={shareCardRef}
            options={{
              format: 'png',
              result: 'base64',
              width: 1080,
              height: format === 'story' ? 1920 : 1080,
            }}
          >
            <ShareCard
              subject={subject}
              habit={subject === 'tower' ? habit : null}
              habits={subject === 'skyline' ? towerHabits : null}
              row={subject === 'finished' ? row : null}
              format={format === 'story' ? 'story' : 'square'}
              showUsername={showUsername}
              username={username}
            />
          </ViewShot>
        </View>
        </ScrollView>

        <View style={styles.bottomBar}>
          <Pressable onPress={handleShare} style={styles.shareBtn} accessibilityRole="button" accessibilityLabel="Share">
            <Text style={styles.shareBtnText}>Share</Text>
          </Pressable>
          <Pressable
            onPress={() => showToast('Saving to photos is coming soon.')}
            style={styles.saveLink}
            accessibilityRole="button"
            accessibilityLabel="Save to photos"
          >
            <Text style={styles.saveLinkText}>Save to photos</Text>
          </Pressable>
        </View>
      </SafeAreaView>
      <Toast toast={toast} onHide={hideToast} />
    </Modal>
  );
}

function makeStyles(colors) {
  return StyleSheet.create({
    // Board 104: a full page, not a bottom sheet — back arrow (48 tap
    // area) + "Share" title, no backdrop/handle at all.
    page: { flex: 1, backgroundColor: colors.surface },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing.sm,
    },
    backBtn: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
    pageTitle: { fontFamily: fonts.extraBold, fontSize: 28, lineHeight: 34, color: colors.textPrimary },
    scrollContent: { paddingHorizontal: spacing.lg, paddingBottom: spacing.lg },
    title: { fontFamily: fonts.extraBold, fontSize: 24, color: colors.textPrimary },
    subtitle: { fontFamily: fonts.regular, fontSize: 14, color: colors.textMuted, marginTop: 2, marginBottom: spacing.md },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingVertical: spacing.sm,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: colors.border,
    },
    rowText: { flex: 1, paddingRight: spacing.md },
    rowTitle: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.textPrimary },
    rowSubtitle: { fontFamily: fonts.regular, fontSize: 13, color: colors.textMuted, marginTop: 2 },
    radio: {
      width: 22,
      height: 22,
      borderRadius: 11,
      borderWidth: 2,
      borderColor: colors.border,
    },
    radioSelected: {
      borderWidth: 6,
      borderColor: colors.accent,
      backgroundColor: colors.background,
    },
    sectionLabel: {
      fontFamily: fonts.extraBold,
      fontSize: 11,
      letterSpacing: 1,
      color: colors.textMuted,
      marginTop: spacing.md,
      marginBottom: spacing.sm,
    },
    formatRow: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
    formatPill: {
      flex: 1,
      paddingVertical: spacing.sm,
      borderRadius: radii.pill,
      alignItems: 'center',
      backgroundColor: colors.border,
    },
    formatPillActive: { borderWidth: 2, borderColor: colors.accent, backgroundColor: 'transparent' },
    formatPillText: { fontFamily: fonts.extraBold, fontSize: 15, color: colors.textPrimary },
    formatPillTextActive: { color: colors.accent },
    toggle: {
      width: 48,
      height: 28,
      borderRadius: 14,
      backgroundColor: colors.border,
      justifyContent: 'center',
      paddingHorizontal: 3,
    },
    toggleOn: { backgroundColor: colors.accent },
    toggleThumb: { width: 22, height: 22, borderRadius: 11, backgroundColor: colors.background },
    toggleThumbOn: { alignSelf: 'flex-end' },
    previewWrap: { alignItems: 'center', marginVertical: spacing.md },
    // Board 104: pinned at the bottom of the page (outside the scroll
    // area), Share 54 high, Save to photos a 48 tap area.
    bottomBar: {
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.sm,
      paddingBottom: spacing.sm,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: colors.border,
    },
    shareBtn: {
      minHeight: 54,
      backgroundColor: colors.accent,
      borderRadius: radii.pill,
      alignItems: 'center',
      justifyContent: 'center',
    },
    shareBtnText: { fontFamily: fonts.extraBold, fontSize: 16, color: '#1A1300' },
    saveLink: { minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    saveLinkText: { fontFamily: fonts.semiBold, fontSize: 14, color: colors.textMuted },
  });
}
