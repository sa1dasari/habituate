import { useCallback, useEffect, useRef, useState } from 'react';
import Purchases from 'react-native-purchases';

/** Must match EntitlementService.PRO_ENTITLEMENT_ID on the backend and
 * the entitlement identifier configured in the RevenueCat dashboard —
 * that identifier is "habituate_unlimited" (display name "Habituate Pro"). */
export const PRO_ENTITLEMENT_ID = 'habituate_unlimited';

/**
 * Which of the 3 paywall tiers (board 106) a pro entitlement came from.
 * A lifetime purchase never has an expirationDate (same signal the
 * backend's EntitlementService uses to tell it apart from a subscription).
 * Monthly vs yearly isn't carried on the entitlement itself, only the
 * purchased product id is — resolved by matching it against the current
 * offering's packages (same packageType lookup PaywallSheet.js uses),
 * cached after the first resolution since the offering doesn't change
 * mid-session. Returns null (never a guess) if the match can't be made,
 * e.g. offline on first load with no cached offerings yet.
 */
function resolveTier(entitlement, offeringIds) {
  if (!entitlement.expirationDate) return 'lifetime';
  if (offeringIds?.annual && entitlement.productIdentifier === offeringIds.annual) return 'yearly';
  if (offeringIds?.monthly && entitlement.productIdentifier === offeringIds.monthly) return 'monthly';
  return null;
}

/**
 * Reads the client's own copy of entitlement state from the RevenueCat SDK
 * — the paywall UI's "is this user already pro" check, plus (board 111) the
 * Profile screen's "which plan, renewing or not, manage where" display.
 * Defensive by design: without a real RevenueCat project configured (no
 * EXPO_PUBLIC_REVENUECAT_* key this build — SKYLINE.md Phase 8a),
 * Purchases.configure() was never called, so getCustomerInfo() is expected
 * to throw; that's treated as "free tier," never as "entitled," since a
 * safe default here means a free user at worst sees a paywall they
 * shouldn't, not a free ride.
 */
export function useEntitlement() {
  const [isPro, setIsPro] = useState(false);
  const [ready, setReady] = useState(false);
  const [plan, setPlan] = useState(null);

  const offeringIdsRef = useRef(null);

  const getOfferingIds = useCallback(async () => {
    if (offeringIdsRef.current) return offeringIdsRef.current;
    try {
      const offerings = await Purchases.getOfferings();
      const pkgs = offerings?.current?.availablePackages || [];
      const ids = {
        monthly: pkgs.find((p) => p.packageType === 'MONTHLY')?.product?.identifier || null,
        annual: pkgs.find((p) => p.packageType === 'ANNUAL')?.product?.identifier || null,
      };
      offeringIdsRef.current = ids;
      return ids;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const applyCustomerInfo = async (info) => {
      const entitlement = info?.entitlements?.active?.[PRO_ENTITLEMENT_ID];
      if (!mounted) return;
      setIsPro(Boolean(entitlement));
      if (!entitlement) {
        setPlan(null);
        setReady(true);
        return;
      }
      const offeringIds = await getOfferingIds();
      if (!mounted) return;
      setPlan({
        tier: resolveTier(entitlement, offeringIds),
        renewing: Boolean(entitlement.willRenew),
        expirationDate: entitlement.expirationDate ? new Date(entitlement.expirationDate) : null,
        managementURL: info?.managementURL || null,
      });
      setReady(true);
    };

    Purchases.getCustomerInfo()
      .then(applyCustomerInfo)
      .catch(() => {
        if (mounted) setReady(true);
      });

    const listener = (info) => applyCustomerInfo(info);
    Purchases.addCustomerInfoUpdateListener(listener);
    return () => {
      mounted = false;
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, [getOfferingIds]);

  return { isPro, ready, plan };
}
