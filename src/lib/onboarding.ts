import type { OnboardingInfo } from '../types/api';

/** Normalize API envelope `{ success, data }` or raw onboarding object. */
export function parseOnboardingPayload(raw: unknown): OnboardingInfo | null {
  if (!raw || typeof raw !== 'object') return null;
  const outer = raw as Record<string, unknown>;
  const data =
    outer.data && typeof outer.data === 'object'
      ? (outer.data as OnboardingInfo)
      : (outer as OnboardingInfo);
  return data;
}

/**
 * True when the user no longer needs the NIN/BVN screen.
 * Wallet funding (`walletFunded`) is optional and must not block app access.
 */
export function isKycGateComplete(info: OnboardingInfo | null | undefined): boolean {
  if (!info) return false;

  if (info.completed === true || info.isComplete === true) return true;

  const steps = info.steps;
  if (steps?.kycVerified || steps?.virtualAccountCreated || steps?.identityVerified) {
    return true;
  }

  if (info.kycVerified || info.virtualAccountCreated || info.identityVerified) return true;

  const kycStatus = info.kyc?.status?.toLowerCase();
  if (kycStatus === 'approved' || kycStatus === 'verified') return true;

  if (info.virtualAccount?.accountNumber) return true;

  return false;
}

export function needsKycIdentityForm(info: OnboardingInfo | null | undefined): boolean {
  return !isKycGateComplete(info);
}
