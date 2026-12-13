/** The site's public address, used for absolute links in metadata, the sitemap and robots.txt. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://yumemanga.mn").replace(/\/$/, "");

export const SITE_NAME = "ЮҮМЭ Орчуулагч";

export const SITE_DESCRIPTION = "Монгол хэл дээрх манга, манхва унших сан.";

/** Shortens text for a meta description, cutting at a word boundary. */
export function metaDescription(text: string | null | undefined, max = 160): string | undefined {
  const clean = text?.replace(/\s+/g, " ").trim();

  if (!clean) {
    return undefined;
  }

  if (clean.length <= max) {
    return clean;
  }

  const cut = clean.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");

  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}
