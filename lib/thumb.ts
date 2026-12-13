/**
 * Small copies of cover and thumbnail images.
 *
 * Covers are uploaded at full size (often 1100–1700px wide) but cards show
 * them at about 180px, so every card used to download the whole file. This
 * sends card images through Vercel's image optimizer instead, which resizes
 * them, converts them to WebP and caches the result.
 *
 * Only our own image host and files in /public are rewritten. Anything else
 * (an old upload on another host, a blob: preview in the admin) is returned
 * unchanged, because the optimizer refuses hosts it doesn't know.
 *
 * The widths must be in next.config's image sizes, and the quality must be
 * one of its allowed qualities (75 by default), or the optimizer answers 400.
 */

const IMAGE_HOSTS = new Set(["yumeimg.com"]);

export type ThumbWidth = 128 | 256 | 384 | 640;

export function thumb(url: string, width: ThumbWidth): string;
export function thumb(
  url: string | null | undefined,
  width: ThumbWidth,
): string | null | undefined;
export function thumb(url: string | null | undefined, width: ThumbWidth) {
  if (!url) return url;

  if (url.startsWith("/") && !url.startsWith("//")) {
    return optimized(url, width);
  }

  try {
    const parsed = new URL(url);
    if (parsed.protocol === "https:" && IMAGE_HOSTS.has(parsed.hostname)) {
      return optimized(url, width);
    }
  } catch {
    // Not a URL we can read; leave it alone.
  }

  return url;
}

function optimized(url: string, width: ThumbWidth) {
  return `/_next/image?url=${encodeURIComponent(url)}&w=${width}&q=75`;
}
