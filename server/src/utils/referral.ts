import { getAuthConfig } from '../config/env.ts';

/**
 * Formats a referred candidate's name into a privacy-safe label for the referrer dashboard.
 * Example: "Aarav Sharma" -> "Aarav S."
 * Never exposes emails, mobile numbers, CVs, CRM IDs, or internal notes.
 */
export function toPrivacySafeDisplayName(fullName: string | undefined, fallbackId: string): string {
  const cleaned = (fullName ?? '').trim().replace(/\s+/g, ' ');
  if (!cleaned) {
    return `Candidate #${fallbackId.slice(-4).toUpperCase()}`;
  }
  const parts = cleaned.split(' ');
  if (parts.length === 1) {
    return parts[0];
  }
  const first = parts[0];
  const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
  return `${first} ${lastInitial}.`;
}

export function buildReferralLink(referralCode: string, originOverride?: string): string {
  let origin = originOverride;
  if (!origin) {
    try {
      origin = getAuthConfig().frontendOrigin;
    } catch {
      origin = process.env.FRONTEND_ORIGIN || 'http://localhost:5173';
    }
  }
  const base = origin.replace(/\/$/, '');
  return `${base}/register?ref=${encodeURIComponent(referralCode)}`;
}

export function buildWhatsappReferralShareUrl(referralLink: string): string {
  const text = `Hello! You can explore job opportunities and register through my referral link: ${referralLink}`;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export interface ReferrerViewReferralItem {
  id: string;
  displayName: string;
  registeredAt: Date;
  hasSubmittedApplication: boolean;
  rewardEligibilityStatus: string;
  referralStatus: string;
}

/**
 * Explicitly allow-listed projection for referrer-facing API responses.
 * Guarantees NO email, mobile, CV, CRM ID, salary, HR notes, or recruitment-stage statuses leak.
 */
export function serializeReferralForReferrer(params: {
  id: string;
  referredFullName?: string;
  referredRefId: string;
  attributedAt: Date;
  hasSubmittedApplication: boolean;
  rewardEligibilityStatus: string;
  referralStatus: string;
}): ReferrerViewReferralItem {
  return {
    id: params.id,
    displayName: toPrivacySafeDisplayName(params.referredFullName, params.referredRefId),
    registeredAt: params.attributedAt,
    hasSubmittedApplication: params.hasSubmittedApplication,
    rewardEligibilityStatus: params.rewardEligibilityStatus,
    referralStatus: params.referralStatus,
  };
}

/**
 * Counts unique referred candidates who have submitted at least one website application.
 * Multiple applications by the SAME candidate count as ONE referred candidate.
 */
export function countUniqueReferredApplicants(
  candidateIdsWithApplications: readonly string[],
  referredCandidateIds: readonly string[]
): number {
  const appSet = new Set(candidateIdsWithApplications);
  const uniqueReferred = new Set(referredCandidateIds);
  let count = 0;
  for (const id of uniqueReferred) {
    if (appSet.has(id)) count += 1;
  }
  return count;
}
