"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";

import { cx } from "@/lib/cx";

import { pageCount, pageNumbers } from "../utils/paging";

/** The same square buttons as the account's other lists (enquiries, cancellations). */
const step =
  "inline-flex size-[44px] items-center justify-center border border-[#0d1b2a] text-[14px] tabular-nums transition-colors enabled:hover:bg-[#0d1b2a] enabled:hover:text-white disabled:cursor-not-allowed disabled:opacity-35";

/**
 * Previous, page numbers and Next over the backend's pages of bookings. Hidden
 * when everything fits on one page.
 */
export function BookingsPagination({
  page,
  perPage,
  total,
  onPage,
  disabled = false,
}: {
  page: number;
  perPage: number;
  total: number;
  onPage: (page: number) => void;
  disabled?: boolean;
}) {
  const pages = pageCount(total, perPage);
  if (pages <= 1) return null;
  return (
    <nav aria-label="Bookings pages" className="mt-8 flex flex-wrap items-center gap-2 sm:gap-3">
      <button
        type="button"
        aria-label="Previous page"
        disabled={disabled || page <= 1}
        onClick={() => onPage(page - 1)}
        className={step}
      >
        <ArrowLeft aria-hidden="true" strokeWidth={1.5} className="size-4" />
      </button>
      {pageNumbers(page, pages).map((item, index) =>
        item === "gap" ? (
          <span key={`gap-${index}`} aria-hidden="true" className="px-1 text-[14px] text-[#4a4f55]">
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-label={`Page ${item}`}
            aria-current={item === page ? "page" : undefined}
            disabled={disabled}
            onClick={() => item !== page && onPage(item)}
            className={cx(step, item === page && "bg-[#0d1b2a] text-white")}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        aria-label="Next page"
        disabled={disabled || page >= pages}
        onClick={() => onPage(page + 1)}
        className={step}
      >
        <ArrowRight aria-hidden="true" strokeWidth={1.5} className="size-4" />
      </button>
      <p className="sr-only" aria-live="polite">
        Page {page} of {pages}
      </p>
    </nav>
  );
}
