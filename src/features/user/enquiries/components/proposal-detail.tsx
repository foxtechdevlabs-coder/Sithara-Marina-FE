"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";

import { CharterSummaryCard } from "@/components/user/charter-summary-card";
import {
  AccountHeading,
  AccountNotice,
  buttonRowClass,
  CardTitle,
  DetailRows,
  fieldErrorClass,
  inputClass,
  labelClass,
  primaryButtonClass,
  primaryButtonStyle,
  secondaryButtonClass,
  StatusChip,
} from "@/features/user/account/components/account-ui";
import { QueryFallback } from "@/features/user/account/components/query-fallback";
import { accountErrorMessage } from "@/features/user/account/utils/account-error";
import {
  formatAmount,
  formatHours,
  formatInstantDate,
  formatLongDate,
  formatTimeRange,
  guests,
  minutesBetween,
} from "@/features/user/account/utils/account-format";
import { continueProposalCheckout } from "@/features/user/checkout/utils/checkout-store";
import { payExistingBooking } from "@/features/user/payments/utils/pay-intent";
import { useYachtInfo } from "@/features/user/customer-bookings/hooks/use-yacht-info";
import { userRoutes } from "@/constants/routes";
import { useApiQuery } from "@/hooks/use-api-query";
import { cx } from "@/lib/cx";
import {
  acceptProposal,
  getMyProposal,
  PROPOSAL_COMMENT_MAX,
  rejectProposal,
  type Proposal,
} from "@/services/user/enquiries.service";

import { addonLabel, charterDates, daysLabel, PROPOSAL_STATUS_LABELS } from "../utils/enquiry-view";

const HEADING = { heading: "A proposal,", headingSerif: "made for you." };

const DECISION_ERRORS: Record<string, string> = {
  PROPOSAL_NOT_OPEN:
    "This proposal can no longer be decided: it has expired, been replaced or already been answered.",
  SLOT_DOUBLE_BOOKED:
    "This time is no longer available. Please ask our concierge for a new proposal.",
  BUFFER_TIME_VIOLATION:
    "This time is no longer available. Please ask our concierge for a new proposal.",
  SLOT_NOT_AVAILABLE:
    "This time is no longer available. Please ask our concierge for a new proposal.",
  PRICE_NOT_AVAILABLE:
    "This charter can’t be priced right now. Please ask our concierge for a new proposal.",
};

/** One proposal (GET /me/proposals/{id}), to accept or decline while it is open. */
export function ProposalDetail({ proposalId }: { proposalId: string }) {
  const query = useApiQuery((signal) => getMyProposal(proposalId, signal), proposalId);

  if (!query.data) {
    return (
      <>
        <AccountHeading {...HEADING} />
        <QueryFallback
          query={query}
          loadingLabel="Loading your proposal"
          notFoundMessage="We couldn’t find this proposal in your account."
        />
      </>
    );
  }

  return <ProposalBody proposal={query.data} onChange={query.setData} onReload={query.reload} />;
}

type Decision =
  | { kind: "idle" }
  | { kind: "confirm-reject" }
  | { kind: "sending"; action: "accept" | "reject" }
  | { kind: "error"; message: string }
  | { kind: "follow-up"; priceChanged: boolean }
  | { kind: "declined" };

/**
 * The charter's length as the customer should see it: a custom proposal has a
 * length of its own (no package), a package has its name. "5 hours" etc.
 */
export function proposalLength(p: Proposal): { name: string; duration: string | null } {
  const minutes = p.duration_minutes ?? (minutesBetween(p.start_time, p.end_time) || null);
  return {
    name: p.duration_minutes !== null || !p.slot_type_name ? "Custom charter" : p.slot_type_name,
    duration: minutes ? formatHours(minutes) : null,
  };
}

/**
 * What an accepted proposal offers next, from the booking the backend reports:
 * - no booking yet → checkout, on the session the backend started;
 * - a booking waiting for payment on a live hold (`booking_awaiting_payment`,
 *   e.g. after a cancelled or failed attempt) → pay that booking. Its payment
 *   step reads the amount from the booking and reuses the open attempt; the
 *   session's review page would place a hold and create a booking again;
 * - a hold that ended unpaid → the checkout again, which can hold the charter
 *   anew on the same session (the backend then makes a new booking); nothing
 *   to pay, and the old booking is no longer shown in the account;
 * - any other booking → its status, with a link to it.
 * `booking_status` stays `pending_payment` after a hold ends unpaid, so only
 * `booking_awaiting_payment` allows paying.
 */
