import { ImageResponse } from "next/og";

import { BRAND_NAME } from "@/constants/brand";
import {
  encodeShareImage,
  SHARE_IMAGE_SIZE,
} from "@/features/user/yachts/utils/share-image-encoding";
import { getYacht, type YachtDetail } from "@/services/user/yachts.service";

/**
 * The yacht's share image (og:image, and twitter:image by inheritance), served
 * from this site at a stable address. The backend's photo URLs are pre-signed
 * and expire after an hour, while WhatsApp, Facebook and others cache and
 * re-fetch previews for days, so they are never used as og:image directly:
 * the photo is fetched here at request time and drawn into a 1200×630 card.
 */

export const size = SHARE_IMAGE_SIZE;
/** Served as JPEG (see share-image-encoding.ts); PNG only if conversion fails. */
export const contentType = "image/jpeg";

/** sharp is a native Node.js module. */
export const runtime = "nodejs";

/**
 * Drawn per request rather than prerendered: the photo URL is pre-signed and
 * different on every API answer, so it must not go through the data cache (and
 * an uncached fetch is not allowed while prerendering). The finished image is
 * cached by the CDN instead, through its Cache-Control header.
 */
export const dynamic = "force-dynamic";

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

/** The card as PNG: the photo (if any) under the yacht's name and the brand. */
function renderCard(yacht: YachtDetail | null, photo: string | null): ImageResponse {
  return new ImageResponse(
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
}

/** A photo that downloads but cannot be drawn (e.g. a corrupt file) falls back to the branded card. */
async function drawCard(yacht: YachtDetail | null, photo: string | null): Promise<ArrayBuffer> {
  if (photo) {
    try {
      return await renderCard(yacht, photo).arrayBuffer();
    } catch (error) {
      console.error(
        "Yacht share image: the photo could not be drawn; using the branded card.",
        error,
      );
    }
  }
  return renderCard(yacht, null).arrayBuffer();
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
  const image = await encodeShareImage(await drawCard(yacht, await loadPhoto(yacht)));

  return new Response(image.body, {
    headers: {
      "Content-Type": image.contentType,
      "Content-Length": String(image.body.byteLength),
      "Cache-Control": image.cacheControl,
    },
  });
}
