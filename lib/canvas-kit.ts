/** Drawing helpers shared by the pictures readers can post (recap, series story). */

/** Instagram story size. */
export const STORY_WIDTH = 1080;
export const STORY_HEIGHT = 1920;

export function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

/** The site's own faces, by the names in app/fonts.css. */
export function faces() {
  const root = getComputedStyle(document.documentElement);
  const pick = (name: string, fallback: string) =>
    root.getPropertyValue(name).trim() || fallback;
  return {
    display: `${pick("--font-display", "Georgia")}, serif`,
    body: `${pick("--font-body", "Arial")}, sans-serif`,
  };
}

export function wrap(context: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (line && context.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function roundedPath(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

/** Fills a box with a picture the way `object-fit: cover` would. */
export function drawCover(
  context: CanvasRenderingContext2D,
  image: HTMLImageElement,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
  const cropWidth = width / scale;
  const cropHeight = height / scale;
  context.drawImage(
    image,
    (image.naturalWidth - cropWidth) / 2,
    (image.naturalHeight - cropHeight) * 0.25,
    cropWidth,
    cropHeight,
    x,
    y,
    width,
    height,
  );
}

/**
 * Loads the site's faces before anything is drawn. The sample has to hold
 * Mongolian letters, or the browser skips the file with them and the canvas
 * falls back to another font.
 */
export async function loadFaces() {
  const { display, body } = faces();
  await Promise.all(
    [
      `italic 700 80px ${display}`,
      `800 80px ${body}`,
      `600 40px ${body}`,
      `500 40px ${body}`,
    ].map((font) => document.fonts.load(font, "Aа0ӨөҮү").catch(() => [])),
  );
  return { display, body };
}
