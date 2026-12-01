import { z } from "zod";

import { apiClient } from "@/services/http/api-client";

/*
 * A booking's tax invoice. Amounts are paise. The endpoint takes the booking's
 * id (UUID, from GET /me/bookings/{ref}), not its reference.
 */

const invoiceSchema = z.object({
  id: z.string(),
  booking_id: z.string(),
  invoice_number: z.string().nullable(),
  financial_year: z.string(),
  /** generated: `download_url` works · pending_generation: call again · pending_configuration: not set up yet. */
  status: z.enum(["pending_configuration", "pending_generation", "generated"]),
  provider: z.object({
    legal_name: z.string().nullable(),
    gstin: z.string().nullable(),
    address: z.string().nullable(),
  }),
  customer: z.object({ name: z.string(), email: z.string(), phone: z.string().nullable() }),
  charter_price_paise: z.number(),
  addons_price_paise: z.number(),
  gst_rate_applied: z.number(),
  gst_amount_paise: z.number(),
  /** What was paid, less any refunds on a revised invoice. */
  total_amount_paise: z.number(),
  /** Refunds given back by this invoice's date, GST included; 0 on the first invoice. */
  refunded_paise: z.number().optional().default(0),
  /** The GST inside refunded_paise. */
  refund_gst_paise: z.number().optional().default(0),
  /** The invoice this revised one replaces after a refund; null on the first. */
  revises_invoice_id: z.string().nullable().optional().default(null),
  payment_method: z.enum(["gateway", "cash", "bank_transfer"]).nullable(),
  payment_reference: z.string().nullable(),
  /** A signed link to the PDF, valid for one hour. */
  download_url: z.string().nullable(),
  created_at: z.string(),
});
export type Invoice = z.infer<typeof invoiceSchema>;

/**
 * GET /bookings/{id}/invoice. 404 `BOOKING_NOT_FOUND` (unknown or another
 * customer's) · 409 `INVOICE_NOT_AVAILABLE` (the booking is not confirmed).
 */
export function getBookingInvoice(bookingId: string, signal?: AbortSignal): Promise<Invoice> {
  return apiClient.get(`/bookings/${encodeURIComponent(bookingId)}/invoice`, {
    signal,
    schema: invoiceSchema,
  });
}
