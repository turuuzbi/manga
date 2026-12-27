import {
  STORY_HEIGHT,
  STORY_WIDTH,
  drawCover,
  loadFaces,
  loadImage,
  roundedPath,
  wrap,
} from "@/lib/canvas-kit";
import { thumb } from "@/lib/thumb";

export type StorySeries = {
  title: string;
  coverUrl: string | null;
  genres: string[];
  statusLabel: string;
  chapterCount: number;
};

const GOLD = "#e3bd72";
const PAPER = "#fff7ee";

/**
 * A 1080×1920 picture of one series for an Instagram story: what the reader
 * has to say about it, the cover, the title and where to read it. The cover
 * comes through the site's own image route, which keeps the canvas readable.
 */
export async function drawStory(series: StorySeries, line: string): Promise<Blob | null> {
  const source = thumb(series.coverUrl, 640);
  const [cover, { display, body }] = await Promise.all([
    source ? loadImage(source) : null,
    loadFaces(),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = STORY_WIDTH;
  canvas.height = STORY_HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return null;

  context.fillStyle = "#2a1420";
  context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  if (cover) {
    // Softened by shrinking and stretching: canvas blur is missing on iPhones.
    const small = document.createElement("canvas");
    small.width = 27;
    small.height = 48;
    const tiny = small.getContext("2d");
    if (tiny) {
      drawCover(tiny, cover, 0, 0, 27, 48);
      context.imageSmoothingEnabled = true;
      context.imageSmoothingQuality = "high";
      context.drawImage(small, -60, -60, STORY_WIDTH + 120, STORY_HEIGHT + 120);
    }
  }
  const shade = context.createLinearGradient(0, 0, 0, STORY_HEIGHT);
  shade.addColorStop(0, "rgba(24, 8, 16, 0.62)");
  shade.addColorStop(0.45, "rgba(24, 8, 16, 0.34)");
  shade.addColorStop(1, "rgba(24, 8, 16, 0.9)");
  context.fillStyle = shade;
  context.fillRect(0, 0, STORY_WIDTH, STORY_HEIGHT);

  context.textAlign = "center";
  context.textBaseline = "alphabetic";

  context.fillStyle = PAPER;
  context.font = `800 76px ${body}`;
  context.fillText(line, STORY_WIDTH / 2, 268);

  const width = 700;
  const height = (width * 4) / 3;
  const left = (STORY_WIDTH - width) / 2;
  const top = 356;
  context.save();
  context.shadowColor = "rgba(10, 0, 6, 0.7)";
  context.shadowBlur = 90;
  context.shadowOffsetY = 40;
  roundedPath(context, left, top, width, height, 40);
  context.fillStyle = "#4a1c3d";
  context.fill();
  context.restore();
  context.save();
  roundedPath(context, left, top, width, height, 40);
  context.clip();
  if (cover) drawCover(context, cover, left, top, width, height);
  context.restore();
  context.lineWidth = 7;
  context.strokeStyle = GOLD;
  roundedPath(context, left, top, width, height, 40);
  context.stroke();

  // Long titles get smaller letters instead of a fourth line.
  let size = 96;
  let lines: string[] = [];
  do {
    context.font = `italic 700 ${size}px ${display}`;
    lines = wrap(context, series.title, 960);
    size -= 8;
  } while (lines.length > 3 && size > 48);
  const step = (size + 8) * 1.04;
  let y = top + height + 128;
  context.fillStyle = PAPER;
  for (const text of lines) {
    context.fillText(text, STORY_WIDTH / 2, y);
    y += step;
  }

  context.font = `600 40px ${body}`;
  context.fillStyle = GOLD;
  y += 6;
  const facts = [
    series.genres.slice(0, 2).join(", "),
    series.chapterCount > 1 ? `${series.chapterCount} бүлэг` : "",
    series.statusLabel.toLowerCase(),
  ].filter(Boolean);
  for (const text of wrap(context, facts.join(", "), 940).slice(0, 2)) {
    context.fillText(text, STORY_WIDTH / 2, y);
    y += 54;
  }

  context.font = `800 50px ${body}`;
  context.fillStyle = PAPER;
  context.fillText("yumemanga.mn", STORY_WIDTH / 2, 1822);

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
