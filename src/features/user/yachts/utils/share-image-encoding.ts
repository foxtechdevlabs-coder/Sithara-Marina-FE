import sharp from "sharp";

/** Open Graph's recommended size, and the size the yacht share card is drawn at. */
export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 } as const;

/** Previews stay well inside what WhatsApp and the other crawlers fetch reliably. */
export const MAX_SHARE_JPEG_BYTES = 200 * 1024;

/**
 * Highest first; the first that fits `MAX_SHARE_JPEG_BYTES` is used. At 90,
 * mozjpeg is visually lossless for these photo cards (about 100–150 KB);
 * the lower steps only exist for unusually detailed photos.
 */
const JPEG_QUALITIES = [90, 86, 82, 78, 74, 70, 65, 60, 55, 50];

/** The CDN keeps a good image an hour and may serve it stale for a day while a fresh one is drawn. */
const CACHE_CONTROL = "public, s-maxage=3600, stale-while-revalidate=86400";
/** A PNG served because conversion failed is kept only briefly, so a JPEG soon replaces it. */
const RETRY_CACHE_CONTROL = "public, s-maxage=300, stale-while-revalidate=3600";

/** Card backgrounds are opaque, but any transparency is flattened onto the brand navy. */
const BACKGROUND = "#0d1b2a";

export interface EncodedShareImage {
  body: Uint8Array<ArrayBuffer>;
  contentType: "image/jpeg" | "image/png";
  cacheControl: string;
}

/** A progressive 1200×630 JPEG at the highest quality that fits the size limit. */
async function toJpeg(png: Uint8Array): Promise<Buffer> {
  const source = sharp(png)
    .resize(SHARE_IMAGE_SIZE.width, SHARE_IMAGE_SIZE.height, { fit: "cover" })
    .flatten({ background: BACKGROUND });
  let jpeg = Buffer.alloc(0);
  for (const quality of JPEG_QUALITIES) {
    jpeg = await source.clone().jpeg({ quality, progressive: true, mozjpeg: true }).toBuffer();
    if (jpeg.byteLength <= MAX_SHARE_JPEG_BYTES) break;
  }
  return jpeg;
}

/**
 * The share card, drawn as PNG, re-encoded as JPEG (PNG photo cards weigh
 * 0.8–1.6 MB). If conversion fails, the PNG itself is served, labelled as such
 * and cached briefly: a heavier preview is better than none.
 */
export async function encodeShareImage(png: ArrayBuffer): Promise<EncodedShareImage> {
  const bytes = new Uint8Array(png);
  try {
    const jpeg = new Uint8Array(await toJpeg(bytes));
    return { body: jpeg, contentType: "image/jpeg", cacheControl: CACHE_CONTROL };
  } catch (error) {
    console.error("Yacht share image: JPEG conversion failed; serving the PNG card.", error);
    return { body: bytes, contentType: "image/png", cacheControl: RETRY_CACHE_CONTROL };
  }
}
