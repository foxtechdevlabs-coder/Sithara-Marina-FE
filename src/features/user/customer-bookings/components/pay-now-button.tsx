"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";

import {
  primaryButtonClass,
  primaryButtonStyle,
} from "@/features/user/account/components/account-ui";
import { userRoutes } from "@/constants/routes";
import { cx } from "@/lib/cx";
import { payExistingBooking } from "@/features/user/payments/utils/pay-intent";

/**
 * Pays for an existing booking that still waits for payment: the checkout's
 * payment step reads the amount from the booking and reopens Razorpay on the
 * backend's open attempt. Nothing is booked or held again.
 */
export function PayNowButton({ bookingId, className }: { bookingId: string; className?: string }) {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        payExistingBooking(bookingId);
        router.push(userRoutes.checkout);
      }}
      className={cx(primaryButtonClass, className)}
      style={primaryButtonStyle}
    >
      Pay now
      <ArrowRight aria-hidden="true" strokeWidth={1.5} className="size-3.5" />
    </button>
  );
}
