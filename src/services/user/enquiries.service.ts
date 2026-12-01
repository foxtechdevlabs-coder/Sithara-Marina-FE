import { z } from "zod";

import { apiClient } from "@/services/http/api-client";
import { fullNameSchema } from "@/validation/full-name";

/*
 * A customer's enquiries and the proposals sent for them. Contract: the
 * backend's Swagger docs at `<NEXT_PUBLIC_API_BASE_URL>/docs`. Every call needs
 * the signed-in customer's bearer token, attached by the shared client.
 * Amounts are paise and always the backend's.
 */

/** The hosted backend can take ~40 s to wake from idle (Render). */
const SLOW_START = { timeoutMs: 60_000 } as const;

/** `ProposalDecisionDto.comment` maxLength in Swagger. The comment is optional. */
export const PROPOSAL_COMMENT_MAX = 2000;
export const PROPOSAL_COMMENT_MAX_LENGTH = 2000;

const proposalPath = (id: string) => `/me/proposals/${encodeURIComponent(id)}`;

export const ENQUIRY_STATUSES = [
  "new",
  "in_progress",
  "proposal_sent",
  "accepted",
  "rejected",
  "closed",
] as const;

export const enquiryStatusSchema = z.enum(ENQUIRY_STATUSES);
export type EnquiryStatus = z.infer<typeof enquiryStatusSchema>;

export const proposalStatusSchema = z.enum([
  "draft",
  "sent",
  "accepted",
  "rejected",
  "superseded",
  "expired",
]);
export type ProposalStatus = z.infer<typeof proposalStatusSchema>;

/** Error codes documented for the proposal decisions. */
export type ProposalErrorCode =
  | "PROPOSAL_NOT_OPEN"
  | "SLOT_DOUBLE_BOOKED"
  | "BUFFER_TIME_VIOLATION"
  | "SLOT_NOT_AVAILABLE"
  | "PRICE_NOT_AVAILABLE";

const enquiryFields = {
  id: z.string(),
  reference: z.string(),
  status: enquiryStatusSchema,
  yacht: z
    .object({
      id: z.string(),
      name: z.string(),
      slug: z.string().optional().default(""),
    })
    .nullable()
    .optional(),
  slot_type: z.object({ id: z.string(), name: z.string() }).nullable().optional(),
  /** The first day the customer would like. */
  preferred_date: z.string().nullable().optional(),
  /** The last day of a multi-day charter; null for one day. */
  end_date: z.string().nullish(),
  /** How many days, both ends counted: 1 without an end date, null without a date. */
  days: z.number().nullish(),
  /** The start the customer would like each day ("HH:mm"); a wish, not checked. */
  preferred_start_time: z.string().nullable().optional(),
  /** preferred_start_time plus duration_minutes, worked out by the backend. */
  preferred_end_time: z.string().nullish(),
  guests: z.number().nullable().optional(),
  /** The daily length the customer has in mind, in minutes. */
  duration_minutes: z.number().nullish(),
  /** What the customer expects to pay, in paise. */
  expected_amount: z.number().nullish(),
  destinations: z.array(z.string()).nullish().default([]),
  occasion: z.string().nullish(),
  budget: z.string().nullish(),
  preferences: z.string().nullish(),
  message: z.string().nullable().optional(),
  created_at: z.string(),
};
const enquirySchema = z.object(enquiryFields);
export type Enquiry = z.infer<typeof enquirySchema>;

