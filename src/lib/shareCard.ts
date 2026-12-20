import type { Strings } from "./i18n";
import type { CheckResponse, Verdict } from "./types";

const W = 1080;
const MAX_H = 1700;
const MIN_H = 1080;
const FOOTER = 230;
const PAD = 80;
// Colours and fonts come from the page's season, so the card always matches it.
function readSeason() {
  const css = getComputedStyle(document.documentElement);
  const value = (name: string) => css.getPropertyValue(name).trim();
  const cjk = `"PingFang SC", "Noto Sans SC", "Microsoft YaHei"`;
  return {
    bg: value("--card-bg"),
    ink: value("--ink"),
    ink2: value("--ink-2"),
    accent: value("--accent"),
    surface: value("--surface"),
    // Only set in seasons whose result card has wrapping-paper stripes.
    stripes: [value("--stripe-1"), value("--stripe-2")].filter(Boolean),
    stamp: {
      scam: value("--danger"),
      suspicious: value("--warn"),
      likely_safe: value("--ok"),
      no_message: value("--neutral"),
    } satisfies Record<Verdict, string>,
    body: `${value("--font-inter")}, system-ui, ${cjk}, sans-serif`,
    display: `${value("--font-fraunces")}, "Songti SC", "Noto Serif SC", ${cjk}, serif`,
  };
}

const ICON: Record<Verdict, string> = { scam: "⛔", suspicious: "⚠️", likely_safe: "✅", no_message: "❔" };

// Splits on spaces for Latin scripts and per character for CJK, which has no spaces.
function wrap(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const tokens = /\s/.test(text) ? text.split(/(\s+)/) : Array.from(text);
  const lines: string[] = [];
  let line = "";
  for (const tok of tokens) {
    const next = line + tok;
    if (ctx.measureText(next).width > maxWidth && line.trim()) {
      lines.push(line.trim());
      line = tok.trimStart();
    } else {
      line = next;
    }
  }
  if (line.trim()) lines.push(line.trim());
  return lines;
}

function block(
  ctx: CanvasRenderingContext2D,
  text: string,
  y: number,
  opts: { size: number; font: string; weight?: number; color: string; maxLines?: number; lineHeight?: number },
): number {
  ctx.font = `${opts.weight ?? 400} ${opts.size}px ${opts.font}`;
  ctx.fillStyle = opts.color;
  const lh = opts.lineHeight ?? opts.size * 1.3;
  let lines = wrap(ctx, text, W - PAD * 2);
  if (opts.maxLines && lines.length > opts.maxLines) {
    lines = lines.slice(0, opts.maxLines);
    lines[lines.length - 1] = lines[lines.length - 1].replace(/.{1}$/, "…");
  }
  for (const l of lines) {
    ctx.fillText(l, PAD, y);
    y += lh;
  }
  return y;
}

// The verdict as a rubber stamp: double border, slight tilt. Returns the y position below it.
function stamp(ctx: CanvasRenderingContext2D, text: string, y: number, color: string, font: string): number {
  const inset = 36;
  let size = 84;
  const setFont = () => (ctx.font = `800 ${size}px ${font}`);
  setFont();
  const maxWidth = W - PAD * 2 - inset * 2;
  while (size > 52 && ctx.measureText(text).width > maxWidth) {
    size -= 4;
    setFont();
  }
  const lines = wrap(ctx, text, maxWidth);
  const lineHeight = size * 1.15;
  const width = Math.max(...lines.map((l) => ctx.measureText(l).width)) + inset * 2;
  const height = lines.length * lineHeight + inset * 1.4;

  ctx.save();
  ctx.translate(PAD + width / 2, y + height / 2);
  ctx.rotate((-3 * Math.PI) / 180);
  ctx.fillStyle = color;
  ctx.globalAlpha = 0.06;
  ctx.fillRect(-width / 2, -height / 2, width, height);
  ctx.globalAlpha = 1;
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.strokeRect(-width / 2, -height / 2, width, height);
  ctx.strokeRect(-width / 2 + 11, -height / 2 + 11, width - 22, height - 22);
  lines.forEach((l, i) => ctx.fillText(l, -width / 2 + inset, -height / 2 + inset * 0.7 + i * lineHeight + size * 0.08));
  ctx.restore();
  return y + height + Math.sin((3 * Math.PI) / 180) * (width / 2);
}