export type ProposalNextStep =
  | { kind: "none" }
  | { kind: "checkout"; sessionId: string; holdEnded?: true }
  | { kind: "pay"; bookingId: string }
  | { kind: "ended"; label: string; text: string }
  | { kind: "booking"; bookingId: string; label: string; text: string };

const HOLD_ENDED = {
  label: "Hold ended · not booked",
  text: "Payment wasn’t completed before the hold on this charter ended, so it isn’t booked and nothing was charged. Ask our concierge for a new proposal.",
};

const BOOKING_STATUS_VIEW: Record<string, { label: string; text: string }> = {
  confirmed: {
    label: "Booking confirmed",
    text: "Your payment was received and the charter is booked.",
  },
  completed: { label: "Charter completed", text: "This charter has taken place. Thank you." },
  cancelled: { label: "Booking cancelled", text: "This booking was cancelled." },
  refunded: { label: "Booking refunded", text: "This booking was refunded." },
  no_show: { label: "Marked as no-show", text: "This charter was marked as a no-show." },
};

export function proposalNextStep(p: Proposal): ProposalNextStep {
  if (p.status !== "accepted") return { kind: "none" };
  if (p.booking_id === null) {
    return p.checkout_session_id
      ? { kind: "checkout", sessionId: p.checkout_session_id }
      : { kind: "none" };
  }
  if (p.booking_awaiting_payment) return { kind: "pay", bookingId: p.booking_id };
  if (p.booking_status === "pending_payment") {
    return p.checkout_session_id
      ? { kind: "checkout", sessionId: p.checkout_session_id, holdEnded: true }
      : { kind: "ended", ...HOLD_ENDED };
  }
  const view = BOOKING_STATUS_VIEW[p.booking_status ?? ""] ?? {
    label: "Booking",
    text: "See your booking for its current status.",
  };
  return { kind: "booking", bookingId: p.booking_id, ...view };
}