const proposalSchema = z.object({
  id: z.string(),
  enquiry_id: z.string(),
  enquiry_reference: z.string().optional().default(""),
  version: z.number().default(1),
  status: proposalStatusSchema,
  yacht: z.object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
  }),
  slot_type_id: z.string().nullable().optional(),
  slot_type_name: z.string().nullable().optional().default(""),
  /**
   * Minutes, for a charter with a length of its own (a custom proposal: no
   * package); null for a package.
   */
  duration_minutes: z.number().nullable().optional().default(null),
  /** The first (or only) day. */
  date: z.string(),
  /** The last day of a multi-day proposal; null for one day. */
  end_date: z.string().nullish(),
  days: z.number().optional().default(1),
  /** Every day of the charter, in order. */
  dates: z.array(z.string()).optional().default([]),
  /** Start and end, the same every day. */
  start_time: z.string(),
  end_time: z.string(),
  guests: z.number().default(1),
  inclusions: z
    .array(z.string())
    .nullish()
    .transform((v) => v ?? []),
  message: z.string().nullable(),
  terms: z.string().nullable(),
  /** As last sent; re-checked when accepted and at checkout. */
  pricing: z.object({
    currency: z.string().default("INR"),
    /** Every day together: each day at its own rate, a special price, or a custom amount. */
    charter_amount: z.number(),
    /** A package's standard price (each day's rate, added up); null for a custom length. */
    standard_amount: z.number().nullish(),
    /** A package at a special price a super admin set. */
    special_price: z.boolean().optional().default(false),
    addons: z
      .array(
        z.object({
          addon_id: z.string(),
          name: z.string(),
          quantity: z.number(),
          unit_price: z.number(),
          /** unit_price × quantity × the number of days it is for. */
          amount: z.number(),
          /** The days it is for on a multi-day proposal; null on one day. */
          dates: z.array(z.string()).nullish(),
        }),
      )
      .nullish()
      .transform((v) => v ?? []),
    addons_amount: z.number(),
    subtotal: z.number(),
    /** Null until the GST rate is set. */
    tax_rate: z.number().nullable(),
    tax_amount: z.number().nullable(),
    total_amount: z.number().nullable(),
  }),
  expires_at: z.string().nullable(),
  sent_at: z.string().nullable(),
  decided_at: z.string().nullable(),
  decision_comment: z.string().nullable(),
  /** The checkout started when it was accepted. */
  checkout_session_id: z.string().nullable(),
  /** The booking made from that checkout, once there is one. */
  booking_id: z.string().nullable().optional().default(null),
  /** pending_payment, confirmed, completed, cancelled, refunded, no_show; null with no booking. */
  booking_status: z.string().nullable().optional().default(null),
  /** True while the booking waits for payment on a live hold. */
  booking_awaiting_payment: z.boolean().optional().default(false),
  created_at: z.string(),
});
export type Proposal = z.infer<typeof proposalSchema>;