function kraft(ctx: CanvasRenderingContext2D, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, W, MAX_H);
  ctx.strokeStyle = "rgba(120,88,40,.05)";
  ctx.lineWidth = 4;
  for (let x = -MAX_H; x < W; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, MAX_H);
    ctx.lineTo(x + MAX_H, 0);
    ctx.stroke();
  }
}

function wrappingPaper(ctx: CanvasRenderingContext2D, colors: string[]) {
  const height = 28;
  for (let i = 0, x = -height; x < W; i++, x += 48) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(x, height);
    ctx.lineTo(x + height, 0);
    ctx.lineTo(x + height + 30, 0);
    ctx.lineTo(x + 30, height);
    ctx.fill();
  }
}

export async function renderShareCard(data: CheckResponse, s: Strings, siteUrl: string): Promise<Blob> {
  const { analysis, report } = data;
  const season = readSeason();
  const { body, display } = season;
  const verdict = s[analysis.verdict].toUpperCase();
  // Canvas doesn't wait for web fonts. If one can't load, the system font is used.
  await Promise.allSettled([
    document.fonts.load(`800 84px ${display}`, verdict),
    document.fonts.load(`600 38px ${body}`, analysis.summary),
  ]);

  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = MAX_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.textBaseline = "top";
  kraft(ctx, season.bg);
  if (season.stripes.length) wrappingPaper(ctx, season.stripes);

  block(ctx, s.eyebrow, 64, { size: 34, font: body, weight: 600, color: season.accent });
  let y = stamp(ctx, verdict, 150, season.stamp[analysis.verdict], display) + 50;

  if (analysis.summary) {
    y = block(ctx, analysis.summary, y, { size: 38, font: body, weight: 500, color: season.ink, maxLines: 4 }) + 30;
  }

  if (analysis.redFlags.length) {
    y = block(ctx, s.redFlagsFound, y, { size: 32, font: body, weight: 600, color: season.ink2 }) + 10;
    for (const f of analysis.redFlags.slice(0, 4)) {
      y = block(ctx, `🚩 ${f.flag}`, y, { size: 36, font: body, weight: 700, color: season.ink, maxLines: 2 }) + 8;
      if (y > 1250) break;
    }
    y += 20;
  }

  y = block(ctx, `${s.report} ${report}`, y, { size: 30, font: body, weight: 500, color: season.accent, maxLines: 3 });

  // Crop to the content so short verdicts don't leave a big empty gap above the footer.
  const height = Math.min(MAX_H, Math.max(MIN_H, y + 60 + FOOTER));
  const out = document.createElement("canvas");
  out.width = W;
  out.height = height;
  const octx = out.getContext("2d");
  if (!octx) throw new Error("Canvas not supported");
  octx.drawImage(canvas, 0, 0, W, height - FOOTER, 0, 0, W, height - FOOTER);
  octx.textBaseline = "top";
  octx.fillStyle = season.accent;
  octx.fillRect(0, height - FOOTER, W, FOOTER);
  block(octx, s.checkYours, height - 200, { size: 28, font: body, color: season.surface, maxLines: 1 });
  // The address is how people find the checker, so shrink it to fit instead of wrapping or cutting it off.
  const address = siteUrl.replace(/^https?:\/\//, "");
  let size = 40;
  octx.fillStyle = season.surface;
  do octx.font = `700 ${size}px ${body}`;
  while (octx.measureText(address).width > W - PAD * 2 && --size > 16);
  octx.fillText(address, PAD, height - 158);
  block(octx, s.disclaimer, height - 92, { size: 24, font: body, color: season.surface, maxLines: 2 });

  return new Promise((resolve, reject) =>
    out.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not render card"))), "image/png"),
  );
}

export function warningText(data: CheckResponse, s: Strings, siteUrl: string): string {
  const { analysis, report } = data;
  const flags = analysis.redFlags.slice(0, 4).map((f) => `🚩 ${f.flag}`).join("\n");
  return [`${ICON[analysis.verdict]} ${s[analysis.verdict]}`, analysis.summary, flags, `${s.report} ${report}`, s.disclaimer, siteUrl]
    .filter(Boolean)
    .join("\n\n");
}
