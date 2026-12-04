"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import {
  AccountHeading,
  AccountNotice,
  type AccountHeadingProps,
  Card,
  MetaLines,
  primaryButtonClass,
  primaryButtonStyle,
  secondaryButtonClass,
} from "@/features/user/account/components/account-ui";
import { QueryFallback } from "@/features/user/account/components/query-fallback";
import { CANCELLATION_STATUS_LABELS } from "@/features/user/cancellations/utils/cancellation-view";
import { userRoutes } from "@/constants/routes";
import { useApiQuery } from "@/hooks/use-api-query";
import { listMyCancellationRequests } from "@/services/user/cancellations.service";
import {
  getMyBooking,
  listAllMyBookings,
  listMyBookings,
} from "@/services/user/customer-bookings.service";
import { listMyEnquiries } from "@/services/user/enquiries.service";
import { fetchMyProfile } from "@/features/user/account/my-profile";

import { splitPastBookings } from "../utils/booking-view";
import { BOOKINGS_PER_PAGE, pageCount, pageSlice } from "../utils/paging";

import { BookingCard } from "./booking-card";
import { BookingsPagination } from "./bookings-pagination";
import { BookingsTabs, type BookingsTabsProps } from "./bookings-tabs";
import { CancelledJourneyCard, PastJourneyCard } from "./past-journey-cards";

/** Upcoming, whatever the page: the greeting's name, a ready proposal, pending cancellation requests. */
async function loadUpcomingExtras(signal: AbortSignal) {
  const [profile, enquiries, pendingRequests] = await Promise.all([
    fetchMyProfile(),
    listMyEnquiries(signal),
    listMyCancellationRequests("pending", signal),
  ]);
  return { profile, enquiries, pendingRequests };
}

/** One page of bookings, from the backend's own paging (GET /me/bookings?page=…&limit=…). */
const loadBookingsPage = (timeframe: "upcoming" | "past", page: number, signal: AbortSignal) =>
  listMyBookings(timeframe, signal, { page, limit: BOOKINGS_PER_PAGE });

/**
 * Upcoming, one page: its bookings, and which of them the backend would accept a
 * cancellation request for now (`can_request_cancellation` on GET /me/bookings/{ref}).
 * A booking that can't be read (e.g. an unpaid hold that just ended) is not offered.
 */
async function loadUpcomingPage(page: number, signal: AbortSignal) {
  const result = await loadBookingsPage("upcoming", page, signal);
  const eligible = await Promise.all(
    result.items.map((booking) =>
      getMyBooking(booking.reference, signal).then(
        (detail) => detail.can_request_cancellation,
        () => false,
      ),
    ),
  );
  const cancellable = new Set(
    result.items.filter((_, index) => eligible[index]).map((booking) => booking.id),
  );
  return { ...result, cancellable };
}

/**
 * Every past booking, split into journeys and cancelled ones. GET /me/bookings
 * has no status filter (only `timeframe`), and `past` mixes completed, no-show,
 * cancelled and refunded bookings, so the whole list is read and each tab pages
 * its own side. Both tabs share this one read.
 */
async function loadPastBookings(signal: AbortSignal) {
  return splitPastBookings(await listAllMyBookings("past", signal));
}

/** The page shown, and a way to change it that brings the list back into view. */
function useBookingsPage() {
  const [page, setPage] = useState(1);
  const topRef = useRef<HTMLDivElement>(null);
  const goTo = (next: number) => {
    setPage(next);
    topRef.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  };
  return { page, setPage, goTo, topRef };
}

/**
 * A page left empty (bookings moved on since, e.g. one was cancelled) falls back
 * to the last page that has bookings, or the first.
 */
function useEmptyPageFallback(
  loaded: { itemCount: number; total: number } | null,
  page: number,
  setPage: (page: number) => void,
) {
  const itemCount = loaded?.itemCount;
  const total = loaded?.total;
  useEffect(() => {
    if (itemCount === undefined || total === undefined || itemCount > 0 || page === 1) return;
    setPage(total > 0 ? pageCount(total, BOOKINGS_PER_PAGE) : 1);
  }, [itemCount, total, page, setPage]);
}

/* Each view's heading and tabs, as in its Figma frame. */

const UPCOMING_TABS: BookingsTabsProps = { current: "upcoming" };
// The same four tabs, in the same order, on every view: opening one never hides
// or moves the others.
const PAST_TABS: BookingsTabsProps = { current: "past" };
const CANCELLED_TABS: BookingsTabsProps = { current: "cancelled" };

