/**
 * Version of the privacy policy and terms. Signup sends it with the user's consent and
 * the API stores it, so we know which text each person agreed to. Bump it (and update
 * the backend's CURRENT_TERMS_VERSION) whenever either page changes materially.
 */
export const LEGAL_VERSION = '2026-11-30';

/** Shown on both pages until a lawyer has reviewed them. */
export const LEGAL_DRAFT = true;

/** How long the API keeps each kind of record. Must match the backend's retention service. */
export const RETENTION = {
  loginHistoryDays: 90,
  auditLogDays: 365,
} as const;
