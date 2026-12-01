import { z } from "zod";

import { adminApiClient } from "./admin-api-client";

/*
 * Enquiries and proposals (backend: /admin/enquiries, /admin/proposals, needs
 * enquiries:read / enquiries:write). A proposal is a priced charter offer in
 * versions: a draft is edited, then sent (published); a sent one is changed by
 * revising it into a new draft. Amounts are paise. Enum-like fields are read
 * as strings so a new backend value doesn't fail the page.
 */

const nullableString = z.string().nullable();
const staffSummary = z.object({ id: z.string(), full_name: z.string() });
const yachtRef = z.object({ id: z.string(), name: z.string(), slug: z.string() });

/** EnquiryDto */
export const enquirySchema = z.object({
  id: z.string(),
  reference: z.string(),
  /** new, in_progress, proposal_sent, accepted, rejected, closed */
  status: z.string(),
  yacht: yachtRef.nullable(),
  /** The first day the customer would like. */
  preferred_date: nullableString,
  /** The last day of a multi-day charter; null for one day. */
  end_date: nullableString.optional().default(null),
  /** Days, both ends counted: 1 without an end date, null without a date. */
  days: z.number().nullable().optional().default(null),
  /** The start the customer would like each day ("HH:mm"); a wish, not checked. */
  preferred_start_time: nullableString.optional().default(null),
  /** preferred_start_time plus duration_minutes, worked out by the backend. */
  preferred_end_time: nullableString.optional().default(null),
  guests: z.number().nullable(),
  /** The daily length the customer has in mind, in minutes. */
  duration_minutes: z.number().nullable().optional().default(null),
  /** What the customer expects to pay, in paise. */
  expected_amount: z.number().nullable().optional().default(null),
  /** Empty when none were given. */
  destinations: z.array(z.string()).default([]),
  occasion: nullableString.default(null),
  budget: nullableString.default(null),
  preferences: nullableString.default(null),
  message: nullableString,
  created_at: z.string(),
  contact: z.object({
    full_name: z.string(),
    email: z.string(),
    phone: z.string().nullable().optional(),
  }),
  /** Set when a signed-in customer sent it. */
  customer_id: nullableString,
  /** The search filters and choices the customer came from, as sent. */
  context: z.record(z.string(), z.unknown()).nullable().default({}),
  assigned_to: staffSummary.nullable(),
  updated_at: z.string(),
});
export type Enquiry = z.infer<typeof enquirySchema>;

/** ProposalDto */
export const proposalSchema = z.object({
  id: z.string(),
  enquiry_id: z.string(),
  enquiry_reference: z.string(),
  version: z.number(),
  /** draft, sent, accepted, rejected, superseded, expired */
  status: z.string(),
  yacht: yachtRef,
  /** The package; null for a custom length. */
  slot_type_id: nullableString,
  slot_type_name: z.string(),
  /** Minutes, when staff proposed a length of their own (slot_type_id is then null); null for a package. */
  duration_minutes: z.number().nullable().default(null),
  /** The first (or only) day. */
  date: z.string(),
  /** The last day of a multi-day proposal; null for one day. */
  end_date: nullableString.optional().default(null),
  days: z.number().optional().default(1),
  /** Every day, in order. */
  dates: z.array(z.string()).optional().default([]),
  /** Start and end, the same every day. */
  start_time: z.string(),
  end_time: z.string(),
  guests: z.number(),
  inclusions: z.array(z.string()),
  /** A note to the customer. */
  message: nullableString,
  terms: nullableString,
  /** As last saved or sent; re-checked when accepted and at checkout. */
  pricing: z.object({
    currency: z.string(),
    /** Every day together: each day's rate added up, a special price, or a custom amount. */
    charter_amount: z.number(),
    /** A package's standard price when last priced; null for a custom length. */
    standard_amount: z.number().nullable().optional().default(null),
    /** A package at a special price a super admin set (dropped if the standard price changes). */
    special_price: z.boolean().optional().default(false),
    addons: z.array(
      z.object({
        addon_id: z.string(),
        name: z.string(),
        quantity: z.number(),
        unit_price: z.number(),
        /** unit_price × quantity × the number of days it is for. */
        amount: z.number(),
        /** The days it is for on a multi-day proposal; null on one day. */
        dates: z.array(z.string()).nullable().optional().default(null),
      }),
    ),
    addons_amount: z.number(),
    subtotal: z.number(),
    /** Null until the GST rate is set. */
    tax_rate: z.number().nullable(),
    tax_amount: z.number().nullable(),
    total_amount: z.number().nullable(),
  }),
  expires_at: nullableString,
  sent_at: nullableString,
  decided_at: nullableString,
  decision_comment: nullableString,
  /** The checkout started when it was accepted. */
  checkout_session_id: nullableString,
  /** The booking made from that checkout, once there is one. */
  booking_id: nullableString.optional().default(null),
  /** pending_payment, confirmed, completed, cancelled, refunded, no_show; null with no booking. */
  booking_status: nullableString.optional().default(null),
  /** True while the booking waits for payment on a live hold. */
  booking_awaiting_payment: z.boolean().optional().default(false),
  created_at: z.string(),
});
export type Proposal = z.infer<typeof proposalSchema>;

/** EnquiryDetailDto */
export const enquiryDetailSchema = enquirySchema.extend({
  /** Every version, newest first. */
  proposals: z.array(proposalSchema),
  /** Staff changes to the enquiry and its proposals, oldest first. */
  history: z.array(
    z.object({ action: z.string(), actor_id: nullableString, created_at: z.string() }),
  ),
});
export type EnquiryDetail = z.infer<typeof enquiryDetailSchema>;

