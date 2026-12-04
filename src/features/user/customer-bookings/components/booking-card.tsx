"use client";

import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import {
  Card,
  CardTitle,
  MetaLines,
  primaryButtonClass,
  primaryButtonStyle,
  secondaryButtonClass,
  StatusChip,
  textButtonClass,
} from "@/features/user/account/components/account-ui";
import {
  formatLongDate,
  formatTimeRange,
  guests,
} from "@/features/user/account/utils/account-format";
import { userRoutes } from "@/constants/routes";
import type { BookingSummary } from "@/services/user/customer-bookings.service";

import { useYachtInfo } from "../hooks/use-yacht-info";
import { bookingStatusLabel, charterDayText, payableBookingId } from "../utils/booking-view";
import { PayNowButton } from "./pay-now-button";

/** A booking in the "My bookings" list: title, details, photo, status and its link. */
export function BookingCard({
  booking,
  actionLabel,
  isFirst = false,
  status,
  canCancel = false,
}: {
  booking: BookingSummary;
  actionLabel: string;
  /** The first card's photo is likely above the fold. */
  isFirst?: boolean;
  /** Replaces the booking status, e.g. "Cancellation under review" (pearl). */
  status?: string;
  /** The backend would accept a cancellation request now (`can_request_cancellation`). */
  canCancel?: boolean;
}) {
  const yacht = useYachtInfo(booking.yacht.slug);
  // Read once: the backend's deadline still decides when Pay now is pressed.
  const [openedAt] = useState(() => Date.now());
  const payBookingId = payableBookingId(booking, openedAt);

  return (
    <Card as="article">
      <CardTitle>
        {booking.yacht.name}&nbsp;·&nbsp;{formatLongDate(booking.date)}
      </CardTitle>
      <MetaLines
        lines={[
          [
            formatTimeRange(booking.start_time, booking.end_time),
            yacht?.departureCity,
            guests(booking.guest_count),
          ]
            .filter(Boolean)
            .join(" · "),
          booking.charter ? `${booking.reference} · ${charterDayText(booking)}` : booking.reference,
        ]}
      />
      {yacht?.imageUrl ? (
        <div className="bg-pearl relative mt-4 aspect-[4/3] w-full overflow-hidden sm:aspect-[2.75/1]">
          <Image
            src={yacht.imageUrl}
            alt={`${booking.yacht.name} at sea`}
            fill
            sizes="(min-width: 1024px) 60vw, 100vw"
            preload={isFirst}
            // Backend photo hosts are not in next.config's image allow-list.
            unoptimized
            className="object-cover"
          />
        </div>
      ) : null}
      <StatusChip className="mt-3" tone={status ? "pearl" : "forest"}>
        {status ?? bookingStatusLabel(booking, openedAt)}
      </StatusChip>
      {payBookingId ? (
        // Still waiting for payment on a live hold (e.g. a cancelled or failed attempt).
        <div className="mt-2 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <PayNowButton bookingId={payBookingId} />
          <Link href={userRoutes.accountBooking(booking.reference)} className={secondaryButtonClass}>
            {actionLabel}
          </Link>
        </div>
      ) : (
        <Link
          href={userRoutes.accountBooking(booking.reference)}
          className={`${primaryButtonClass} mt-2`}
          style={primaryButtonStyle}
        >
          {actionLabel}
          <ArrowRight aria-hidden="true" strokeWidth={1.5} className="size-3.5" />
        </Link>
      )}
      {canCancel ? (
        // Its own action: the existing cancellation flow, which shows what would be
        // refunded and asks for confirmation before the request is sent.
        <Link
          href={userRoutes.accountBookingCancel(booking.reference)}
          className={`${textButtonClass} mt-1`}
        >
          Cancel booking
        </Link>
      ) : null}
    </Card>
  );
}