const enquiryListSchema = z.object({
  items: z.array(enquirySchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
});
export type EnquiryList = z.infer<typeof enquiryListSchema>;

export interface EnquiriesParams {
  page?: number;
  /** 1–100; backend default 20. */
  limit?: number;
}

// ── New enquiry ─────────────────────────────────────────────────────────────

/** `CreateEnquiryDto` limits in Swagger. */
export const ENQUIRY_NAME_MAX_LENGTH = 255;
export const ENQUIRY_MESSAGE_MAX_LENGTH = 2000;
export const ENQUIRY_DESTINATIONS_MAX = 10;
export const ENQUIRY_DESTINATION_MAX_LENGTH = 100;
export const ENQUIRY_OCCASION_MAX_LENGTH = 100;
export const ENQUIRY_BUDGET_MAX_LENGTH = 100;
export const ENQUIRY_PREFERENCES_MAX_LENGTH = 2000;
/** `context` is stored as sent, up to 4 KB. */
export const ENQUIRY_CONTEXT_MAX_BYTES = 4096;

/** A multi-day charter is at most 14 days, both ends counted (enquiries and proposals). */
export const ENQUIRY_DAYS_MAX = 14;

/** Days from `first` to `last`, both counted ("2026-12-20", "2026-12-22" → 3). */
export function charterDays(first: string, last: string): number {
  const ms = Date.parse(`${last}T00:00:00Z`) - Date.parse(`${first}T00:00:00Z`);
  return Number.isFinite(ms) ? Math.round(ms / 86_400_000) + 1 : NaN;
}

/** The last day of a charter of `days` days starting on `first` (YYYY-MM-DD). */
export function charterEndDate(first: string, days: number): string {
  const d = new Date(`${first}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days - 1);
  return d.toISOString().slice(0, 10);
}

const optionalText = (max: number) => z.string().trim().min(1).max(max).optional();

/**
 * `CreateEnquiryDto`, exactly: only `full_name` and `phone` are always required,
 * and nothing else may be sent (the backend answers 400 to any other property,
 * e.g. the retired `slot_type_id`).
 * Every request is checked against it before it leaves the browser.
 */
export const createEnquiryRequestSchema = z
  .strictObject({
    // A real name (at least one letter): numbers alone never reach the backend.
    full_name: fullNameSchema.pipe(z.string().max(ENQUIRY_NAME_MAX_LENGTH)),
    /** Required for a guest. A signed-in customer leaves it out (if sent, it must be theirs). */
    email: z.email().optional(),
    /** E.164. */
    phone: z.string().regex(/^\+[1-9]\d{6,14}$/),
    /** The yacht's backend id (never its slug). */
    yacht_id: z.guid().optional(),
    /** Local date (YYYY-MM-DD), today or later. */
    preferred_date: z.iso.date().optional(),
    /** The last day of a multi-day charter: needs preferred_date, at most 14 days in all. */
    end_date: z.iso.date().optional(),
    /** The start the customer would like each day, "HH:mm". */
    preferred_start_time: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
      .optional(),
    guests: z.int().min(1).optional(),
    /** The daily length the customer has in mind, in whole minutes (a package's length). */
    duration_minutes: z.int().min(60).max(1440).optional(),
    /** What the customer expects to pay, in paise; read by staff, never charged. */
    expected_amount: z.int().min(1).max(10_000_000_000).optional(),
    message: optionalText(ENQUIRY_MESSAGE_MAX_LENGTH),
    /** Any places, as typed. */
    destinations: z
      .array(z.string().trim().min(1).max(ENQUIRY_DESTINATION_MAX_LENGTH))
      .min(1)
      .max(ENQUIRY_DESTINATIONS_MAX)
      .optional(),
    /** Any occasion, as typed. */
    occasion: optionalText(ENQUIRY_OCCASION_MAX_LENGTH),
    /** Any budget, as typed: read by staff, never calculated with. */
    budget: optionalText(ENQUIRY_BUDGET_MAX_LENGTH),
    /** Luxuries, services and special requirements, as typed. */
    preferences: optionalText(ENQUIRY_PREFERENCES_MAX_LENGTH),
    /** Other choices the customer made, stored as sent (at most 4 KB). */
    context: z
      .record(z.string(), z.unknown())
      .refine(
        (value) =>
          new TextEncoder().encode(JSON.stringify(value)).length <= ENQUIRY_CONTEXT_MAX_BYTES,
      )
      .optional(),
  })
  .refine(
    (r) =>
      r.end_date === undefined ||
      (r.preferred_date !== undefined &&
        charterDays(r.preferred_date, r.end_date) >= 1 &&
        charterDays(r.preferred_date, r.end_date) <= ENQUIRY_DAYS_MAX),
    {
      path: ["end_date"],
      message: "end_date needs preferred_date, on or after it, 14 days at most",
    },
  );
export type CreateEnquiryRequest = z.input<typeof createEnquiryRequestSchema>;

const enquiryCreatedSchema = z.object({
  enquiry_id: z.string(),
  reference: z.string(),
  status: enquiryStatusSchema,
  created_at: z.string(),
});
export type EnquiryCreated = z.infer<typeof enquiryCreatedSchema>;

/**
 * POST /enquiries → 201, with the customer's bearer token when signed in and no
 * credential for a guest. The body is checked against `createEnquiryRequestSchema`
 * first (a ZodError for anything the backend would refuse). Backend errors: 400
 * validation, `GUESTS_EXCEED_CAPACITY` · 401 invalid Authorization · 403 staff
 * token · 404 `YACHT_NOT_FOUND` · 429 ten a minute per address (`Retry-After`).
 */
export async function createEnquiry(request: CreateEnquiryRequest): Promise<EnquiryCreated> {
  const body = createEnquiryRequestSchema.parse(request);
  return apiClient.post("/enquiries", { ...SLOW_START, body, schema: enquiryCreatedSchema });
}

/** GET /me/enquiries, paged by the backend. */
export function getMyEnquiries(
  params?: EnquiriesParams,
  signal?: AbortSignal,
): Promise<EnquiryList> {
  return apiClient.get("/me/enquiries", {
    ...SLOW_START,
    query: params ? { ...params } : undefined,
    signal,
    schema: enquiryListSchema,
  });
}

/** GET /me/enquiries (first page of up to 100). */
export async function listMyEnquiries(signal?: AbortSignal): Promise<Enquiry[]> {
  const page = await getMyEnquiries({ limit: 100 }, signal);
  return page.items;
}

const enquiryDetailSchema = z.object({
  ...enquiryFields,
  /** Newest version first; drafts never show. */
  proposals: z
    .array(proposalSchema)
    .nullish()
    .transform((v) => v ?? []),
});
export type EnquiryDetail = z.infer<typeof enquiryDetailSchema>;

/** GET /me/enquiries/{ref}: the enquiry with every proposal sent for it. 404 not yours. */
export function getMyEnquiryDetails(ref: string, signal?: AbortSignal): Promise<EnquiryDetail> {
  return apiClient.get(`/me/enquiries/${encodeURIComponent(ref)}`, {
    ...SLOW_START,
    signal,
    schema: enquiryDetailSchema,
  });
}

/** Legacy/convenience alias for getMyEnquiryDetails. */
export function getMyEnquiry(reference: string, signal?: AbortSignal): Promise<EnquiryDetail> {
  return getMyEnquiryDetails(reference, signal);
}

/** GET /me/proposals/{id}. 404 not yours. */
export function getMyProposal(id: string, signal?: AbortSignal): Promise<Proposal> {
  return apiClient.get(proposalPath(id), { ...SLOW_START, signal, schema: proposalSchema });
}

export interface ProposalDecision {
  /** Optional, up to 2000 characters. */
  comment?: string;
}

const acceptResponseSchema = z.object({
  proposal: proposalSchema,
  /**
   * `checkout`: continue with `checkout_session_id` (hold, booking, payment).
   * `staff_follow_up`: this yacht does not book online; staff arrange it.
   */
  next_step: z.enum(["checkout", "staff_follow_up"]),
  checkout_session_id: z.string().nullable(),
  /** Today's price differs from the proposal's: the new total is reviewed at checkout. */
  price_changed: z.boolean(),
});
export type AcceptProposalResponse = z.infer<typeof acceptResponseSchema>;

/**
 * POST /me/proposals/{id}/accept. 409 `PROPOSAL_NOT_OPEN`, or
 * `SLOT_DOUBLE_BOOKED`, `BUFFER_TIME_VIOLATION`, `SLOT_NOT_AVAILABLE`,
 * `PRICE_NOT_AVAILABLE`: a new proposal is needed.
 */
export function acceptProposal(
  id: string,
  decision?: ProposalDecision | string,
): Promise<AcceptProposalResponse> {
  const body =
    typeof decision === "string"
      ? decision.trim()
        ? { comment: decision.trim() }
        : {}
      : decision?.comment?.trim()
        ? { comment: decision.comment.trim() }
        : {};
  return apiClient.post(`${proposalPath(id)}/accept`, {
    ...SLOW_START,
    body,
    schema: acceptResponseSchema,
  });
}

/** POST /me/proposals/{id}/reject. 409 `PROPOSAL_NOT_OPEN`. */
export function rejectProposal(
  id: string,
  decision?: ProposalDecision | string,
): Promise<Proposal> {
  const body =
    typeof decision === "string"
      ? decision.trim()
        ? { comment: decision.trim() }
        : {}
      : decision?.comment?.trim()
        ? { comment: decision.comment.trim() }
        : {};
  return apiClient.post(`${proposalPath(id)}/reject`, {
    ...SLOW_START,
    body,
    schema: proposalSchema,
  });
}
