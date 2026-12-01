import { continueBookingPayment } from "@/features/user/checkout/utils/checkout-store";

/**
 * Hands "proceed to payment" from the review page to the payment step that
 * replaces it once the booking exists. Kept in memory only, so a refresh never
 * reopens Razorpay by itself: the customer presses the button again.
 */
const requested = new Set<string>();

export function requestPayment(bookingId: string): void {
  requested.add(bookingId);
}

/** True once for a requested booking, then forgets it. */
export function takePaymentRequest(bookingId: string): boolean {
  return requested.delete(bookingId);
}

/**
 * "Pay now" for an existing booking that waits for payment (from My Bookings or
 * an accepted proposal): the checkout opens its payment step, which opens
 * Razorpay at once. POST /bookings/{id}/payments reuses the attempt already
 * open, so this never makes a second booking, session or order. The caller
 * then navigates to the checkout.
 */
export function payExistingBooking(bookingId: string): void {
  requestPayment(bookingId);
  continueBookingPayment(bookingId);
}
