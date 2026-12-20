import type { ReactNode } from "react";
import type { Lang } from "@/lib/i18n";
import { newYearOf, type Season } from "@/lib/seasons";

// Background decoration. Purely visual, so it is hidden from screen readers and ignores taps.
// `still` stops the snow and lights once there is a verdict to read.
export function Backdrop({ season, still }: { season: Season; still: boolean }) {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
      {season === "xmas" && <WinterNight still={still} />}
      {season === "newyear" && <Fireworks />}
      {season === "cny" && <Lanterns />}
    </div>
  );
}

// The upload box takes the shape of what scammers fake in that season. `compact` is for phones once a
// screenshot is chosen: the decoration goes, so the verdict stays on the first screen.
type ShapeProps = { compact: boolean; inner: string; children: ReactNode };

// A wrapped present. The label in the middle is where the screenshot goes.
export function Present({ compact, inner, children }: ShapeProps) {
  const wrapping = compact ? "max-[820px]:hidden" : "";
  return (
    <span className={`relative block rounded-lg bg-[#c8372d] ${compact ? "p-1 min-[820px]:mt-6 min-[820px]:p-7" : "mt-6 p-5 sm:p-7"}`}>
      <span
        aria-hidden
        className={`absolute inset-0 rounded-lg bg-[radial-gradient(circle,#fff8e8_0_2.5px,transparent_3.5px)] bg-size-[26px_26px] opacity-45 ${wrapping}`}
      />
      <span aria-hidden className={`absolute inset-y-0 left-1/2 w-9 -translate-x-1/2 bg-pop ${wrapping}`} />
      <span aria-hidden className={`absolute inset-x-0 top-1/2 h-9 -translate-y-1/2 bg-pop ${wrapping}`} />
      <span className={`relative flex w-full items-center rounded-md bg-surface text-ink ${inner}`}>{children}</span>
      <svg aria-hidden viewBox="0 0 160 70" className={`absolute -top-9 left-1/2 w-36 -translate-x-1/2 ${wrapping}`}>
        <path d="M80 40 C52 -8 8 -4 14 26 C18 48 56 48 80 40Z M80 40 C108 -8 152 -4 146 26 C142 48 104 48 80 40Z" fill="#ffce5c" />
        <path d="M80 40 C60 16 34 12 34 25 C35 36 60 40 80 40Z M80 40 C100 16 126 12 126 25 C125 36 100 40 80 40Z" fill="#d99a1f" />
        <path d="M72 42 L50 68 L66 64 L80 46 L94 64 L110 68 L88 42Z" fill="#f2b83a" />
        <rect x={67} y={28} width={26} height={24} rx={8} fill="#ffdf94" />
      </svg>
    </span>
  );
}

export function Holly({ className }: { className: string }) {
  return (
    <svg aria-hidden viewBox="0 0 64 44" className={className}>
      <path d="M31 30 Q25 33 22 27 Q16 31 14 24 Q8 25 8 18 Q3 17 2 10 Q9 11 11 8 Q15 13 20 11 Q21 17 27 18 Q26 24 31 30Z" fill="#2f7d55" />
      <path d="M33 30 Q39 33 42 27 Q48 31 50 24 Q56 25 56 18 Q61 17 62 10 Q55 11 53 8 Q49 13 44 11 Q43 17 37 18 Q38 24 33 30Z" fill="#1f5c40" />
      <circle cx={32} cy={27} r={5.5} fill="#c8372d" />
      <circle cx={25} cy={35} r={5.5} fill="#c8372d" />
      <circle cx={38} cy={36} r={5.5} fill="#c8372d" />
    </svg>
  );
}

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

// One 240px length of fairy lights, repeated across the page.
const BULBS = [
  { x: 24, y: 23, color: "#ff6b57" },
  { x: 72, y: 37, color: "#ffce5c" },
  { x: 120, y: 42, color: "#7fd6a4" },
  { x: 168, y: 37, color: "#8ecbff" },
  { x: 216, y: 23, color: "#ffce5c" },
];
const tile = (shapes: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="240" height="72">${shapes}</svg>`)}")`;
const WIRE = tile(
  `<path d="M0 8 Q120 60 240 8" fill="none" stroke="#071f16" stroke-width="3"/>` +
    BULBS.map(({ x, y, color }) => `<rect x="${x - 4}" y="${y - 6}" width="8" height="8" rx="2" fill="#071f16"/><ellipse cx="${x}" cy="${y + 10}" rx="7" ry="10" fill="${color}"/>`).join(""),
);
const glow = (odd: number) =>
  tile(
    BULBS.filter((_, i) => i % 2 === odd)
      .map(({ x, y, color }) => `<circle cx="${x}" cy="${y + 10}" r="17" fill="${color}" opacity=".3"/><ellipse cx="${x}" cy="${y + 8}" rx="3" ry="5" fill="#fff" opacity=".85"/>`)
      .join(""),
  );
const GLOWS = [glow(0), glow(1)];

function Tree({ x, y, size, color }: { x: number; y: number; size: number; color: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${size})`}>
      <rect x={-6} y={-8} width={12} height={22} fill="#5a3b22" />
      <path d="M0 -120 L26 -78 H14 L38 -42 H22 L50 -4 H-50 L-22 -42 H-38 L-14 -78 H-26Z" fill={color} />
      <path d="M0 -120 L15 -96 Q7 -90 0 -97 Q-7 -90 -15 -96Z" fill="#fff" />
    </g>
  );
}

function WinterNight({ still }: { still: boolean }) {
  const pause = still ? "[animation-play-state:paused]" : "";
  return (
    <>
      <div className={`snow opacity-30 ${pause}`} />
      <div className={`snow opacity-55 [--tile:640px] [animation-duration:26s] ${pause}`} />
      <div className="absolute inset-x-0 top-0 h-[72px]" style={{ backgroundImage: WIRE }} />
      {GLOWS.map((image, i) => (
        <div
          key={i}
          className={`absolute inset-x-0 top-0 h-[72px] animate-[twinkle_3.6s_ease-in-out_infinite] ${pause}`}
          style={{ backgroundImage: image, animationDelay: `${i * -1.8}s` }}
        />
      ))}
      <svg viewBox="0 0 1600 200" preserveAspectRatio="xMidYMax slice" className="absolute inset-x-0 bottom-0 h-36 w-full sm:h-48">
        <path d="M0 120 Q260 40 560 110 T1120 90 T1600 110 V200 H0Z" fill="#1d5540" />
        <Tree x={150} y={150} size={0.8} color="#0c2e21" />
        <Tree x={640} y={152} size={0.75} color="#0c2e21" />
        <Tree x={740} y={160} size={1.05} color="#2c7a56" />
        <Tree x={930} y={158} size={0.85} color="#0c2e21" />
        <Tree x={1330} y={152} size={1.1} color="#2c7a56" />
        <Tree x={1440} y={156} size={0.8} color="#0c2e21" />
        <path d="M0 160 Q220 118 470 156 T960 150 T1600 146 V200 H0Z" fill="#f4f8f3" />
        <path d="M0 184 Q400 150 800 180 T1600 172 V200 H0Z" fill="#dcebe4" />
      </svg>
    </>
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
