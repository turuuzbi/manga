/**
 * Paints the Christmas frame (public/themes/christmas/frame.png).
 *
 *   node scripts/compose-christmas-frame.mjs <legacy-frame.png>
 *   node scripts/build-christmas-frame.mjs        # then cut the sprites + webp/avif
 *
 * The frame keeps everything that was already the site's design: the gold
 * border with its sparkles, and the sun-and-crescent bands top and bottom.
 * `<legacy-frame.png>` is the original 971×1620 autumn frame (the pumpkin one,
 * commit a7552d1: public/themes/autumn/frame.png). Its pumpkins and maple
 * leaves are painted out with paper and replaced by pine boughs, holly, berries,
 * baubles and snowflakes drawn here as SVG, in the same soft pastel wash.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(root, "public", "themes", "christmas", "frame.png");
const legacy = process.argv[2];
if (!legacy) {
  console.error("usage: node scripts/compose-christmas-frame.mjs <legacy-frame.png>");
  process.exit(1);
}

const W = 971;
const H = 1620;
const PAPER = "#fefcf6";

// ── palette ────────────────────────────────────────────────────────────────
const GREENS = ["#5f9272", "#6fa081", "#4c8063", "#82ab8c", "#3f735a"];
const GOLD = "#d9a54a";
const GOLD_LIGHT = "#f0d08a";
const BARK = "#8c7258";

// ── tiny seeded RNG so the art is the same every run ───────────────────────
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f = (n) => Number(n.toFixed(1));

// ── pieces ─────────────────────────────────────────────────────────────────
/** A pine bough: a curved stem with needles fanning off both sides. */
function bough(p0, p1, bend, { needles = 30, len = 34, seed = 1, width = 2.4 } = {}) {
  const rand = rng(seed);
  const mx = (p0[0] + p1[0]) / 2 + bend[0];
  const my = (p0[1] + p1[1]) / 2 + bend[1];
  const at = (t) => [
    (1 - t) * (1 - t) * p0[0] + 2 * (1 - t) * t * mx + t * t * p1[0],
    (1 - t) * (1 - t) * p0[1] + 2 * (1 - t) * t * my + t * t * p1[1],
  ];
  const tan = (t) => {
    const dx = 2 * (1 - t) * (mx - p0[0]) + 2 * t * (p1[0] - mx);
    const dy = 2 * (1 - t) * (my - p0[1]) + 2 * t * (p1[1] - my);
    const l = Math.hypot(dx, dy) || 1;
    return [dx / l, dy / l];
  };
  let out = `<path d="M${p0} Q${mx},${my} ${p1}" stroke="${BARK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
  for (let i = 0; i < needles; i += 1) {
    const t = 0.04 + (0.96 * i) / needles;
    const [x, y] = at(t);
    const [tx, ty] = tan(t);
    const taper = 1 - 0.55 * t;
    for (const side of [-1, 1]) {
      const spread = ((32 + rand() * 24) * Math.PI) / 180;
      const a = Math.atan2(ty, tx) + side * spread;
      const l = len * taper * (0.75 + rand() * 0.45);
      const ex = x + Math.cos(a) * l;
      const ey = y + Math.sin(a) * l;
      const c = GREENS[Math.floor(rand() * GREENS.length)];
      out += `<path d="M${f(x)},${f(y)} L${f(ex)},${f(ey)}" stroke="${c}" stroke-width="${f(width * (0.8 + rand() * 0.5))}" stroke-linecap="round" fill="none"/>`;
    }
  }
  // the tip
  const [ex, ey] = at(1);
  const [tx, ty] = tan(1);
  out += `<path d="M${f(ex)},${f(ey)} l${f(tx * 14)},${f(ty * 14)}" stroke="${GREENS[1]}" stroke-width="${width}" stroke-linecap="round"/>`;
  return `<g opacity="0.92">${out}</g>`;
}

/** A holly leaf: pointed lobes, a lighter midrib. Drawn pointing along +x. */
function holly(x, y, angle, length, width, shade = 0) {
  const lobes = 4;
  const steps = 56;
  const top = [];
  const bottom = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    let hw = (width / 2) * Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), 0.75);
    const saw = Math.abs(((t * lobes) % 1) - 0.5) * 2; // 0 at tips, 1 in the dips
    hw *= 0.62 + 0.5 * (1 - saw);
    top.push([t * length, -hw]);
    bottom.push([t * length, hw]);
  }
  const pts = [...top, ...bottom.reverse()].map(([px, py]) => `${f(px)},${f(py)}`).join(" ");
  const g = shade ? "#3f735a" : "#5a8f6d";
  const g2 = shade ? "#2f5f49" : "#3f7a5b";
  const id = `hg${Math.round(x)}_${Math.round(y)}_${Math.round(length)}`;
  return `
  <g transform="translate(${f(x)},${f(y)}) rotate(${f(angle)})">
    <defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${g}"/><stop offset="1" stop-color="${g2}"/></linearGradient></defs>
    <polygon points="${pts}" fill="url(#${id})" stroke="${g2}" stroke-width="1" stroke-linejoin="round" opacity="0.95"/>
    <path d="M2,0 L${f(length - 4)},0" stroke="#a9cdb4" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>
  </g>`;
}

function berry(x, y, r) {
  return `
  <g>
    <circle cx="${f(x + r * 0.15)}" cy="${f(y + r * 0.25)}" r="${f(r)}" fill="#8f2230" opacity="0.18"/>
    <circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#berryGrad)"/>
    <circle cx="${f(x - r * 0.35)}" cy="${f(y - r * 0.38)}" r="${f(r * 0.26)}" fill="#fff" opacity="0.75"/>
  </g>`;
}

/** A hanging bauble with a gold cap, string and a band of dots. */
function bauble(x, y, r, { hang = 0, tint = "red" } = {}) {
  const grad = tint === "red" ? "baubleRed" : "baubleGreen";
  const string = hang
    ? `<path d="M${f(x)},${f(y - r - 6)} L${f(x)},${f(y - r - 6 - hang)}" stroke="${GOLD}" stroke-width="1.6" opacity="0.9"/>`
    : "";
  let dots = "";
  for (let i = -3; i <= 3; i += 1) {
    const dx = (i / 3) * r * 0.78;
    const dy = Math.sqrt(Math.max(0, 1 - (dx / r) ** 2)) * r;
    dots += `<circle cx="${f(x + dx)}" cy="${f(y + dy * 0.12 - 1)}" r="${f(r * 0.045)}" fill="${GOLD_LIGHT}"/>`;
  }
  return `
  <g>
    ${string}
    <ellipse cx="${f(x + r * 0.12)}" cy="${f(y + r * 0.18)}" rx="${f(r)}" ry="${f(r)}" fill="#7a2430" opacity="0.12"/>
    <circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="url(#${grad})" opacity="0.96"/>
    <path d="M${f(x - r * 0.95)},${f(y - r * 0.12)} Q${f(x)},${f(y + r * 0.3)} ${f(x + r * 0.95)},${f(y - r * 0.12)}"
      stroke="${GOLD_LIGHT}" stroke-width="${f(r * 0.1)}" fill="none" opacity="0.85"/>
    ${dots}
    <path d="M${f(x - r * 0.62)},${f(y - r * 0.28)} Q${f(x - r * 0.55)},${f(y - r * 0.62)} ${f(x - r * 0.16)},${f(y - r * 0.72)}"
      stroke="#fff" stroke-width="${f(r * 0.09)}" fill="none" stroke-linecap="round" opacity="0.7"/>
    <rect x="${f(x - r * 0.2)}" y="${f(y - r - r * 0.2)}" width="${f(r * 0.4)}" height="${f(r * 0.26)}" rx="2" fill="${GOLD}"/>
    <circle cx="${f(x)}" cy="${f(y - r - r * 0.3)}" r="${f(r * 0.11)}" fill="none" stroke="${GOLD}" stroke-width="1.6"/>
  </g>`;
}

function sparkle(x, y, r, color = GOLD, opacity = 1) {
  return `<path d="M${x},${y - r} Q${x},${y} ${x + r},${y} Q${x},${y} ${x},${y + r} Q${x},${y} ${x - r},${y} Q${x},${y} ${x},${y - r}Z" fill="${color}" opacity="${opacity}"/>`;
}

function snowflake(x, y, r, color = GOLD, opacity = 0.9) {
  let arms = "";
  for (let i = 0; i < 6; i += 1) {
    const a = (i * Math.PI) / 3;
    const ex = Math.cos(a) * r;
    const ey = Math.sin(a) * r;
    const bx = Math.cos(a) * r * 0.58;
    const by = Math.sin(a) * r * 0.58;
    arms += `<path d="M0,0 L${f(ex)},${f(ey)}`;
    for (const s of [-1, 1]) {
      const ba = a + s * (Math.PI / 4);
      arms += ` M${f(bx)},${f(by)} l${f(Math.cos(ba) * r * 0.32)},${f(Math.sin(ba) * r * 0.32)}`;
    }
    arms += `"/>`;
  }
  return `<g transform="translate(${f(x)},${f(y)})" stroke="${color}" stroke-width="1.5" stroke-linecap="round" fill="none" opacity="${opacity}">${arms}<circle r="${f(r * 0.08)}" fill="${color}"/></g>`;
}