const HEADINGS = {
  /** C17 */
  upcoming: (firstName?: string): AccountHeadingProps => ({
    heading: "Your next",
    headingSerif: "horizon.",
    subtitle: `Welcome back${firstName ? `, ${firstName}` : ""}. Everything for your time on the water.`,
  }),
  /** C37 */
  upcomingEmpty: {
    heading: "Your first horizon",
    headingSerif: "is waiting.",
    subtitle: "Your upcoming journeys will appear here once confirmed.",
  },
  /** C18 */
  past: {
    heading: "Journeys worth",
    headingSerif: "remembering.",
    subtitle: "Your previous time on the water, together in one place.",
  },
  /** Cancelled charters, as in C50, on their own. */
  cancelled: {
    heading: "Cancelled",
    headingSerif: "journeys.",
    subtitle: "Charters you cancelled, with their refunds and payment records kept separately.",
  },
} satisfies Record<string, AccountHeadingProps | ((name?: string) => AccountHeadingProps)>;

/**
 * "My bookings": upcoming charters (Figma C17, empty C37), past journeys (C18:
 * completed or no-show) or cancelled journeys (C50's cards), each its own tab.
 */
export function MyBookings({ tab }: { tab: "upcoming" | "past" | "cancelled" }) {
  if (tab === "past") return <PastBookings />;
  if (tab === "cancelled") return <CancelledBookings />;
  return <UpcomingBookings />;
}

function UpcomingBookings() {
  const extras = useApiQuery(loadUpcomingExtras, "my-bookings:upcoming:extras");
  const { page, setPage, goTo, topRef } = useBookingsPage();
  const list = useApiQuery(
    (signal) => loadUpcomingPage(page, signal),
    `my-bookings:upcoming:${page}`,
  );
  useEmptyPageFallback(
    list.data ? { itemCount: list.data.items.length, total: list.data.total } : null,
    page,
    setPage,
  );

  if (!extras.data || !list.data) {
    return (
      <>
        <AccountHeading {...HEADINGS.upcoming()} />
        <BookingsTabs {...UPCOMING_TABS} />
        <QueryFallback
          query={!extras.data && !extras.loading ? extras : list}
          loadingLabel="Loading your bookings"
        />
      </>
    );
  }

  const { profile, enquiries, pendingRequests } = extras.data;
  const { items: bookings, total, cancellable } = list.data;
  const proposal = enquiries.find((enquiry) => enquiry.status === "proposal_sent");
  const firstName = profile.fullName.trim().split(/\s+/)[0];

  return (
    <>
      <AccountHeading {...(total ? HEADINGS.upcoming(firstName) : HEADINGS.upcomingEmpty)} />
      <BookingsTabs {...UPCOMING_TABS} />

      <div ref={topRef} className="mt-6 scroll-mt-24 space-y-5 lg:mt-8">
        {total === 0 ? (
          <>
            <Card title="There is time for something wonderful.">
              <MetaLines
                lines={["Explore the collection or begin a conversation with our concierge."]}
              />
            </Card>
            <div className="flex flex-col items-start gap-4 sm:flex-row">
              <Link
                href={userRoutes.yachts}
                className={primaryButtonClass}
                style={primaryButtonStyle}
              >
                Explore the yachts
                <ArrowRight aria-hidden="true" strokeWidth={1.5} className="size-3.5" />
              </Link>
              <Link href={userRoutes.planCharter} className={secondaryButtonClass}>
                Plan your charter
              </Link>
            </div>
          </>
        ) : (
          <>
            {bookings.map((booking, index) => (
              <BookingCard
                key={booking.id}
                booking={booking}
                isFirst={page === 1 && index === 0}
                actionLabel="View your charter"
                canCancel={cancellable.has(booking.id)}
                status={
                  pendingRequests.some((request) => request.booking_reference === booking.reference)
                    ? CANCELLATION_STATUS_LABELS.pending
                    : undefined
                }
              />
            ))}
            <BookingsPagination
              page={page}
              perPage={BOOKINGS_PER_PAGE}
              total={total}
              onPage={goTo}
              disabled={list.loading}
            />
          </>
        )}

        {proposal ? (
          <>
            <AccountNotice label="A personal proposal awaits">
              Your enquiry {proposal.reference} has a proposal ready to review.
            </AccountNotice>
            <Link
              href={userRoutes.accountEnquiry(proposal.reference)}
              className={secondaryButtonClass}
            >
              Review proposal
            </Link>
          </>
        ) : null}
      </div>
    </>
  );
}

