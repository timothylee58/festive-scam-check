import type { Strings } from "./i18n";
import type { CheckResponse } from "./types";

const W = 1080;
const MAX_H = 1700;
const MIN_H = 1080;
const FOOTER = 190;
const PAD = 80;
const FONT = `system-ui, -apple-system, "Segoe UI", "PingFang SC", "Noto Sans SC", sans-serif`;

const THEME = {
  scam: { bg: "#b91c1c", icon: "⛔" },
  suspicious: { bg: "#b45309", icon: "⚠️" },
  likely_safe: { bg: "#047857", icon: "✅" },
  no_message: { bg: "#52525b", icon: "❔" },
} as const;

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
  opts: { size: number; weight?: number; color: string; maxLines?: number; lineHeight?: number },
): number {
  ctx.font = `${opts.weight ?? 400} ${opts.size}px ${FONT}`;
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

export async function renderShareCard(data: CheckResponse, s: Strings, siteUrl: string): Promise<Blob> {
  const { analysis, report } = data;
  const theme = THEME[analysis.verdict];
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = MAX_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  ctx.textBaseline = "top";

  ctx.fillStyle = "#fafafa";
  ctx.fillRect(0, 0, W, MAX_H);
  ctx.fillStyle = theme.bg;
  ctx.fillRect(0, 0, W, 300);

  block(ctx, s.eyebrow, 60, { size: 34, weight: 600, color: "rgba(255,255,255,.85)" });
  block(ctx, `${theme.icon} ${s[analysis.verdict]}`, 130, { size: 72, weight: 800, color: "#fff" });

  let y = 350;
  if (analysis.summary) {
    y = block(ctx, analysis.summary, y, { size: 38, weight: 500, color: "#18181b", maxLines: 4 }) + 30;
  }

  if (analysis.redFlags.length) {
    y = block(ctx, s.redFlags.toUpperCase(), y, { size: 28, weight: 700, color: "#71717a" }) + 10;
    for (const f of analysis.redFlags.slice(0, 4)) {
      y = block(ctx, `🚩 ${f.flag}`, y, { size: 36, weight: 600, color: "#27272a", maxLines: 2 }) + 8;
      if (y > 1250) break;
    }
    y += 20;
  }

  y = block(ctx, `${s.report} ${report}`, y, { size: 30, color: "#1e3a8a", maxLines: 3 });

  // Crop to the content so short verdicts don't leave a big empty gap above the footer.
  const height = Math.min(MAX_H, Math.max(MIN_H, y + 60 + FOOTER));
  const out = document.createElement("canvas");
  out.width = W;
  out.height = height;
  const octx = out.getContext("2d");
  if (!octx) throw new Error("Canvas not supported");
  octx.drawImage(canvas, 0, 0, W, height - FOOTER, 0, 0, W, height - FOOTER);
  octx.textBaseline = "top";
  octx.fillStyle = "#18181b";
  octx.fillRect(0, height - FOOTER, W, FOOTER);
  block(octx, `Check yours free → ${siteUrl.replace(/^https?:\/\//, "")}`, height - 158, {
    size: 34,
    weight: 600,
    color: "#fff",
  });
  block(octx, s.disclaimer, height - 98, { size: 24, color: "#d4d4d8", maxLines: 2 });

  return new Promise((resolve, reject) =>
    out.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not render card"))), "image/png"),
  );
}

export function warningText(data: CheckResponse, s: Strings, siteUrl: string): string {
  const { analysis, report } = data;
  const flags = analysis.redFlags.slice(0, 4).map((f) => `🚩 ${f.flag}`).join("\n");
  return [`${THEME[analysis.verdict].icon} ${s[analysis.verdict]}`, analysis.summary, flags, `${s.report} ${report}`, s.disclaimer, siteUrl]
    .filter(Boolean)
    .join("\n\n");
}
