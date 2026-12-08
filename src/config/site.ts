export const SITE_URL =
  process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
  "https://sithara-marina-fe-1wgk-chi.vercel.app";

export const siteConfig = {
  name: "Sithara Marina",
  shortName: "Sithara Marina",
  /** Matches the homepage title, so pages without their own share the same default. */
  title: "Yacht Charter Booking in Kochi, Kerala | Sithara Marina",
  /** The client's approved description, trimmed to about 155 characters (meaning unchanged). */
  description:
    "Sithara Marina is a yacht charter booking platform to explore yachts, check availability, plan custom charters and make secure online bookings.",
  url: SITE_URL,
  logo: `${SITE_URL}/images/brand/sithara-marina-logo.svg`,
  /** Client-approved business details. Only these appear in structured data. */
  telephone: "+918971984564",
  /** The same number as shown on the page. */
  telephoneDisplay: "+91 89719 84564",
  email: "sitharamarina@gmail.com",
  address: {
    streetAddress: "Karuvelipady, Thoppumpady",
    addressLocality: "Kochi",
    addressRegion: "Kerala",
    postalCode: "682005",
    addressCountry: "IN",
  },
  /** The client's service name, as it appears in structured data. */
  serviceType: "Yacht Rental Service",
  instagram: "https://www.instagram.com/sitharamarina",
  /** A WhatsApp chat with the business number above (wa.me takes it without the +). */
  whatsapp: "https://wa.me/918971984564",
  /** The Google Business Profile (knowledge-graph entity /g/11zcgqy1fk), tracking parameters removed. */
  googleBusinessProfile: "https://www.google.com/search?kgmid=/g/11zcgqy1fk",
  sameAs: [
    "https://www.instagram.com/sitharamarina",
    "https://www.google.com/search?kgmid=/g/11zcgqy1fk",
  ],
} as const;
