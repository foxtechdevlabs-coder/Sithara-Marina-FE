import sharp from "sharp";
import { describe, expect, it, vi } from "vitest";

import {
  encodeShareImage,
  MAX_SHARE_JPEG_BYTES,
  SHARE_IMAGE_SIZE,
} from "@/features/user/yachts/utils/share-image-encoding";

/** A noisy PNG (noise compresses badly, like a detailed photo) of the given size. */
async function noisyPng(width: number, height: number): Promise<ArrayBuffer> {
  const pixels = Buffer.alloc(width * height * 3);
  for (let i = 0; i < pixels.length; i++) pixels[i] = (i * 2654435761) >>> 24;
  const png = await sharp(pixels, { raw: { width, height, channels: 3 } })
    .png()
    .toBuffer();
  return new Uint8Array(png).buffer;
}

describe("encodeShareImage", () => {
  it("returns a progressive 1200×630 JPEG within the size limit", async () => {
    const image = await encodeShareImage(await noisyPng(1200, 630));
    const meta = await sharp(image.body).metadata();

    expect(image.contentType).toBe("image/jpeg");
    expect(meta.format).toBe("jpeg");
    expect(meta.isProgressive).toBe(true);
    expect([meta.width, meta.height]).toEqual([SHARE_IMAGE_SIZE.width, SHARE_IMAGE_SIZE.height]);
    expect(image.body.byteLength).toBeLessThanOrEqual(MAX_SHARE_JPEG_BYTES);
    expect(image.cacheControl).toBe("public, s-maxage=3600, stale-while-revalidate=86400");
  });

  it("outputs exactly 1200×630 even from another size", async () => {
    const image = await encodeShareImage(await noisyPng(800, 800));
    const meta = await sharp(image.body).metadata();
    expect([meta.width, meta.height]).toEqual([1200, 630]);
  });

  it("serves the original PNG, labelled as PNG and cached briefly, when conversion fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const notAnImage = new TextEncoder().encode("not an image").buffer as ArrayBuffer;

    const image = await encodeShareImage(notAnImage);

    expect(image.contentType).toBe("image/png");
    expect(Array.from(image.body)).toEqual(Array.from(new Uint8Array(notAnImage)));
    expect(image.cacheControl).toBe("public, s-maxage=300, stale-while-revalidate=3600");
    expect(console.error).toHaveBeenCalledOnce();
  });
});