/**
 * Past Journey: charters that took place (completed, or a no-show), never a
 * cancelled one. Paged here, from the whole past list (see `loadPastBookings`).
 */
function PastBookings() {
  const { page, setPage, goTo, topRef } = useBookingsPage();
  const query = useApiQuery(loadPastBookings, "my-bookings:past:all");
  const journeys = query.data?.journeys;
  useEmptyPageFallback(
    journeys
      ? {
          itemCount: pageSlice(journeys, page, BOOKINGS_PER_PAGE).length,
          total: journeys.length,
        }
      : null,
    page,
    setPage,
  );

  if (!journeys) {
    return (
      <>
        <AccountHeading {...HEADINGS.past} />
        <BookingsTabs {...PAST_TABS} />
        <QueryFallback query={query} loadingLabel="Loading your journeys" />
      </>
    );
  }

  const shown = pageSlice(journeys, page, BOOKINGS_PER_PAGE);

  // C18
  return (
    <>
      <AccountHeading {...HEADINGS.past} />
      <BookingsTabs {...PAST_TABS} />
      <div ref={topRef} className="mt-6 scroll-mt-24 space-y-5 lg:mt-8">
        {shown.map((booking) => (
          <PastJourneyCard key={booking.id} booking={booking} />
        ))}
        <BookingsPagination
          page={page}
          perPage={BOOKINGS_PER_PAGE}
          total={journeys.length}
          onPage={goTo}
        />
        <Card
          title={journeys.length ? "Your next chapter begins here." : "Your first chapter awaits."}
        >
          <MetaLines lines={["When you are ready, we will help you find a new horizon."]} />
        </Card>
        <Link href={userRoutes.yachts} className={primaryButtonClass} style={primaryButtonStyle}>
          Explore the yachts
          <ArrowRight aria-hidden="true" strokeWidth={1.5} className="size-3.5" />
        </Link>
      </div>
    </>
  );
}

/**
 * Cancelled Journey (Figma C50's cards): cancelled bookings only, each with its
 * refund. The refund records come from each booking's detail, read for the page shown.
 */
function CancelledBookings() {
  const { page, setPage, goTo, topRef } = useBookingsPage();
  const list = useApiQuery(loadPastBookings, "my-bookings:past:all");
  const cancelled = list.data?.cancelled;
  const shown = cancelled ? pageSlice(cancelled, page, BOOKINGS_PER_PAGE) : [];
  const references = shown.map((booking) => booking.reference);
  const details = useApiQuery(
    (signal) => Promise.all(references.map((reference) => getMyBooking(reference, signal))),
    `my-bookings:cancelled:${references.join(",")}`,
  );
  useEmptyPageFallback(
    cancelled ? { itemCount: shown.length, total: cancelled.length } : null,
    page,
    setPage,
  );

  const failed = !list.data ? list : details;
  // Until the details of the bookings shown have arrived (not those of an empty first pass).
  const ready = details.data !== undefined && details.data.length === shown.length;
  if (!cancelled || !details.data || !ready) {
    return (
      <>
        <AccountHeading {...HEADINGS.cancelled} />
        <BookingsTabs {...CANCELLED_TABS} />
        <QueryFallback query={failed} loadingLabel="Loading your cancelled journeys" />
      </>
    );
  }

  return (
    <>
      <AccountHeading {...HEADINGS.cancelled} />
      <BookingsTabs {...CANCELLED_TABS} />
      <div ref={topRef} className="mt-6 scroll-mt-24 space-y-5 lg:mt-8">
        {cancelled.length === 0 ? (
          <Card title="You have no cancelled journeys.">
            <MetaLines lines={["Any charter you cancel appears here, with its refund."]} />
          </Card>
        ) : (
          details.data.map((booking) => (
            <CancelledJourneyCard key={booking.id} booking={booking} />
          ))
        )}
        <BookingsPagination
          page={page}
          perPage={BOOKINGS_PER_PAGE}
          total={cancelled.length}
          onPage={goTo}
          disabled={details.loading}
        />
        <Link href={userRoutes.planCharter} className={primaryButtonClass} style={primaryButtonStyle}>
          Plan a new journey
        </Link>
      </div>
    </>
  );
}
