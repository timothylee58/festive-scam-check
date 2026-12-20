import type { ReactNode } from "react";
import type { Lang } from "@/lib/i18n";
import { newYearOf, type Season } from "@/lib/seasons";

// Background decoration. Purely visual, so it is hidden from screen readers and ignores taps.
export function Backdrop({ season }: { season: Season }) {
  if (season === "xmas") return null;
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {season === "newyear" ? <Fireworks /> : <Lanterns />}
    </div>
  );
}

// The upload box takes the shape of what scammers fake in that season. `compact` is for phones once a
// screenshot is chosen: the decoration goes, so the verdict stays on the first screen.
type ShapeProps = { compact: boolean; inner: string; children: ReactNode };

export function Ticket({ lang, compact, inner, children }: ShapeProps & { lang: Lang }) {
  const year = newYearOf(new Date());
  const format = new Intl.DateTimeFormat(DATE_LOCALE[lang], { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <span className="flex flex-col bg-pop text-ink">
      <span className={`flex ${compact ? "p-1 min-[820px]:p-4" : "p-4"}`}>
        <span className={`flex w-full items-center bg-surface ${inner}`}>{children}</span>
      </span>
      <span
        aria-hidden
        className={`relative flex items-center justify-between gap-2 border-t-4 border-dashed border-page px-7 py-5 ${compact ? "max-[820px]:hidden" : ""}`}
      >
        <span className="absolute -left-4 -top-[18px] size-8 rounded-full bg-page" />
        <span className="absolute -right-4 -top-[18px] size-8 rounded-full bg-page" />
        <span className="text-sm font-semibold line-through decoration-2">{format.format(Date.UTC(year - 1, 11, 31))}</span>
        <span className="font-head text-3xl">{year}</span>
        <span className="text-sm font-semibold">{format.format(Date.UTC(year, 0, 1))}</span>
      </span>
    </span>
  );
}

export function RedPacket({ compact, inner, children }: ShapeProps) {
  const pocket = compact ? "max-[820px]:hidden" : "";
  return (
    <span className="relative block">
      <span aria-hidden className={`absolute inset-x-0 bottom-0 top-24 rounded-lg bg-[#7d0a10] ${pocket}`} />
      <span className={`relative block ${compact ? "min-[820px]:mx-8" : "mx-5 sm:mx-8"}`}>
        <span
          className={`flex w-full items-center rounded-md bg-surface text-ink ${inner} ${compact ? "min-[820px]:pb-20" : "pb-20"}`}
        >
          {children}
        </span>
      </span>
      <span aria-hidden className={`relative -mt-14 block ${pocket}`}>
        <svg viewBox="0 0 480 190" preserveAspectRatio="none" className="block h-40 w-full">
          <path d="M0 0 Q240 120 480 0 V178 Q480 190 468 190 H12 Q0 190 0 178Z" fill="#dc2f27" />
          <path d="M0 2 Q240 122 480 2" fill="none" stroke="#f0b429" strokeWidth={5} vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="absolute left-1/2 top-4 flex size-20 -translate-x-1/2 items-center justify-center rounded-full bg-pop font-serif text-4xl font-bold text-[#a30f17] ring-4 ring-[#dc2f27]">
          福
        </span>
      </span>
    </span>
  );
}

function Burst({ x, y, r, rays, color, delay = 0 }: { x: number; y: number; r: number; rays: number; color: string; delay?: number }) {
  return (
    <g
      className="animate-[bloom_5s_ease-out_infinite] [transform-box:fill-box] [transform-origin:center]"
      style={{ animationDelay: `${delay}s` }}
    >
      {Array.from({ length: rays }, (_, i) => {
        const angle = (i / rays) * Math.PI * 2;
        const at = (d: number) => [(x + Math.cos(angle) * d).toFixed(1), (y + Math.sin(angle) * d).toFixed(1)];
        const reach = i % 2 ? r * 0.72 : r;
        const [x1, y1] = at(reach * 0.35);
        const [x2, y2] = at(reach * 0.85);
        const [cx, cy] = at(reach);
        return (
          <g key={i} stroke={color} fill={color}>
            <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={4} strokeLinecap="round" />
            <circle cx={cx} cy={cy} r={4} stroke="none" />
          </g>
        );
      })}
    </g>
  );
}

function Fireworks() {
  return (
    <svg viewBox="0 0 1440 900" className="hidden lg:block absolute left-1/2 top-0 w-[1440px] max-w-none -translate-x-1/2">
      <Burst x={1010} y={150} r={105} rays={16} color="#ff6b5e" delay={1.2} />
      <Burst x={1250} y={210} r={150} rays={20} color="#ffd23f" />
      <Burst x={1395} y={520} r={110} rays={16} color="#67d5c0" delay={2.4} />
      <Burst x={30} y={720} r={95} rays={14} color="#ff6b5e" delay={3.1} />
    </svg>
  );
}

const DATE_LOCALE: Record<Lang, string> = { en: "en-GB", ms: "ms-MY", zh: "zh-CN", id: "id-ID" };

function Blossom({ x, y, size }: { x: number; y: number; size: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      {[0, 72, 144, 216, 288].map((turn) => (
        <circle key={turn} cx={0} cy={-9} r={8} fill="#ffd9cf" transform={`rotate(${turn})`} />
      ))}
      <circle r={4} fill="#f0b429" />
    </g>
  );
}

function Lanterns() {
  return (
    <>
      <svg viewBox="0 0 220 300" className="absolute right-[4%] top-0 hidden w-44 lg:block">
        {[
          { x: 70, drop: 60, s: 1 },
          { x: 165, drop: 20, s: 0.75 },
        ].map(({ x, drop, s }) => (
          <g key={x} transform={`translate(${x} ${drop}) scale(${s})`}>
            <path d={`M0 ${-drop / s} V0`} stroke="#f0b429" strokeWidth={3} />
            <rect x={-20} y={0} width={40} height={10} fill="#f0b429" />
            <ellipse cx={0} cy={50} rx={56} ry={42} fill="#e2362b" />
            <path d="M0 8 V92 M-26 13 Q-46 50 -26 87 M26 13 Q46 50 26 87" fill="none" stroke="#f0b429" strokeWidth={2.5} />
            <rect x={-20} y={90} width={40} height={10} fill="#f0b429" />
            <path d="M-12 100 V136 M-4 100 V144 M4 100 V144 M12 100 V136" stroke="#f0b429" strokeWidth={3} />
          </g>
        ))}
      </svg>
      <svg viewBox="0 0 420 240" className="absolute -bottom-6 -right-10 w-72 lg:w-[420px]">
        <path d="M420 220 C330 210 290 150 200 150 C150 150 110 120 60 124 M290 178 C270 130 230 110 214 66 M200 150 C180 180 150 196 112 198" fill="none" stroke="#5c0a0f" strokeWidth={9} strokeLinecap="round" />
        <Blossom x={60} y={122} size={1.5} />
        <Blossom x={214} y={64} size={1.8} />
        <Blossom x={112} y={198} size={1.2} />
        <Blossom x={200} y={148} size={1.6} />
        <Blossom x={286} y={172} size={2} />
        <Blossom x={360} y={206} size={1.4} />
      </svg>
    </>
  );
}