/** Soft wash behind a corner, the way the pumpkin sat in a peach haze. */
function wash(cx, cy, rx, ry, color, opacity) {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${color}" opacity="${opacity}" filter="url(#soft)"/>`;
}

// ── one corner, drawn for the top-left (≈265×295) then mirrored ───────────
function corner(seed, { big = true } = {}) {
  let s = "";
  s += wash(95, 105, 150, 140, "#f7d6d2", 0.45);
  s += wash(60, 60, 110, 90, "#dcebdc", 0.5);
  // boughs
  s += bough([-30, 28], [232, 112], [20, -34], { needles: 30, len: 38, seed: seed + 1 });
  s += bough([22, -26], [128, 246], [-16, 10], { needles: 26, len: 34, seed: seed + 2 });
  s += bough([-26, 126], [150, 206], [30, 6], { needles: 18, len: 26, seed: seed + 3 });
  // holly spray
  const hx = 128;
  const hy = 142;
  s += holly(hx, hy, -28, 70, 30, 1);
  s += holly(hx, hy, 40, 66, 28, 1);
  s += holly(hx, hy, -100, 60, 26);
  s += holly(hx, hy, 118, 58, 26);
  s += holly(hx, hy, 8, 64, 28);
  s += berry(hx - 2, hy - 2, 11);
  s += berry(hx + 15, hy + 8, 10);
  s += berry(hx - 12, hy + 12, 9.5);
  s += berry(hx + 5, hy - 15, 8);
  // the bauble that replaces the pumpkin
  s += bauble(66, 92, big ? 46 : 38, { hang: 80 });
  s += bauble(196, 64, 19, { hang: 44, tint: "green" });
  // sparkle
  s += sparkle(214, 190, 11);
  s += sparkle(32, 232, 7, GOLD, 0.9);
  s += snowflake(230, 40, 16, GOLD, 0.85);
  s += snowflake(176, 234, 12, "#9fc3d6", 0.9);
  s += snowflake(40, 170, 10, "#9fc3d6", 0.8);
  return s;
}

const place = {
  tl: `translate(0,0)`,
  tr: `translate(${W},0) scale(-0.78,0.78)`,
  bl: `translate(0,${H}) scale(0.86,-0.86)`,
  br: `translate(${W},${H}) scale(-0.94,-0.94)`,
};

// Paper patches over everything the old frame drew that was autumn: the
// pumpkins and their maple leaves, and the strays on the side rails. The
// gold border and the sun/crescent chains are left exactly as they were.
const ERASE = [
  // top-left
  [0, 0, 168, 252],
  [168, 0, 270, 104],
  [168, 152, 270, 250],
  [0, 240, 120, 345],
  // top-right
  [750, 0, 971, 238],
  [905, 238, 960, 330],
  [860, 280, 925, 345],
  // bottom-left
  [0, 1350, 178, 1620],
  [178, 1360, 270, 1432],
  [150, 1440, 215, 1510],
  [178, 1520, 270, 1620],
  // bottom-right
  [738, 1318, 971, 1620],
  // strays on the rails
  [40, 685, 95, 735],
  [885, 930, 930, 975],
  [30, 1280, 78, 1345],
  [900, 1262, 955, 1312],
  [670, 1572, 720, 1605],
];

const eraseSvg = ERASE.map(
  ([x0, y0, x1, y1]) =>
    `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${PAPER}"/>`,
).join("");

const base = fs.readFileSync(legacy).toString("base64");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="22"/></filter>
    <filter id="patch" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="7"/></filter>
    <radialGradient id="berryGrad" cx="0.35" cy="0.32" r="0.8">
      <stop offset="0" stop-color="#f08a8a"/><stop offset="0.55" stop-color="#d4474f"/><stop offset="1" stop-color="#a42b38"/>
    </radialGradient>
    <radialGradient id="baubleRed" cx="0.35" cy="0.3" r="0.85">
      <stop offset="0" stop-color="#f6a5a3"/><stop offset="0.5" stop-color="#d9525a"/><stop offset="1" stop-color="#a8303c"/>
    </radialGradient>
    <radialGradient id="baubleGreen" cx="0.35" cy="0.3" r="0.85">
      <stop offset="0" stop-color="#b6d9bf"/><stop offset="0.5" stop-color="#5f9272"/><stop offset="1" stop-color="#3a6d56"/>
    </radialGradient>
  </defs>
  <image width="${W}" height="${H}" xlink:href="data:image/png;base64,${base}"/>
  <g filter="url(#patch)">${eraseSvg}</g>
  <g transform="${place.tl}">${corner(10)}</g>
  <g transform="${place.tr}">${corner(40, { big: false })}</g>
  <g transform="${place.bl}">${corner(70, { big: false })}</g>
  <g transform="${place.br}">${corner(100)}</g>
  <!-- the left rail's gold line, restored where the erase crossed it -->
  <path d="M27,252 L27,345" stroke="#d9a54a" stroke-width="1.3" opacity="0.85"/>
  <!-- strays on the rails become snowflakes -->
  ${snowflake(66, 708, 18, "#9fc3d6", 0.95)}
  ${snowflake(906, 952, 16, GOLD, 0.9)}
  ${snowflake(54, 1314, 16, GOLD, 0.9)}
  ${snowflake(932, 1288, 14, "#9fc3d6", 0.95)}
  ${snowflake(892, 310, 18, GOLD, 0.9)}
  ${snowflake(694, 1590, 11, "#9fc3d6", 0.9)}
</svg>`;

fs.writeFileSync(OUT.replace(".png", ".svg.tmp"), svg);
await sharp(Buffer.from(svg), { density: 72 }).png({ compressionLevel: 9 }).toFile(OUT);
fs.unlinkSync(OUT.replace(".png", ".svg.tmp"));
console.log("wrote", path.relative(root, OUT));
