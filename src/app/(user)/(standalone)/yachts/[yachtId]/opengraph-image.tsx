import { ImageResponse } from "next/og";
import sharp from "sharp";

import { BRAND_NAME } from "@/constants/brand";
import { getYacht, type YachtDetail } from "@/services/user/yachts.service";

/**
 * The yacht's share image (og:image, and twitter:image by inheritance), served
 * from this site at a stable address. The backend's photo URLs are pre-signed
 * and expire after an hour, while WhatsApp, Facebook and others cache and
 * re-fetch previews for days, so they are never used as og:image directly:
 * the photo is fetched here at request time and drawn into a 1200×630 card.
 */

export const size = { width: 1200, height: 630 };
/** A JPEG, not ImageResponse's PNG: a photo card as PNG weighs 0.8–1.6 MB, too heavy for WhatsApp. */
export const contentType = "image/jpeg";

/** sharp is a native Node.js module. */
export const runtime = "nodejs";

/**
 * Drawn per request rather than prerendered: the photo URL is pre-signed and
 * different on every API answer, so it must not go through the data cache (and
 * an uncached fetch is not allowed while prerendering). The finished image is
 * cached by the CDN instead, through `CACHE_CONTROL` below.
 */
export const dynamic = "force-dynamic";

/**
 * Shared caches (the CDN) keep the image an hour and may serve it stale for a
 * day while a fresh one is drawn, so a fallback card is replaced within the hour.
 */
const CACHE_CONTROL = "public, s-maxage=3600, stale-while-revalidate=86400";

/** WhatsApp may skip preview images heavier than about 300 KB. */
const MAX_JPEG_BYTES = 300 * 1024;
/** Tried in turn until the image fits; the last one is used whatever its size. */
const JPEG_QUALITIES = [80, 74, 68, 62, 56, 50, 45, 40];

/** Crawlers give up on slow images; better a branded card than none. */
const FETCH_TIMEOUT_MS = 6000;
/** Formats the image renderer can draw. */
const DRAWABLE = /^image\/(jpeg|png)$/;
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;

const NAVY = "#0d1b2a";

/** The yacht, or null when it cannot be read in time (the card then shows only the brand). */
async function findYacht(slug: string): Promise<YachtDetail | null> {
  try {
    return await getYacht(slug, AbortSignal.timeout(FETCH_TIMEOUT_MS), { revalidate: 60 });
  } catch {
    return null;
  }
}

/** The yacht's first photo as a data URL, or null when there is none or it cannot be fetched. */
async function loadPhoto(yacht: YachtDetail | null): Promise<string | null> {
  const first = yacht ? [...yacht.photos].sort((a, b) => a.sort_order - b.sort_order)[0] : null;
  if (!first) return null;
  try {
    // Pre-signed: each URL is single-use for caching purposes, so never store it.
    const response = await fetch(first.url, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      cache: "no-store",
    });
    const type = response.headers.get("content-type")?.split(";")[0]?.trim() ?? "";
    if (!response.ok || !DRAWABLE.test(type)) return null;
    const bytes = await response.arrayBuffer();
    if (bytes.byteLength > MAX_PHOTO_BYTES) return null;
    return `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
  } catch {
    return null;
  }
}

/** A progressive 1200×630 JPEG at the highest quality that stays under `MAX_JPEG_BYTES`. */
async function toJpeg(png: ArrayBuffer): Promise<Buffer> {
  const source = sharp(Buffer.from(png))
    .resize(size.width, size.height)
    .flatten({ background: NAVY });
  let jpeg = Buffer.alloc(0);
  for (const quality of JPEG_QUALITIES) {
    jpeg = await source.clone().jpeg({ quality, progressive: true, mozjpeg: true }).toBuffer();
    if (jpeg.byteLength <= MAX_JPEG_BYTES) break;
  }
  return jpeg;
}

/** One image per yacht, with alt text naming it (generic when it cannot be read). */
export async function generateImageMetadata({ params }: { params: { yachtId: string } }) {
  const yacht = await findYacht(params.yachtId);
  return [
    {
      id: "card",
      size,
      contentType,
      alt: yacht
        ? `${yacht.name}, a yacht for private charter with ${BRAND_NAME}`
        : `${BRAND_NAME} yacht charters`,
    },
  ];
}

export default async function Image({ params }: { params: Promise<{ yachtId: string }> }) {
  const { yachtId } = await params;
  const yacht = await findYacht(yachtId);
  const photo = await loadPhoto(yacht);

  // The card is laid out by ImageResponse (PNG), then re-encoded as JPEG.
  const card = new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        position: "relative",
        background: NAVY,
        color: "white",
      }}
    >
      {photo && (
        <img
          src={photo}
          alt=""
          width={size.width}
          height={size.height}
          style={{
            position: "absolute",
            inset: 0,
            width: "100%",
            height: "100%",
            objectFit: "cover",
          }}
        />
      )}
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          display: "flex",
          flexDirection: "column",
          padding: "120px 64px 48px",
          backgroundImage: "linear-gradient(to bottom, rgba(13,27,42,0), rgba(13,27,42,0.88))",
        }}
      >
        {yacht && <div style={{ fontSize: 64, lineHeight: 1.1 }}>{yacht.name}</div>}
        <div style={{ fontSize: 30, marginTop: 12, opacity: 0.85 }}>{BRAND_NAME}</div>
      </div>
    </div>,
    size,
  );
  const jpeg = await toJpeg(await card.arrayBuffer());

  return new Response(new Uint8Array(jpeg), {
    headers: {
      "Content-Type": contentType,
      "Content-Length": String(jpeg.byteLength),
      "Cache-Control": CACHE_CONTROL,
    },
  });
}
