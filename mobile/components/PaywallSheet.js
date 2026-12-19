import React, { useEffect, useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, { runOnJS, useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Purchases from 'react-native-purchases';
import Toast from './Toast';
import { useAppTheme } from '../hooks/useAppTheme';
import { useToast } from '../hooks/useToast';
import { PRO_ENTITLEMENT_ID, useEntitlement } from '../hooks/useEntitlement';
import { paywallCopy } from '../utils/entitlements';
import { fonts, radii, shadowLg, spacing } from '../theme';

// Matches FinishedTowerSheet.js's/MonumentSheet.js's own drag-to-dismiss —
// this sheet had only a decorative handle bar and tap-outside, the same gap
// found and fixed on MonumentSheet.js (owner report, 2026-12-04: "any such
// popup window across the app should behave the same").
const DISMISS_DISTANCE = 100;

const BENEFITS = [
  'Unlimited daily, weekly and monthly habits',
  'Unlimited Shield Days',
  'Cancel Monthly or Yearly any time',
];

/** RevenueCat's own packageType enum values for these three product shapes —
 * matches whichever products get attached to the dashboard's current
 * offering, not an app-side product id this backend would otherwise need to
 * hardcode. RevenueCat's enum spells the yearly one "ANNUAL", not "YEARLY". */
const LIFETIME_PACKAGE_TYPE = 'LIFETIME';
const ANNUAL_PACKAGE_TYPE = 'ANNUAL';
const MONTHLY_PACKAGE_TYPE = 'MONTHLY';

/**
 * Board 87/88 (now board 106's three-plan revision, owner-approved
 * 2026-12-04 via the design-review session): shown over the still-filled-out
 * create form when Save hits a free-tier cap. Never says "can't", "limit
 * reached" or "locked" (board 88's own rule) and never names Ask Habituate —
 * copy stays in utils/entitlements.js so it's identical wherever this sheet
 * is opened from. `cap` selects which of the per-cap body-copy variants
 * shows (board 88); the headline/benefits are always the same.
 *
 * Three plan cards, cheapest to dearest: Monthly, Yearly, Lifetime (board
 * 106). Yearly is the default selection and carries the amber "Best value"
 * tag; Lifetime carries a quiet grey "Pay once" tag instead — only one plan
 * ever shows a tag at a time, whichever that plan's own badge is, regardless
 * of which card is currently selected. The CTA label and the actual purchase
 * both follow whichever plan is selected. `onUnlocked` fires after a
 * successful purchase or restore so the caller can retry the action that was
 * blocked. Board 91 (owner-confirmed): when opened from Profile's voluntary
 * entry point (`cap="browse"`, no in-flight form to lose), the footer drops
 * "Your form is saved." — everything else on the sheet is identical to the
 * cap-hit boards.
 */
export default function PaywallSheet({ visible, onClose, cap, counts, onUnlocked, initialPlan }) {
  const { colors, effectiveMode } = useAppTheme();
  const { isPro } = useEntitlement();
  const { toast, showToast, hideToast } = useToast();
  const styles = useMemo(() => makeStyles(colors, effectiveMode), [colors, effectiveMode]);
  const [lifetimePkg, setLifetimePkg] = useState(null);
  const [annualPkg, setAnnualPkg] = useState(null);
  const [monthlyPkg, setMonthlyPkg] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState('yearly');
  const [busy, setBusy] = useState(false);
  const translateY = useSharedValue(0);
  useEffect(() => {
    if (visible) translateY.value = 0;
  }, [visible, translateY]);
  const dragGesture = useMemo(
    () =>
      Gesture.Pan()
        .onUpdate((event) => {
          translateY.value = Math.max(0, event.translationY);
        })
        .onEnd((event) => {
          if (event.translationY > DISMISS_DISTANCE || event.velocityY > 800) {
            translateY.value = 0;
            runOnJS(onClose)();
          } else {
            translateY.value = withSpring(0, { damping: 50, stiffness: 400 });
          }
        }),
    [onClose],
  );
  const dragAnimatedStyle = useAnimatedStyle(() => ({ transform: [{ translateY: translateY.value }] }));

  useEffect(() => {
    if (!visible) return undefined;
    // YourPlanScreen (board 135) opens this sheet from a specific
    // "CHANGE YOUR PLAN" row with that plan already chosen — every other
    // caller omits initialPlan and keeps the original "Yearly" default.
    setSelectedPlan(initialPlan || 'yearly');
    let cancelled = false;
    Purchases.getOfferings()
      .then((offerings) => {
        if (cancelled) return;
        const pkgs = offerings?.current?.availablePackages || [];
        setLifetimePkg(pkgs.find((p) => p.packageType === LIFETIME_PACKAGE_TYPE) || null);
        setAnnualPkg(pkgs.find((p) => p.packageType === ANNUAL_PACKAGE_TYPE) || null);
        setMonthlyPkg(pkgs.find((p) => p.packageType === MONTHLY_PACKAGE_TYPE) || null);
      })
      .catch(() => {
        // No RevenueCat project configured this build — prices fall back to
        // generic labels below rather than showing a design placeholder.
      });
    return () => {
      cancelled = true;
    };
  }, [visible]);

  if (!cap) return null;
  // An already-pro account opening this sheet to switch plans (YourPlanScreen's
  // "CHANGE YOUR PLAN" rows, initialPlan set) isn't hitting a free-tier cap —
  // paywallCopy's eyebrow/body are all written for a free account (board
  // 87/88/90/91) and would wrongly call a paying Yearly/Monthly subscriber's
  // account "the free plan". Stopgap copy pending design-review confirmation
  // of the exact wording for this context (flagged 2026-12-19); every other
  // caller (free account, any cap) is unaffected.
  const copy = isPro
    ? { eyebrow: 'CHANGE YOUR PLAN', body: null }
    : paywallCopy(cap, counts || {});

  const lifetimePrice = lifetimePkg?.product?.priceString || null;
  const yearlyPrice = annualPkg?.product?.priceString || null;
  const monthlyPrice = monthlyPkg?.product?.priceString || null;
  const selectedPkg = selectedPlan === 'monthly' ? monthlyPkg : selectedPlan === 'yearly' ? annualPkg : lifetimePkg;
  const ctaLabel =
    selectedPlan === 'monthly'
      ? monthlyPrice
        ? `Subscribe monthly for ${monthlyPrice}`
        : 'Subscribe monthly'
      : selectedPlan === 'yearly'
        ? yearlyPrice
          ? `Subscribe yearly for ${yearlyPrice}`
          : 'Subscribe yearly'
        : lifetimePrice
          ? `Unlock lifetime for ${lifetimePrice}`
          : 'Unlock lifetime access';

  const handleUnlock = async () => {
    setBusy(true);
    try {
      if (!selectedPkg) {
        showToast("That plan isn't available right now — try again later.", 'error');
        return;
      }
      const { customerInfo } = await Purchases.purchasePackage(selectedPkg);
      if (customerInfo?.entitlements?.active?.[PRO_ENTITLEMENT_ID]) {
        showToast(selectedPlan === 'lifetime' ? 'Unlocked! Your skyline has no more limits.' : 'You’re in! Your skyline has no more limits.');
        onUnlocked?.();
      }
    } catch (err) {
      if (!err?.userCancelled) {
        showToast(err instanceof Error ? err.message : "Couldn't complete the purchase — try again.", 'error');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async () => {
    setBusy(true);
    try {
      const info = await Purchases.restorePurchases();
      if (info?.entitlements?.active?.[PRO_ENTITLEMENT_ID]) {
        showToast('Purchase restored!');
        onUnlocked?.();
      } else {
        showToast('No previous purchase found.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : "Couldn't restore purchases — try again.", 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      {/* The handle's GestureDetector needs its own root — the one wrapping
          App.js can't reach into a Modal's separate native surface (same
          reason FinishedTowerSheet.js/MonumentSheet.js nest one). */}
      <GestureHandlerRootView style={{ flex: 1 }}>
      <Pressable style={styles.backdrop} onPress={onClose} testID="paywall-backdrop" />
      <Animated.View style={dragAnimatedStyle}>
      <SafeAreaView style={styles.sheet} edges={['bottom']} testID="paywall-sheet">
        <GestureDetector gesture={dragGesture}>
          <View style={styles.handleZone} testID="paywall-sheet-handle">
            <View style={styles.handle} />
          </View>
        </GestureDetector>
        <Text style={styles.eyebrow}>{copy.eyebrow}</Text>
        <Text style={styles.headline}>{isPro ? 'Choose your plan' : 'Room for more towers'}</Text>
        {copy.body ? <Text style={styles.body}>{copy.body}</Text> : null}

        <View style={styles.benefits}>
          {BENEFITS.map((b) => (
            <View key={b} style={styles.benefitRow}>
              <MaterialCommunityIcons name="check" size={18} color={styles.benefitCheck.color} />
              <Text style={styles.benefitText}>{b}</Text>
            </View>
          ))}
        </View>

        <Pressable
          onPress={() => setSelectedPlan('monthly')}
          style={[styles.planCard, selectedPlan === 'monthly' ? styles.planCardSelected : null]}
          accessibilityRole="radio"
          accessibilityState={{ checked: selectedPlan === 'monthly' }}
          accessibilityLabel={`Monthly, ${monthlyPrice || 'price unavailable'} per month`}
          testID="paywall-plan-monthly"
        >
          <View style={[styles.planRadio, selectedPlan === 'monthly' ? styles.planRadioSelected : null]} />
          <View style={styles.planText}>
            <Text style={styles.planTitle}>Monthly</Text>
            <Text style={styles.planSubtitle}>Cancel any time</Text>
          </View>
          {monthlyPrice ? (
            <View style={styles.planPriceRow}>
              <Text style={styles.planPrice}>{monthlyPrice}</Text>
              <Text style={styles.planPriceSuffix}> / month</Text>
            </View>
          ) : null}
        </Pressable>

        <Pressable
          onPress={() => setSelectedPlan('yearly')}
          style={[styles.planCard, selectedPlan === 'yearly' ? styles.planCardSelected : null]}
          accessibilityRole="radio"
          accessibilityState={{ checked: selectedPlan === 'yearly' }}
          accessibilityLabel={`Yearly, ${yearlyPrice || 'price unavailable'} per year, best value`}
          testID="paywall-plan-yearly"
        >
          <View style={styles.planTag}>
            <Text style={styles.bestValueTagText}>Best value</Text>
          </View>
          <View style={[styles.planRadio, selectedPlan === 'yearly' ? styles.planRadioSelected : null]} />
          <View style={styles.planText}>
            <Text style={styles.planTitle}>Yearly</Text>
            <Text style={styles.planSubtitle}>About $2.50 a month</Text>
          </View>
          {yearlyPrice ? (
            <View style={styles.planPriceRow}>
              <Text style={styles.planPrice}>{yearlyPrice}</Text>
              <Text style={styles.planPriceSuffix}> / year</Text>
            </View>
          ) : null}
        </Pressable>

        <Pressable
          onPress={() => setSelectedPlan('lifetime')}
          style={[styles.planCard, selectedPlan === 'lifetime' ? styles.planCardSelected : null]}
          accessibilityRole="radio"
          accessibilityState={{ checked: selectedPlan === 'lifetime' }}
          accessibilityLabel={`Lifetime, ${lifetimePrice || 'price unavailable'}`}
          testID="paywall-plan-lifetime"
        >
          <View style={[styles.planTag, styles.payOnceTag]}>
            <Text style={styles.payOnceTagText}>Pay once</Text>
          </View>
          <View style={[styles.planRadio, selectedPlan === 'lifetime' ? styles.planRadioSelected : null]} />
          <View style={styles.planText}>
            <Text style={styles.planTitle}>Lifetime</Text>
            <Text style={styles.planSubtitle}>Keep it for good</Text>
          </View>
          {lifetimePrice ? <Text style={styles.planPrice}>{lifetimePrice}</Text> : null}
        </Pressable>

        <Pressable
          onPress={handleUnlock}
          disabled={busy}
          style={[styles.unlockBtn, busy ? styles.unlockBtnBusy : null]}
          accessibilityRole="button"
          accessibilityLabel={ctaLabel}
          testID="paywall-unlock"
        >
          <Text style={styles.unlockBtnText}>{ctaLabel}</Text>
        </Pressable>

        <Pressable onPress={onClose} style={styles.notNow} accessibilityRole="button" accessibilityLabel="Not now" testID="paywall-not-now">
          <Text style={styles.notNowText}>Not now</Text>
        </Pressable>

        <Text style={styles.footerNote}>
          {cap === 'browse' ? 'Your towers stay exactly as they are.' : 'Your form is saved. Your towers stay exactly as they are.'}
        </Text>
        <Text style={styles.footerNote}>Monthly and Yearly renew until you cancel in your store settings.</Text>
        <Pressable onPress={handleRestore} disabled={busy} accessibilityRole="button" accessibilityLabel="Restore purchase" testID="paywall-restore">
          <Text style={styles.restoreText}>Restore purchase</Text>
        </Pressable>
      </SafeAreaView>
      </Animated.View>
      </GestureHandlerRootView>
      <Toast toast={toast} onHide={hideToast} />
    </Modal>
  );
}

function makeStyles(colors, effectiveMode) {
  // Board 106: the Lifetime card's "Pay once" tag is a quiet grey, not the
  // amber "Best value" one Yearly carries — its own light/dark pair since
  // neither color exists in the shared theme tokens.
  const payOnce = effectiveMode === 'light' ? { bg: '#D5DEE8', text: '#15202B' } : { bg: '#2F3944', text: '#E4E7EB' };
  // Board 106, owner-confirmed via the design-review session 2026-12-04:
  // this whole sheet's selection state (card border/fill, radio, primary
  // button) and the "Best value" tag use the skyline amber tokens
  // (skylineUI.dark/light.amber in theme.js), never the app-wide blue
  // colors.accent — on-device the blue read as undifferentiated noise
  // against the amber the boards were actually drawn in. Fill/button-text
  // pairs are paywall-specific (not in theme.js) so they're hardcoded here
  // exactly as relayed.
  const amber =
    effectiveMode === 'light'
      ? { accent: '#B45309', fill: '#FBEBD3', buttonText: '#FFFFFF', tagText: '#FFFFFF' }
      : { accent: '#F2C14E', fill: '#2B2717', buttonText: '#1b1608', tagText: '#1b1608' };
  return StyleSheet.create({
    backdrop: { flex: 1, backgroundColor: 'rgba(8,10,16,0.6)' },
    sheet: {
      backgroundColor: colors.surface,
      borderTopLeftRadius: radii.lg,
      borderTopRightRadius: radii.lg,
      paddingHorizontal: spacing.lg,
      paddingTop: spacing.xs,
      paddingBottom: spacing.lg,
      ...shadowLg,
    },
    handleZone: { alignItems: 'center', paddingVertical: spacing.xs },
    handle: {
      alignSelf: 'center',
      width: 40,
      height: 4,
      borderRadius: 2,
      backgroundColor: colors.border,
      marginBottom: spacing.sm,
    },
    eyebrow: { fontFamily: fonts.extraBold, fontSize: 12, letterSpacing: 1, color: amber.accent },
    headline: { fontFamily: fonts.extraBold, fontSize: 26, color: colors.textPrimary, marginTop: 4 },
    body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 21, color: colors.textMuted, marginTop: spacing.sm },
    benefits: { marginTop: spacing.lg, gap: spacing.sm },
    benefitRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    benefitCheck: { color: amber.accent },
    benefitText: { fontFamily: fonts.semiBold, fontSize: 15, color: colors.textPrimary, flex: 1 },
    planCard: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      minHeight: 64,
      borderRadius: radii.lg,
      borderWidth: 1.5,
      borderColor: colors.border,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      marginTop: spacing.md,
      position: 'relative',
    },
    planCardSelected: { borderWidth: 2, borderColor: amber.accent, backgroundColor: amber.fill },
    planRadio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: colors.border },
    planRadioSelected: { borderWidth: 6, borderColor: amber.accent },
    planText: { flex: 1 },
    planTitle: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.textPrimary },
    planSubtitle: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, marginTop: 1 },
    // Board 106: a small badge overlapping the card's top-right edge rather
    // than sitting inline next to the title — only one plan at a time shows
    // one (Yearly's amber "Best value" or Lifetime's grey "Pay once", via
    // the payOnceTag override below), regardless of which card is selected.
    planTag: {
      position: 'absolute',
      top: -10,
      right: spacing.md,
      height: 20,
      borderRadius: radii.pill,
      paddingHorizontal: spacing.sm,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: amber.accent,
      zIndex: 1,
    },
    payOnceTag: { backgroundColor: payOnce.bg },
    bestValueTagText: { fontFamily: fonts.extraBold, fontSize: 10, color: amber.tagText },
    payOnceTagText: { fontFamily: fonts.extraBold, fontSize: 10, color: payOnce.text },
    planPrice: { fontFamily: fonts.extraBold, fontSize: 17, color: colors.textPrimary },
    planPriceRow: { flexDirection: 'row', alignItems: 'baseline' },
    planPriceSuffix: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted },
    unlockBtn: {
      backgroundColor: amber.accent,
      borderRadius: radii.pill,
      paddingVertical: spacing.md,
      alignItems: 'center',
      marginTop: spacing.lg,
      minHeight: 54,
      justifyContent: 'center',
    },
    unlockBtnBusy: { opacity: 0.6 },
    unlockBtnText: { fontFamily: fonts.extraBold, fontSize: 16, color: amber.buttonText },
    notNow: { alignItems: 'center', paddingVertical: spacing.md },
    notNowText: { fontFamily: fonts.extraBold, fontSize: 16, color: colors.textPrimary },
    footerNote: { fontFamily: fonts.regular, fontSize: 12, color: colors.textMuted, textAlign: 'center' },
    restoreText: { fontFamily: fonts.semiBold, fontSize: 13, color: colors.textMuted, textAlign: 'center', marginTop: spacing.xs, paddingVertical: spacing.xs },
  });
}
