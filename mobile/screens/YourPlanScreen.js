import React, { useEffect, useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import Purchases from 'react-native-purchases';
import PaywallSheet from '../components/PaywallSheet';
import Toast from '../components/Toast';
import { useAppTheme } from '../hooks/useAppTheme';
import { useEntitlement } from '../hooks/useEntitlement';
import { useHabits } from '../hooks/useHabits';
import { useToast } from '../hooks/useToast';
import { useTabBarOverlayInset } from '../hooks/useFloatingTabBar';
import { countByCap, planStatusText, tierDisplayName } from '../utils/entitlements';
import { fonts, radii, skylineUI, spacing } from '../theme';

const LIFETIME_PACKAGE_TYPE = 'LIFETIME';
const ANNUAL_PACKAGE_TYPE = 'ANNUAL';
const MONTHLY_PACKAGE_TYPE = 'MONTHLY';

const STORE_NAME = Platform.OS === 'ios' ? 'the App Store' : 'Google Play';
const STORE_MANAGEMENT_FALLBACK_URL =
  Platform.OS === 'ios'
    ? 'https://apps.apple.com/account/subscriptions'
    : 'https://play.google.com/store/account/subscriptions';

const BENEFITS = ['Unlimited daily, weekly and monthly habits', 'Unlimited Shield Days'];

/**
 * Board 135 (owner-approved 2026-12-19): opened from Profile's "Habituate
 * Pro · <tier>" row (replacing that row's old direct Linking.openURL to the
 * store) and from My Stats' "Current plan" tile. Shows the current plan,
 * a "CHANGE YOUR PLAN" list of every OTHER plan (hidden entirely for
 * Lifetime, which has nothing to change to), each opening the existing
 * PaywallSheet (board 106) with that plan preselected, and a bottom button
 * to the store's own subscription management page. Only reachable for a pro
 * account — the free-plan state isn't designed yet (design-review session,
 * 2026-12-19), so ProfileScreen/MyStatsModal route a free account to the
 * existing paywall entry point instead of here.
 */
export default function YourPlanScreen({ navigation }) {
  const { effectiveMode } = useAppTheme();
  const ui = skylineUI[effectiveMode];
  const styles = useMemo(() => makeStyles(ui), [ui]);
  const overlayInset = useTabBarOverlayInset();
  const { isPro, plan } = useEntitlement();
  const { habits } = useHabits();
  const capCounts = useMemo(() => countByCap(habits), [habits]);
  const { toast, showToast, hideToast } = useToast();

  const [lifetimePrice, setLifetimePrice] = useState(null);
  const [yearlyPrice, setYearlyPrice] = useState(null);
  const [monthlyPrice, setMonthlyPrice] = useState(null);
  const [paywallVisible, setPaywallVisible] = useState(false);
  const [preselectedPlan, setPreselectedPlan] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Purchases.getOfferings()
      .then((offerings) => {
        if (cancelled) return;
        const pkgs = offerings?.current?.availablePackages || [];
        setLifetimePrice(pkgs.find((p) => p.packageType === LIFETIME_PACKAGE_TYPE)?.product?.priceString || null);
        setYearlyPrice(pkgs.find((p) => p.packageType === ANNUAL_PACKAGE_TYPE)?.product?.priceString || null);
        setMonthlyPrice(pkgs.find((p) => p.packageType === MONTHLY_PACKAGE_TYPE)?.product?.priceString || null);
      })
      .catch(() => {
        // No RevenueCat project configured this build — rows below just
        // don't show a price, same fallback PaywallSheet itself uses.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const openChangePlan = (planKey) => {
    setPreselectedPlan(planKey);
    setPaywallVisible(true);
  };

  const handleManage = () => {
    const url = plan?.managementURL || STORE_MANAGEMENT_FALLBACK_URL;
    Linking.openURL(url).catch(() => {
      showToast("Couldn't open subscription settings — try again later.", 'error');
    });
  };

  const tier = plan?.tier;
  const renewalLine = tier === 'lifetime' ? 'Yours for good. Nothing to renew.' : planStatusText(plan);

  const changeRows =
    tier === 'monthly'
      ? [
          { key: 'yearly', name: 'Yearly', sub: 'Best value · about $2.50 a month', price: yearlyPrice ? `${yearlyPrice} / yr` : null },
          { key: 'lifetime', name: 'Lifetime', sub: 'Pay once, keep it for good', price: lifetimePrice },
        ]
      : tier === 'yearly'
        ? [
            { key: 'monthly', name: 'Monthly', sub: 'Cancel any time', price: monthlyPrice ? `${monthlyPrice} / mo` : null },
            { key: 'lifetime', name: 'Lifetime', sub: 'Pay once, keep it for good', price: lifetimePrice },
          ]
        : [];

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Pressable
          onPress={() => navigation.goBack()}
          hitSlop={12}
          style={styles.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Go back"
          testID="your-plan-back"
        >
          <MaterialCommunityIcons name="chevron-left" size={28} color={ui.text} />
        </Pressable>
        <Text style={styles.title}>Your plan</Text>
      </View>

      {!isPro ? (
        <View style={styles.freeFallback}>
          <Text style={styles.freeFallbackText}>You're on the free plan.</Text>
        </View>
      ) : (
        <ScrollView contentContainerStyle={[styles.scroll, { paddingBottom: overlayInset + spacing.xl }]}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryTopRow}>
              <View style={styles.proChip}>
                <Text style={styles.proChipText}>PRO</Text>
              </View>
              <Text style={styles.planName}>{tierDisplayName(tier) || 'Habituate Pro'}</Text>
            </View>
            {renewalLine ? <Text style={styles.renewalLine}>{renewalLine}</Text> : null}
            <View style={styles.benefits}>
              {BENEFITS.map((b) => (
                <View key={b} style={styles.benefitRow}>
                  <MaterialCommunityIcons name="check" size={16} color={ui.amber} />
                  <Text style={styles.benefitText}>{b}</Text>
                </View>
              ))}
            </View>
          </View>

          {changeRows.length > 0 ? (
            <>
              <Text style={styles.sectionLabel}>CHANGE YOUR PLAN</Text>
              {changeRows.map((row) => (
                <Pressable
                  key={row.key}
                  onPress={() => openChangePlan(row.key)}
                  style={styles.changeRow}
                  accessibilityRole="button"
                  accessibilityLabel={`Switch to ${row.name}${row.price ? `, ${row.price}` : ''}`}
                  testID={`your-plan-change-${row.key}`}
                >
                  <View style={styles.changeRowText}>
                    <Text style={styles.changeRowName}>{row.name}</Text>
                    <Text style={styles.changeRowSub}>{row.sub}</Text>
                  </View>
                  {row.price ? <Text style={styles.changeRowPrice}>{row.price}</Text> : null}
                  <MaterialCommunityIcons name="chevron-right" size={20} color={ui.muted} />
                </Pressable>
              ))}
              <Text style={styles.footnote}>Plan changes are handled by the store. Your towers stay exactly as they are.</Text>
            </>
          ) : null}

          <Pressable onPress={handleManage} style={styles.manageBtn} accessibilityRole="button" testID="your-plan-manage">
            <Text style={styles.manageBtnText}>{tier === 'lifetime' ? 'Open store subscriptions' : `Manage in ${STORE_NAME}`}</Text>
          </Pressable>

          {/* Board 138 (owner-approved 2026-12-19): neither store lets an app
              cancel a subscription directly — this link just opens the same
              store page as the button above, it's only a more discoverable
              route to it. Lifetime has nothing to cancel; a plan already set
              to end (renewing false) hides the link since there's nothing
              left to cancel, but keeps the store button so the user can
              still renew. */}
          {tier !== 'lifetime' ? (
            plan?.renewing ? (
              <>
                <Pressable onPress={handleManage} style={styles.cancelLink} accessibilityRole="button" testID="your-plan-cancel">
                  <Text style={styles.cancelLinkText}>Cancel plan</Text>
                </Pressable>
                <Text style={styles.cancelNote}>You keep Pro until your plan ends. Your towers stay exactly as they are.</Text>
              </>
            ) : (
              <Text style={styles.cancelNote}>Your plan is set to end. Your towers stay exactly as they are.</Text>
            )
          ) : null}
        </ScrollView>
      )}

      <PaywallSheet
        visible={paywallVisible}
        cap="browse"
        counts={capCounts}
        initialPlan={preselectedPlan}
        onClose={() => setPaywallVisible(false)}
        onUnlocked={() => setPaywallVisible(false)}
      />
      <Toast toast={toast} onHide={hideToast} />
    </SafeAreaView>
  );
}

function makeStyles(ui) {
  return StyleSheet.create({
    safe: { flex: 1, backgroundColor: ui.background },
    header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: spacing.md, paddingTop: spacing.sm, gap: spacing.xs },
    backBtn: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center' },
    title: { fontFamily: fonts.extraBold, fontSize: 28, color: ui.text },
    scroll: { paddingHorizontal: spacing.lg, paddingTop: spacing.md },
    freeFallback: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
    freeFallbackText: { fontFamily: fonts.semiBold, fontSize: 15, color: ui.muted },
    summaryCard: { backgroundColor: ui.surfaceHigh, borderRadius: radii.lg, padding: spacing.lg },
    summaryTopRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
    proChip: { height: 24, borderRadius: 12, paddingHorizontal: spacing.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: ui.amber },
    proChipText: { fontFamily: fonts.extraBold, fontSize: 12, color: '#1b1608' },
    planName: { fontFamily: fonts.extraBold, fontSize: 22, color: ui.text },
    renewalLine: { fontFamily: fonts.regular, fontSize: 14, color: ui.muted, marginTop: spacing.xs },
    benefits: { marginTop: spacing.md, gap: spacing.xs },
    benefitRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
    benefitText: { fontFamily: fonts.regular, fontSize: 14, color: ui.text },
    sectionLabel: { fontFamily: fonts.extraBold, fontSize: 13, letterSpacing: 1, color: ui.muted, marginTop: spacing.lg, marginBottom: spacing.sm },
    changeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      minHeight: 64,
      backgroundColor: ui.surfaceHigh,
      borderRadius: radii.lg,
      paddingHorizontal: spacing.md,
      marginBottom: spacing.sm,
    },
    changeRowText: { flex: 1 },
    changeRowName: { fontFamily: fonts.bold, fontSize: 16, color: ui.text },
    changeRowSub: { fontFamily: fonts.regular, fontSize: 12, color: ui.muted, marginTop: 1 },
    changeRowPrice: { fontFamily: fonts.bold, fontSize: 15, color: ui.text },
    footnote: { fontFamily: fonts.regular, fontSize: 12, color: ui.muted, marginTop: spacing.xs },
    manageBtn: {
      marginTop: spacing.lg,
      minHeight: 48,
      borderRadius: radii.pill,
      borderWidth: 1,
      borderColor: ui.muted,
      alignItems: 'center',
      justifyContent: 'center',
    },
    manageBtnText: { fontFamily: fonts.bold, fontSize: 15, color: ui.text },
    cancelLink: { marginTop: spacing.sm, minHeight: 48, alignItems: 'center', justifyContent: 'center' },
    cancelLinkText: { fontFamily: fonts.bold, fontSize: 16, color: ui.muted, textDecorationLine: 'underline' },
    cancelNote: { fontFamily: fonts.regular, fontSize: 12, lineHeight: 17, color: ui.muted, textAlign: 'center', marginTop: spacing.xs },
  });
}