const listSchema = z.object({
  items: z.array(enquirySchema),
  total: z.number(),
  page: z.number(),
  limit: z.number(),
});

export const ENQUIRY_STATUSES = [
  "new",
  "in_progress",
  "proposal_sent",
  "accepted",
  "rejected",
  "closed",
] as const;

export interface EnquiryQuery {
  page?: number;
  /** 1–100 (default 20). */
  limit?: number;
  status?: (typeof ENQUIRY_STATUSES)[number];
  /** A staff member's id, "me" or "none". */
  assigned_to?: string;
  yacht_id?: string;
  /** Reference, name, email or phone. */
  search?: string;
  /** Received on or after (local date). */
  from?: string;
  to?: string;
}

/** UpdateEnquiryDto — only these statuses can be set by hand; the others follow the proposals. */
export interface EnquiryPatch {
  status?: "new" | "in_progress" | "closed";
  /** An active staff member; null unassigns. */
  assigned_to_id?: string | null;
}

/**
 * The charter length: a package of the yacht, or a length of its own with the
 * price of the whole charter. Exactly one. A package may carry a special
 * `charter_amount` (every day together) instead of its standard price; that,
 * and a custom length, are for a super admin only.
 */
export type ProposalLength =
  | { slot_type_id: string; duration_minutes?: never; charter_amount?: number }
  | {
      slot_type_id?: never;
      /** At least 60, back by the latest return time. */
      duration_minutes: number;
      /** Paise, excluding GST, extra guests included; GST and add-ons are added by the server. */
      charter_amount: number;
    };

/** CreateProposalDto */
export type ProposalInput = ProposalLength & ProposalDetails;

/** ProposalAddonChoiceDto */
export interface ProposalAddonChoice {
  addon_id: string;
  quantity: number;
  /** Required on a multi-day charter, left out on one day. */
  dates?: string[];
}

interface ProposalDetails {
  yacht_id: string;
  /** Local date: the first (or only) day. */
  date: string;
  /** The last day of a multi-day charter (after date, 14 days at most in all). */
  end_date?: string;
  /** Any HH:mm within the charter and yacht hours, the same every day. */
  start_time: string;
  guests: number;
  /** On a multi-day charter each add-on needs `dates`: the days it is for. */
  addons?: ProposalAddonChoice[];
  inclusions?: string[];
  /** A note to the customer (4,000 characters). */
  message?: string;
  /** 10,000 characters. */
  terms?: string;
  /** With an offset; left out: 7 days after it is sent; at most 90 days ahead. */
  expires_at?: string;
}

/**
 * UpdateProposalDto (drafts only); null clears message, terms or expires_at.
 * `slot_type_id` switches the draft to a package; `duration_minutes` with
 * `charter_amount` switches it to a custom length.
 */
export type ProposalPatch = Partial<ProposalLength> &
  Partial<Omit<ProposalDetails, "message" | "terms" | "expires_at" | "end_date">> & {
    /** null makes it one day. */
    end_date?: string | null;
    message?: string | null;
    terms?: string | null;
    expires_at?: string | null;
  };

const enquiry = (id: string) => `/admin/enquiries/${encodeURIComponent(id)}`;
const proposal = (id: string) => `/admin/proposals/${encodeURIComponent(id)}`;

/** GET /admin/enquiries */
export function listEnquiries(query: EnquiryQuery = {}, signal?: AbortSignal) {
  return adminApiClient.get("/admin/enquiries", {
    query: { ...query },
    schema: listSchema,
    signal,
  });
}

/** GET /admin/enquiries/{id} — with every proposal version and the history. */
export function getEnquiry(id: string, signal?: AbortSignal): Promise<EnquiryDetail> {
  return adminApiClient.get(enquiry(id), { schema: enquiryDetailSchema, signal });
}

/** PATCH /admin/enquiries/{id} — stage and assignee. 400 INVALID_ENQUIRY_UPDATE. */
export function updateEnquiry(id: string, patch: EnquiryPatch): Promise<Enquiry> {
  return adminApiClient.patch(enquiry(id), { body: patch, schema: enquirySchema });
}

/**
 * POST /admin/enquiries/{id}/proposals (201) — a new draft. 403 for a custom
 * length without bookings:price_override; 409 when the slot can't be proposed
 * or the enquiry is closed.
 */
export function createProposal(enquiryId: string, input: ProposalInput): Promise<Proposal> {
  return adminApiClient.post(`${enquiry(enquiryId)}/proposals`, {
    body: input,
    schema: proposalSchema,
  });
}

/** GET /admin/proposals/{id} */
export function getProposal(id: string, signal?: AbortSignal): Promise<Proposal> {
  return adminApiClient.get(proposal(id), { schema: proposalSchema, signal });
}

/** PATCH /admin/proposals/{id} — drafts only (409 PROPOSAL_NOT_DRAFT). */
export function updateProposal(id: string, patch: ProposalPatch): Promise<Proposal> {
  return adminApiClient.patch(proposal(id), { body: patch, schema: proposalSchema });
}

/** POST /admin/proposals/{id}/publish — sends the draft to the customer. */
export function publishProposal(id: string): Promise<Proposal> {
  return adminApiClient.post(`${proposal(id)}/publish`, { schema: proposalSchema });
}

/** POST /admin/proposals/{id}/revise (201) — a new draft version from a sent one. */
export function reviseProposal(id: string): Promise<Proposal> {
  return adminApiClient.post(`${proposal(id)}/revise`, { schema: proposalSchema });
}
