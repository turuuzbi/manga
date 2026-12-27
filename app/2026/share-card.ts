import type { Recap } from "@/lib/recap";
import { RECAP_YEAR } from "@/lib/recap-year";
import { grouped, personaFor } from "@/lib/recap-words";
import { thumb } from "@/lib/thumb";
import {
  STORY_HEIGHT as HEIGHT,
  STORY_WIDTH as WIDTH,
  drawCover,
  loadFaces,
  loadImage,
  roundedPath,
  wrap,
} from "@/lib/canvas-kit";

const BERRY = "#8f1d2e";
const BERRY_DEEP = "#6f1322";
const GOLD = "#e3bd72";
const PAPER = "#fff7ee";

/**
 * Draws the picture readers post: the year, their three most-read covers, the
 * totals and the reader type. No name on it, so nobody publishes theirs by
 * accident. The covers come through the site's own image route, which keeps the
 * canvas readable.
 */
export async function drawShareCard(recap: Recap): Promise<Blob | null> {
  const covers = await Promise.all(
    recap.topSeries.map((series) => {
      const src = thumb(series.coverUrl, 640);
      return src ? loadImage(src) : Promise.resolve(null);
    }),
  );
  const { display, body } = await loadFaces();

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const context = canvas.getContext("2d");
  if (!context) return null;

  context.fillStyle = BERRY;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  // Rays behind the covers, from the back of the site's own cards.
  context.save();
  context.translate(WIDTH / 2, 800);
  context.fillStyle = BERRY_DEEP;
  for (let index = 0; index < 18; index += 1) {
    context.rotate((Math.PI * 2) / 18);
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(-120, -1500);
    context.lineTo(120, -1500);
    context.closePath();
    context.fill();
  }
  context.restore();

  context.textAlign = "center";
  context.textBaseline = "alphabetic";

  context.fillStyle = GOLD;
  context.font = `800 300px ${body}`;
  context.fillText(String(RECAP_YEAR), WIDTH / 2, 372);
  context.fillStyle = PAPER;
  context.font = `italic 700 74px ${display}`;
  context.fillText("Миний уншлагын жил", WIDTH / 2, 470);

  // Second and third lean out behind the first.
  const cards = [
    { index: 1, x: 250, y: 830, angle: -0.14, width: 340 },
    { index: 2, x: 830, y: 830, angle: 0.14, width: 340 },
    { index: 0, x: 540, y: 800, angle: 0, width: 430 },
  ];
  for (const { index, x, y, angle, width } of cards) {
    const image = covers[index];
    if (!recap.topSeries[index]) continue;
    const height = (width * 4) / 3;
    context.save();
    context.translate(x, y);
    context.rotate(angle);
    context.shadowColor = "rgba(30, 0, 8, 0.55)";
    context.shadowBlur = 50;
    context.shadowOffsetY = 24;
    roundedPath(context, -width / 2, -height / 2, width, height, 28);
    context.fillStyle = "#4a1c3d";
    context.fill();
    context.shadowColor = "transparent";
    context.save();
    context.clip();
    if (image) drawCover(context, image, -width / 2, -height / 2, width, height);
    context.restore();
    context.lineWidth = 6;
    context.strokeStyle = GOLD;
    roundedPath(context, -width / 2, -height / 2, width, height, 28);
    context.stroke();
    context.restore();
  }

  // Totals.
  const totals = [
    { value: grouped(recap.chapters), label: "бүлэг" },
    { value: grouped(recap.pages), label: "хуудас" },
    { value: grouped(recap.days), label: "өдөр" },
  ];
  totals.forEach(({ value, label }, index) => {
    const x = 200 + index * 340;
    context.fillStyle = PAPER;
    context.font = `800 92px ${body}`;
    context.fillText(value, x, 1290);
    context.fillStyle = GOLD;
    context.font = `600 40px ${body}`;
    context.fillText(label, x, 1348);
  });

  // Reader type.
  const persona = personaFor(recap.genre);
  context.fillStyle = PAPER;
  context.font = `italic 700 104px ${display}`;
  let y = 1512;
  for (const line of wrap(context, persona.name, 940)) {
    context.fillText(line, WIDTH / 2, y);
    y += 100;
  }
  context.font = `500 38px ${body}`;
  context.fillStyle = "rgba(255, 247, 238, 0.86)";
  y -= 26;
  for (const line of wrap(context, persona.line, 860)) {
    context.fillText(line, WIDTH / 2, y);
    y += 52;
  }

  context.fillStyle = GOLD;
  context.font = `800 46px ${body}`;
  context.fillText("yumemanga.mn", WIDTH / 2, 1836);

  return new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
}
