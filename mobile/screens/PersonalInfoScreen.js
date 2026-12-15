import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as FileSystem from 'expo-file-system/legacy';
import { ref, getDownloadURL } from 'firebase/storage';
import StackHeader from '../components/StackHeader';
import AvatarImage from '../components/AvatarImage';
import PersonalInfoFieldSheet from '../components/PersonalInfoFieldSheet';
import UsernameFieldSheet from '../components/UsernameFieldSheet';
import Toast from '../components/Toast';
import { auth, storage } from '../firebase';
import api from '../api/client';
import { useAppTheme } from '../hooks/useAppTheme';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { useTabBarOverlayInset } from '../hooks/useFloatingTabBar';
import { fonts, radii, shadow, spacing } from '../theme';

const BIO_MAX_LENGTH = 120;

/**
 * Board 116 (owner-approved via design-review, 2026-12-08): replaces the old
 * EditProfileModal's single long form. No page-level Save — every row opens
 * its own PersonalInfoFieldSheet (or UsernameFieldSheet) with one field and
 * its own Save. phoneNumber/address/gender/editable date of birth are gone
 * entirely (data-minimisation pass) — Age check is read-only, set once via
 * the age-gate screen; time zone comes from the device, not user input.
 */
export default function PersonalInfoScreen({ navigation }) {
  const { colors, typography } = useAppTheme();
  const overlayInset = useTabBarOverlayInset();
  const styles = useMemo(() => makeStyles(colors, typography), [colors, typography]);
  const { user, updateDisplayName, updatePhotoURL } = useAuth();
  const { toast, showToast, hideToast } = useToast();

  const [photoURL, setPhotoURL] = useState(user?.photoURL || null);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [openSheet, setOpenSheet] = useState(null); // 'name' | 'username' | 'pronouns' | 'bio' | 'age' | 'timezone' | null

  useEffect(() => {
    let cancelled = false;
    api
      .getUserProfile()
      .then((p) => {
        if (!cancelled) setProfile(p);
      })
      .catch(() => {
        if (!cancelled) showToast("Couldn't load your profile — try again.", 'error');
      })
      .finally(() => {
        if (!cancelled) setLoadingProfile(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const deviceTimeZone = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone;
    } catch {
      return null;
    }
  }, []);

  // Same live-status pattern as SkyWeatherSettingsScreen.js (not cached
  // anywhere) — re-checked on every focus so coming back from that screen,
  // or from the OS Settings app after granting/revoking there, stays current.
  const [locationStatus, setLocationStatus] = useState(null);
  useFocusEffect(
    useCallback(() => {
      Location.getForegroundPermissionsAsync()
        .then(({ status: s }) => setLocationStatus(s))
        .catch(() => setLocationStatus(Location.PermissionStatus.UNDETERMINED));
    }, []),
  );
  const locationGranted = locationStatus === Location.PermissionStatus.GRANTED;

  const handlePickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      showToast('Allow photo access to set a profile picture.', 'info');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled || !result.assets?.[0]?.uri) return;

    setUploadingPhoto(true);
    try {
      const context = ImageManipulator.manipulate(result.assets[0].uri);
      const renderedImage = await context.renderAsync();
      const jpeg = await renderedImage.saveAsync({ format: SaveFormat.JPEG, compress: 0.8 });

      const objectPath = `profile-photos/${user.uid}.jpg`;
      const bucket = storage.app.options.storageBucket;
      const idToken = await auth.currentUser.getIdToken();
      const uploadUrl = `https://firebasestorage.googleapis.com/v0/b/${bucket}/o?uploadType=media&name=${encodeURIComponent(objectPath)}`;
      const uploadResult = await FileSystem.uploadAsync(uploadUrl, jpeg.uri, {
        httpMethod: 'POST',
        uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
        headers: { Authorization: `Bearer ${idToken}`, 'Content-Type': 'image/jpeg' },
      });
      if (uploadResult.status < 200 || uploadResult.status >= 300) {
        throw new Error(`Upload failed (${uploadResult.status})`);
      }
      const downloadUrl = await getDownloadURL(ref(storage, objectPath));
      await updatePhotoURL(downloadUrl);
      setPhotoURL(downloadUrl);
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Couldn't upload photo — something went wrong.", 'error');
    } finally {
      setUploadingPhoto(false);
    }
  };

  const saveProfileFields = async (changes) => {
    const next = { pronouns: profile?.pronouns || '', bio: profile?.bio || '', ...changes };
    const updated = await api.updateUserProfile({ pronouns: next.pronouns, bio: next.bio });
    setProfile(updated);
  };

  if (loadingProfile) {
    return (
      <SafeAreaView style={styles.safeArea} edges={['top']}>
        <StackHeader title="Personal info" onBack={() => navigation.goBack()} />
        <View style={styles.loading}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <StackHeader title="Personal info" onBack={() => navigation.goBack()} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: spacing.xxl + overlayInset }]}>
        <View style={styles.photoSection}>
          <Pressable
            style={styles.photoWrap}
            onPress={handlePickPhoto}
            disabled={uploadingPhoto}
            accessibilityRole="button"
            accessibilityLabel="Change profile photo"
          >
            <AvatarImage uri={photoURL} name={user?.displayName} size={96} fontSize={28} />
            {uploadingPhoto ? (
              <View style={styles.photoOverlay}>
                <ActivityIndicator size="small" color="#FFFFFF" />
              </View>
            ) : null}
          </Pressable>
          <Pressable onPress={handlePickPhoto} disabled={uploadingPhoto} hitSlop={8}>
            <Text style={styles.changePhoto}>Change photo</Text>
          </Pressable>
          <Text style={styles.displayName}>{user?.displayName || 'Your name'}</Text>
          {profile?.username ? <Text style={styles.usernameLine}>@{profile.username}</Text> : null}
        </View>

        <Text style={styles.sectionLabel}>ON YOUR PROFILE</Text>
        <Text style={styles.sectionHelper}>What friends see. Privacy settings choose who can see your profile.</Text>
        <View style={styles.card}>
          <Row label="Display name" value={user?.displayName} onPress={() => setOpenSheet('name')} first />
          <Row label="Username" value={profile?.username ? `@${profile.username}` : null} onPress={() => setOpenSheet('username')} />
          <Row label="Pronouns" value={profile?.pronouns} onPress={() => setOpenSheet('pronouns')} />
          <Row label="Bio" value={profile?.bio} onPress={() => setOpenSheet('bio')} last />
        </View>

        <Text style={styles.sectionLabel}>JUST FOR YOU</Text>
        <Text style={styles.sectionHelper}>Only you can see these.</Text>
        <View style={styles.card}>
          <Row label="Age check" value="Confirmed" onPress={() => setOpenSheet('age')} first />
          <Row label="Time zone" value="Automatic" onPress={() => setOpenSheet('timezone')} />
          <Row
            label="Location access"
            value={locationGranted ? 'On' : 'Off'}
            onPress={() => navigation.navigate('SkyWeatherSettings')}
            last
          />
        </View>

        <Text style={styles.sectionLabel}>ACCOUNT</Text>
        <View style={styles.card}>
          <Row label="Login and security" onPress={() => navigation.navigate('LoginSecurity')} first />
          <Row label="Privacy" onPress={() => navigation.navigate('Privacy')} last />
        </View>
      </ScrollView>

      <PersonalInfoFieldSheet
        visible={openSheet === 'name'}
        onClose={() => setOpenSheet(null)}
        title="Display name"
        value={user?.displayName || ''}
        placeholder="Your name"
        onSave={async (newValue) => {
          if (!newValue) throw new Error('Enter a display name first.');
          await updateDisplayName(newValue);
        }}
      />
      <UsernameFieldSheet
        visible={openSheet === 'username'}
        onClose={() => setOpenSheet(null)}
        value={profile?.username || ''}
        onSaved={(newUsername) => setProfile((p) => ({ ...p, username: newUsername }))}
      />
      <PersonalInfoFieldSheet
        visible={openSheet === 'pronouns'}
        onClose={() => setOpenSheet(null)}
        title="Pronouns"
        helper="Optional. Friends see this on your profile."
        value={profile?.pronouns || ''}
        placeholder="e.g. she/her, he/him, they/them"
        onSave={(newValue) => saveProfileFields({ pronouns: newValue })}
      />
      <PersonalInfoFieldSheet
        visible={openSheet === 'bio'}
        onClose={() => setOpenSheet(null)}
        title="Bio"
        helper="Optional. Friends see this on your profile."
        value={profile?.bio || ''}
        placeholder="Say something about your habits."
        maxLength={BIO_MAX_LENGTH}
        multiline
        onSave={(newValue) => saveProfileFields({ bio: newValue })}
      />
      <PersonalInfoFieldSheet
        visible={openSheet === 'age'}
        onClose={() => setOpenSheet(null)}
        title="Age check"
        readOnly
        readOnlyValue="Confirmed once, when you first set up your account. Can't be changed here."
      />
      <PersonalInfoFieldSheet
        visible={openSheet === 'timezone'}
        onClose={() => setOpenSheet(null)}
        title="Time zone"
        readOnly
        readOnlyValue={
          deviceTimeZone
            ? `Automatic — currently ${deviceTimeZone}, based on your device. This decides which day your check-ins count toward.`
            : 'Automatic — based on your device. This decides which day your check-ins count toward.'
        }
      />
      <Toast toast={toast} onHide={hideToast} />
    </SafeAreaView>
  );
}