function ProposalBody({
  proposal,
  onChange,
  onReload,
}: {
  proposal: Proposal;
  onChange: (proposal: Proposal) => void;
  onReload: () => void;
}) {
  const id = useId();
  const router = useRouter();
  const yacht = useYachtInfo(proposal.yacht?.slug);
  const [comment, setComment] = useState("");
  const [decision, setDecision] = useState<Decision>({ kind: "idle" });
  const isSending = useRef(false);
  const { pricing } = proposal;
  const amount = (value: number) => formatAmount(value, pricing.currency);
  const isOpen = proposal.status === "sent";
  const next = proposalNextStep(proposal);
  const multiDay = proposal.days > 1;
  const length = proposalLength(proposal);
  const commentError =
    comment.length > PROPOSAL_COMMENT_MAX
      ? `Please keep your comment under ${PROPOSAL_COMMENT_MAX} characters.`
      : null;

  const decide = async (action: "accept" | "reject") => {
    if (isSending.current || commentError) return; // one decision, however often it is clicked
    isSending.current = true;
    setDecision({ kind: "sending", action });
    try {
      if (action === "reject") {
        onChange(await rejectProposal(proposal.id, comment));
        setDecision({ kind: "declined" });
        return;
      }
      const result = await acceptProposal(proposal.id, comment);
      onChange(result.proposal);
      if (result.next_step === "checkout" && result.checkout_session_id) {
        // Continue in the existing checkout, on the session the backend started; a
        // changed price is announced there before paying.
        continueProposalCheckout(result.checkout_session_id, result.price_changed);
        router.push(userRoutes.checkout);
        return;
      }
      setDecision({ kind: "follow-up", priceChanged: result.price_changed });
    } catch (error) {
      setDecision({
        kind: "error",
        message: accountErrorMessage(
          error,
          "We couldn’t send your decision just now. Please try again.",
          DECISION_ERRORS,
        ),
      });
      onReload(); // the proposal may have changed (e.g. expired) meanwhile
    } finally {
      isSending.current = false;
    }
  };

  const sending = decision.kind === "sending";

  return (
    <>
      <AccountHeading
        {...HEADING}
        subtitle={`Enquiry ${proposal.enquiry_reference} · Proposal ${proposal.version}`}
      />
      <StatusChip tone={isOpen ? "forest" : "pearl"} className="mt-7 lg:mt-8">
        {PROPOSAL_STATUS_LABELS[proposal.status]}
      </StatusChip>

      {/* Details, then the decision, on the left; the summary card spans both on the
          right, so nothing waits below the (tall) card. Phones: details, card, decision. */}
      <div className="mt-8 grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,21.5rem)] xl:grid-rows-[auto_1fr] xl:gap-x-8 xl:gap-y-8">
        <article className="min-w-0 xl:col-start-1 xl:row-start-1">
          <DetailRows
            rows={[
              { label: "Yacht", value: proposal.yacht?.name ?? "Charter" },
              multiDay
                ? {
                    label: "Dates",
                    value: `${charterDates(proposal.date, proposal.end_date)} (${daysLabel(proposal.days)})`,
                  }
                : { label: "Date", value: formatLongDate(proposal.date) },
              { label: "Charter", value: length.name },
              ...(length.duration
                ? [{ label: multiDay ? "Duration, each day" : "Duration", value: length.duration }]
                : []),
              {
                label: multiDay ? "Charter time, each day" : "Charter time",
                value: formatTimeRange(proposal.start_time, proposal.end_time),
              },
              { label: "Your company", value: guests(proposal.guests) },
              ...(proposal.expires_at && isOpen
                ? [{ label: "Open until", value: formatInstantDate(proposal.expires_at) }]
                : []),
            ]}
          />

          {proposal.inclusions.length ? (
            <section className="mt-8">
              <CardTitle>Included</CardTitle>
              <ul className="text-body mt-3 list-disc space-y-1 pl-5 text-[13px] leading-[1.5]">
                {proposal.inclusions.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {proposal.message ? (
            <AccountNotice label="A note from our concierge" className="mt-8">
              {proposal.message}
            </AccountNotice>
          ) : null}
          {proposal.terms ? (
            <AccountNotice label="Terms" className="mt-5">
              {proposal.terms}
            </AccountNotice>
          ) : null}
          {proposal.decision_comment && !isOpen ? (
            <AccountNotice label="Your comment" className="mt-5">
              {proposal.decision_comment}
            </AccountNotice>
          ) : null}
        </article>

        <div className="min-w-0 xl:col-start-2 xl:row-span-2 xl:row-start-1 xl:self-start">
          <CharterSummaryCard
            tone="dark"
            yachtName={proposal.yacht?.name ?? "Charter"}
            subtitle={[yacht?.departureCity, length.name].filter(Boolean).join(" · ")}
            imageUrl={yacht?.imageUrl}
            facts={[
              multiDay
                ? { label: "Dates", value: charterDates(proposal.date, proposal.end_date) }
                : { label: "Departure", value: formatLongDate(proposal.date) },
              {
                label: multiDay ? "Time, each day" : "Time",
                value: formatTimeRange(proposal.start_time, proposal.end_time),
              },
              ...(length.duration ? [{ label: "Duration", value: length.duration }] : []),
              { label: "Your company", value: guests(proposal.guests) },
            ]}
            prices={[
              {
                label: multiDay
                  ? `Private charter · ${daysLabel(proposal.days)}`
                  : "Private charter",
                value: amount(pricing.charter_amount),
              },
              ...pricing.addons.map((addon) => ({
                label: addonLabel(addon),
                value: amount(addon.amount),
              })),
              ...(pricing.tax_amount !== null
                ? [
                    {
                      label: pricing.tax_rate === null ? "GST" : `GST (${pricing.tax_rate}%)`,
                      value: amount(pricing.tax_amount),
                    },
                  ]
                : []),
            ]}
            total={pricing.total_amount === null ? null : amount(pricing.total_amount)}
            note="All amounts in INR. The price is checked again when you accept and at checkout."
          />
        </div>

        <div className="flex min-w-0 flex-col items-stretch gap-8 xl:col-start-1 xl:row-start-2">
      {decision.kind === "follow-up" ? (
        <AccountNotice label="Thank you — proposal accepted">
          Our concierge will contact you to complete your booking.
          {decision.priceChanged
            ? " Today’s price differs from the proposal; we will confirm it with you."
            : ""}
        </AccountNotice>
      ) : null}

      {decision.kind === "declined" ? (
        <AccountNotice label="You’ve declined this proposal">
          Thank you for letting us know. No booking has been made. Our concierge can prepare another
          proposal for you: reply to them or send a new enquiry.
        </AccountNotice>
      ) : null}

      {next.kind === "booking" ? (
        <AccountNotice label={next.label}>
          {next.text}
          <span className="mt-4 block">
            <Link
              href={userRoutes.accountBooking(next.bookingId)}
              className={primaryButtonClass}
              style={primaryButtonStyle}
            >
              View your booking
              <ArrowRight aria-hidden="true" strokeWidth={1.5} className="size-3.5" />
            </Link>
          </span>
        </AccountNotice>
      ) : null}

      {next.kind === "ended" ? (
        <AccountNotice label={next.label}>
          {next.text}
        </AccountNotice>
      ) : null}

      {next.kind === "checkout" || next.kind === "pay" ? (
        <AccountNotice
          label={next.kind === "checkout" && next.holdEnded ? "Hold ended · not booked" : "Proposal accepted"}
        >
          {next.kind === "pay"
            ? "Your charter is held and waiting for payment. It’s booked once payment succeeds."
            : next.holdEnded
              ? "Your earlier hold ended before payment, so nothing was charged. Continue to checkout to hold the charter again and pay. If it’s no longer available, our concierge can send a new proposal."
              : "Continue to checkout to hold the charter and pay; it’s booked only once payment succeeds."}
          <span className="mt-4 block">
            <button
              type="button"
              onClick={() => {
                if (next.kind === "pay") {
                  // The existing booking's payment: its amount, its open attempt.
                  payExistingBooking(next.bookingId);
                } else {
                  continueProposalCheckout(next.sessionId, false);
                }
                router.push(userRoutes.checkout);
              }}
              className={primaryButtonClass}
              style={primaryButtonStyle}
            >
              {next.kind === "pay" ? "Pay now" : "Continue to checkout"}
              <ArrowRight aria-hidden="true" strokeWidth={1.5} className="size-3.5" />
            </button>
          </span>
        </AccountNotice>
      ) : null}

      {isOpen ? (
        <section aria-labelledby={`${id}-decide`} className="max-w-[40rem]">
          <CardTitle>
            <span id={`${id}-decide`}>Your decision</span>
          </CardTitle>
          <label htmlFor={`${id}-comment`} className={cx(labelClass, "mt-5")}>
            A comment for our concierge · optional
          </label>
          <textarea
            id={`${id}-comment`}
            value={comment}
            rows={2}
            disabled={sending}
            aria-invalid={commentError ? true : undefined}
            aria-describedby={commentError ? `${id}-comment-error` : undefined}
            onChange={(event) => setComment(event.target.value)}
            className={cx(inputClass, "h-auto min-h-[55px] resize-y py-4 leading-snug")}
          />
          {commentError ? (
            <p id={`${id}-comment-error`} className={fieldErrorClass}>
              {commentError}
            </p>
          ) : null}
          {decision.kind === "error" ? (
            <p role="alert" className={fieldErrorClass}>
              {decision.message}
            </p>
          ) : null}
          {decision.kind === "confirm-reject" ? (
            <p role="status" className="text-body mt-4 text-[13px]">
              Decline this proposal? You can still ask our concierge for a new one.
            </p>
          ) : null}

          <div className={cx(buttonRowClass, "mt-6")}>
            <button
              type="button"
              onClick={() => void decide("accept")}
              disabled={sending}
              className={primaryButtonClass}
              style={primaryButtonStyle}
            >
              {sending && decision.action === "accept" ? "Accepting…" : "Accept proposal"}
              <ArrowRight aria-hidden="true" strokeWidth={1.5} className="size-3.5" />
            </button>
            <button
              type="button"
              onClick={() =>
                decision.kind === "confirm-reject"
                  ? void decide("reject")
                  : setDecision({ kind: "confirm-reject" })
              }
              disabled={sending}
              className={secondaryButtonClass}
            >
              {sending && decision.action === "reject"
                ? "Declining…"
                : decision.kind === "confirm-reject"
                  ? "Yes, decline"
                  : "Decline"}
            </button>
          </div>
        </section>
      ) : null}

      <div className={buttonRowClass}>
        <Link
          href={userRoutes.accountEnquiry(proposal.enquiry_reference)}
          className={secondaryButtonClass}
        >
          Back to enquiry
        </Link>
      </div>
        </div>
      </div>
    </>
  );
}
