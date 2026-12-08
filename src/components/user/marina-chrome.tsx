import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { Route } from "next";
import type { CSSProperties, ReactNode } from "react";
import { preconnect } from "react-dom";

import { SectionLink } from "@/components/user/section-link";
import { siteConfig } from "@/config/site";
import { userRoutes } from "@/constants/routes";
import { gmailComposeUrl } from "@/lib/gmail-compose";

/*
 * Shared chrome for the Figma-designed pages (yacht details, plan your charter):
 * colour tokens, fonts, logo and footer. The header is the shared `SiteHeader`.
 */

export const NAVY = "#0b1a2e";
export const INK = "#0d1b2a"; // headings, primary text
export const SANS: CSSProperties = {
  fontFamily: "'Switzer', ui-sans-serif, system-ui, sans-serif",
};
export const SERIF: CSSProperties = { fontFamily: "'Instrument Serif', Georgia, serif" };

// Footer items link to a page, or to the home page section that covers them
// (by its heading's id). Items with neither render as plain text (same styling)
// until their destination is published: Life on board, and the destinations the
// home page does not show yet.
const exploreLinks: { label: string; href?: Route }[] = [
  { label: "Our yachts", href: userRoutes.yachts },
  { label: "Life on board" },
  { label: "Our story", href: userRoutes.homeSection("about-heading") },
  { label: "The journal", href: userRoutes.homeSection("journal-heading") },
  { label: "Get in touch", href: userRoutes.planCharter },
];
/** A footer link: home page sections scroll into place; anything else is a normal link. */
function FooterLink({
  href,
  className,
  children,
}: {
  href: Route;
  className?: string;
  children: ReactNode;
}) {
  return href.startsWith("/#") ? (
    <SectionLink href={href} className={className}>
      {children}
    </SectionLink>
  ) : (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

/** The home page's "Places that stay with you" section. */
const DESTINATIONS_SECTION = userRoutes.homeSection("destinations-heading");
const placeLinks: { label: string; href?: Route }[] = [
  // The destination the home page's Destinations section features.
  { label: "Kerala Backwaters", href: DESTINATIONS_SECTION },
  { label: "Lakshadweep Islands" },
  { label: "The Malabar Coast" },
  { label: "The Maldives" },
];

/**
 * Footer social links, drawn with the official brand marks (from Simple Icons,
 * CC0) so no icon package is needed. 44px targets for touch.
 */
const socialLinks = [
  {
    label: "Instagram",
    href: siteConfig.instagram,
    path: "M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077",
  },
  {
    label: "WhatsApp",
    href: siteConfig.whatsapp,
    path: "M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z",
  },
] as const;

/** Switzer (Fontshare) and Instrument Serif (Google Fonts). React 19 hoists these into <head>. */
export function MarinaFonts() {
  // The stylesheets name font files on these hosts: connecting early takes the
  // connection setup off the text's first paint (LCP).
  preconnect("https://cdn.fontshare.com", { crossOrigin: "anonymous" });
  preconnect("https://fonts.gstatic.com", { crossOrigin: "anonymous" });
  return (
    <>
      <link
        rel="stylesheet"
        href="https://api.fontshare.com/v2/css?f[]=switzer@400,500,600&display=swap"
        precedence="default"
      />
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&display=swap"
        precedence="default"
      />
    </>
  );
}

export function Logo({ light = false, size = "sm" }: { light?: boolean; size?: "sm" | "lg" }) {
  return (
    <Image
      src="/images/brand/sithara-marina-logo.svg"
      width={161}
      height={87}
      alt="Sithara Marina"
      preload={!light}
      className={`h-auto ${size === "lg" ? "w-[160px] lg:w-[219px]" : "w-[120px] lg:w-[161px]"} ${light ? "brightness-0 invert" : ""}`}
    />
  );
}

/** Site footer from the Figma. */
export function MarinaFooter() {
  return (
    <footer
      // Explicit: on the standalone pages this sits inside <main>, which drops the implicit role.
      role="contentinfo"
      // The gradient spans the full width; only the content keeps the 1728px Figma frame.
      // (Capping the footer itself left white bands beside it on screens wider than 1728px.)
      className="w-full text-white"
      style={{ background: "linear-gradient(180deg, #061527 0%, #0a223d 55%, #0e2f52 100%)" }}
    >
      <div className="mx-auto max-w-[1728px] px-5 pt-[96px] lg:px-[100px] lg:pt-[129px]">
        <div className="flex justify-center">
          <Logo light size="lg" />
        </div>

        <div className="mt-[60px] grid grid-cols-2 items-start gap-x-6 gap-y-14 text-center lg:flex lg:flex-row lg:items-center lg:justify-center lg:gap-[90px]">
          <nav aria-label="Explore" className="order-2 lg:order-1 lg:w-[200px]">
            <p className="text-[13px] leading-[18px]">
              <FooterLink
                href={userRoutes.homeSection("astra-way-heading")}
                className="hover:text-white/80"
              >
                Explore Astra
              </FooterLink>
            </p>
            <ul className="mt-[28px] space-y-[16.5px] text-[14px] leading-[20px] text-white/75">
              {exploreLinks.map(({ label, href }) => (
                <li key={label}>
                  {href ? (
                    <FooterLink href={href} className="hover:text-white">
                      {label}
                    </FooterLink>
                  ) : (
                    label
                  )}
                </li>
              ))}
            </ul>
          </nav>

          <div className="order-1 col-span-2 flex w-full flex-col items-center lg:order-2 lg:w-[530px]">
            <span className="h-[65px] w-px bg-[#1d4a7c]" aria-hidden="true" />
            <p
              className="mt-[23px] text-[52px] leading-[56px] italic lg:text-[58px] lg:leading-[63px]"
              style={SERIF}
            >
              See Kerala
              <br />
              differently.
            </p>
            <Link
              href={userRoutes.planCharter}
              className="mt-[52px] inline-flex h-[50px] w-[278px] items-center justify-center gap-[18px] text-[12px] tracking-[0.18em] uppercase transition-colors hover:bg-[#1d4470]"
              style={{ backgroundColor: "#15345a" }}
            >
              Speak to our concierge
              <ArrowRight className="size-[13px]" strokeWidth={1.5} aria-hidden="true" />
            </Link>
          </div>

          <nav aria-label="Destinations" className="order-3 lg:w-[200px]">
            <p className="text-[13px] leading-[18px]">
              <FooterLink href={DESTINATIONS_SECTION} className="hover:text-white/80">
                Find your place
              </FooterLink>
            </p>
            <ul className="mt-[28px] space-y-[16.5px] text-[14px] leading-[20px] text-white/75">
              {placeLinks.map(({ label, href }) => (
                <li key={label}>
                  {href ? (
                    <FooterLink href={href} className="hover:text-white">
                      {label}
                    </FooterLink>
                  ) : (
                    label
                  )}
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-[72px] flex flex-wrap items-center justify-center gap-x-[35px] gap-y-3 text-[16px] leading-[24px] text-white/85 sm:text-[18px] lg:mt-[126px]">
          <span>Karuvelipady, Thoppumpady, Kochi, Kerala 682005</span>
          <a href={`tel:${siteConfig.telephone}`} className="hover:text-white">
            {siteConfig.telephoneDisplay}
          </a>
          {/* Gmail in the browser: a mailto: link opens nothing on a computer
              without an email app set up (common on Windows). */}
          <a
            href={gmailComposeUrl("sitharamarina@gmail.com")}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Email sitharamarina@gmail.com in Gmail (opens in a new tab)"
            className="hover:text-white"
          >
            sitharamarina@gmail.com
          </a>
        </div>
        <div className="mt-[46px] flex justify-center gap-[24px] text-white/80">
          {socialLinks.map(({ label, href, path }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Sithara Marina on ${label} (opens in a new tab)`}
              title={label}
              className="flex size-11 items-center justify-center rounded-full transition-colors hover:text-white focus-visible:text-white"
            >
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-6">
                <path d={path} />
              </svg>
            </a>
          ))}
        </div>

        <div className="mt-[60px] flex flex-col gap-3 border-t border-white/10 pt-[31px] pb-[30px] text-[13px] leading-[18px] text-white/75 sm:flex-row sm:justify-between">
          <p>© 2026 Sithara Marina. All rights reserved.</p>
          {/* Terms stay plain text until that page is published. */}
          <div className="flex gap-[19px]">
            <Link href={userRoutes.privacy} className="hover:text-white">
              Privacy policy
            </Link>
            <span>Terms &amp; conditions</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