/**
 * Empty optional rows read "Add" in amber (board 116) — never "Missing"/"Required".
 * Reads the theme itself (useAppTheme()) rather than taking colors as a prop — the
 * label text had no color at all before this fix (rowStyles.label set none), which
 * defaults to RN's platform black and was unreadable in dark mode; only some call
 * sites were even passing a `colors` prop, and nothing in this function ever read
 * it, so it silently did nothing regardless.
 */
function Row({ label, value, onPress, first, last }) {
  const { colors } = useAppTheme();
  const isEmptyOptional = (label === 'Pronouns' || label === 'Bio') && !value;
  return (
    <Pressable
      onPress={onPress}
      style={[rowStyles.row, first && rowStyles.rowFirst, last && rowStyles.rowLast]}
      testID={`personal-info-row-${label.toLowerCase().replace(/\s+/g, '-')}`}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <Text style={[rowStyles.label, { color: colors.textPrimary }]}>{label}</Text>
      <View style={rowStyles.valueWrap}>
        <Text
          style={[rowStyles.value, { color: colors.textSecondary }, isEmptyOptional && rowStyles.valueAmber]}
          numberOfLines={1}
        >
          {isEmptyOptional ? 'Add' : value || ''}
        </Text>
        <MaterialCommunityIcons name="chevron-right" size={20} color={colors.textMuted} />
      </View>
    </Pressable>
  );
}

const rowStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingHorizontal: spacing.lg,
  },
  rowFirst: { paddingTop: spacing.md },
  rowLast: { paddingBottom: spacing.md },
  label: { fontFamily: fonts.semiBold, fontSize: 16 },
  valueWrap: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, flexShrink: 1, maxWidth: '60%' },
  value: { fontFamily: fonts.regular, fontSize: 15, flexShrink: 1 }, // color comes from colors.textSecondary inline (theme-aware)
  valueAmber: { color: '#F2C14E', fontFamily: fonts.bold },
});

function makeStyles(colors, typography) {
  return StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: colors.background },
    loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    content: { padding: spacing.lg },
    photoSection: { alignItems: 'center', marginBottom: spacing.xl },
    photoWrap: { width: 96, height: 96, borderRadius: radii.pill, overflow: 'hidden' },
    photoOverlay: {
      ...StyleSheet.absoluteFillObject,
      backgroundColor: 'rgba(0,0,0,0.35)',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radii.pill,
    },
    changePhoto: { fontFamily: fonts.bold, fontSize: 14, color: colors.accent, marginTop: spacing.sm },
    displayName: { ...typography.screenTitle, marginTop: spacing.md },
    usernameLine: { ...typography.meta, color: colors.textSecondary, marginTop: 2 },
    sectionLabel: { fontFamily: fonts.extraBold, fontSize: 11, letterSpacing: 1, color: colors.textMuted, marginTop: spacing.lg, marginBottom: 4 },
    sectionHelper: { ...typography.meta, color: colors.textSecondary, marginBottom: spacing.sm },
    card: {
      backgroundColor: colors.surface,
      borderRadius: 20,
      ...shadow,
    },
  });
}
