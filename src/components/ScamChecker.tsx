"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Backdrop, Bells, Present, RedPacket, SnowCap, Ticket } from "@/components/scenes";
import { COUNTRIES, type CountryCode } from "@/lib/countries";
import { LANGS, type Lang, type Strings } from "@/lib/i18n";
import { shrinkImage } from "@/lib/image";
import { DEFAULT_SEASON, type Season } from "@/lib/seasons";
import { seasonStrings } from "@/lib/seasonStrings";
import { renderShareCard, warningText } from "@/lib/shareCard";
import type { CheckError, CheckResponse, ErrorCode, Verdict } from "@/lib/types";

type Status = "idle" | "checking" | "done" | "error";
type ErrorKey = "notImage" | "tooMany" | "dailyLimit" | "tooLarge" | "badType" | "checkFailed" | "networkError" | "unreadable" | "noMessageHelp";

// Server errors arrive in English, so the page shows its own translation of each known code.
const ERROR_KEYS: Record<ErrorCode, ErrorKey> = {
  rate_limited: "tooMany",
  daily_limit: "dailyLimit",
  too_large: "tooLarge",
  bad_type: "badType",
  no_image: "checkFailed",
  bad_request: "checkFailed",
  check_failed: "checkFailed",
};

class CheckFailure extends Error {
  constructor(readonly key: ErrorKey) {
    super(key);
  }
}

type Tone = "danger" | "warn" | "ok" | "neutral";

const VERDICT_TONE: Record<Verdict, Tone> = {
  scam: "danger",
  suspicious: "warn",
  likely_safe: "ok",
  no_message: "neutral",
};

const STAMP_TONE: Record<Tone, string> = {
  danger: "border-danger bg-danger/6 text-danger",
  warn: "border-warn bg-warn/6 text-warn",
  ok: "border-ok bg-ok/6 text-ok",
  neutral: "border-neutral bg-neutral/6 text-neutral",
};

const focusRing = "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40";
// For controls that sit straight on the page, which is dark in some seasons.
const pageFocusRing = "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-focus";

const selectClass = `min-h-11 w-full rounded-lg border border-line bg-surface px-3 text-base text-ink disabled:opacity-60 ${pageFocusRing}`;

const primaryButton = `candy min-h-11 rounded-lg bg-accent px-5 py-2 font-semibold text-surface hover:bg-accent/90 disabled:opacity-60 ${focusRing}`;

const linkClass = "font-semibold text-accent underline underline-offset-4";

// The script in <head> has already put the season on <html>, and it doesn't change while the page is open.
const noSubscription = () => () => {};
const readSeason = () => document.documentElement.dataset.season as Season;
const defaultSeason = () => DEFAULT_SEASON;

export function ScamChecker() {
  const season = useSyncExternalStore(noSubscription, readSeason, defaultSeason);
  const [lang, setLang] = useState<Lang>("en");
  const [country, setCountry] = useState<CountryCode>("MY");
  const [status, setStatus] = useState<Status>("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResponse | null>(null);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLElement>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);
  // Only the newest check may update the page, so a slow older request can't overwrite a newer answer.
  const latestRequest = useRef(0);
  const s = seasonStrings(season, lang);

  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.season !== season) return;
    delete root.dataset.seasonSwap;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", getComputedStyle(root).getPropertyValue("--bg").trim());
  }, [season]);

  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-Hans" : lang;
  }, [lang]);

  // A file dropped beside the upload box would otherwise open in place of this page.
  useEffect(() => {
    const ignore = (e: DragEvent) => e.preventDefault();
    window.addEventListener("dragover", ignore);
    window.addEventListener("drop", ignore);
    return () => {
      window.removeEventListener("dragover", ignore);
      window.removeEventListener("drop", ignore);
    };
  }, []);

  useEffect(() => {
    const section = resultRef.current;
    if (!section || (status !== "done" && status !== "error")) return;
    // On a small phone the page can still be scrolled to the sample button, with the verdict out of sight.
    const verdict = section.querySelector("h2")?.getBoundingClientRect();
    if (verdict && (verdict.top < 0 || verdict.bottom > window.innerHeight)) section.scrollIntoView();
    // The button that started the check is disabled or gone by now, so move keyboard users on to the answer.
    if (document.activeElement === document.body) section.focus({ preventScroll: true });
  }, [status]);

  const check = useCallback(
    async (file: File, opts: { lang: Lang; country: CountryCode } = { lang, country }) => {
      if (!file.type.startsWith("image/")) {
        setStatus("error");
        setError("notImage");
        return;
      }
      if (lastFile !== file) {
        setLastFile(file);
        setPreview((old) => {
          if (old) URL.revokeObjectURL(old);
          return URL.createObjectURL(file);
        });
      }
      const requestId = ++latestRequest.current;
      setStatus("checking");
      setResult(null);
      setError(null);
      try {
        const image = await shrinkImage(file).catch(() => {
          throw new CheckFailure("unreadable");
        });
        if (!image) throw new CheckFailure("noMessageHelp");
        const body = new FormData();
        body.append("image", image);
        body.append("country", opts.country);
        body.append("lang", opts.lang);
        const res = await fetch("/api/check", { method: "POST", body }).catch(() => {
          throw new CheckFailure("networkError");
        });
        const data = (await res.json().catch(() => ({ error: "Bad response" }))) as CheckResponse | CheckError;
        if (!res.ok || "error" in data) {
          const code = "code" in data ? data.code : undefined;
          throw new CheckFailure((code && ERROR_KEYS[code]) ?? "checkFailed");
        }
        if (requestId !== latestRequest.current) return;
        setResult(data);
        setStatus("done");
      } catch (err) {
        if (requestId !== latestRequest.current) return;
        setError(err instanceof CheckFailure ? err.key : "checkFailed");
        setStatus("error");
      }
    },
    [country, lang, lastFile],
  );

  // A result is written in the language and for the country it was checked with, so a change re-runs the check
  // instead of leaving a summary and share card in the old language next to the new labels.
  const changeSettings = (next: { lang: Lang; country: CountryCode }) => {
    setLang(next.lang);
    setCountry(next.country);
    if (status === "done" && lastFile) void check(lastFile, next);
  };

  const trySample = useCallback(async () => {
    // Lock the controls while the sample downloads, so nothing else starts a check in between.
    setStatus("checking");
    try {
      const res = await fetch("/samples/fake-parcel-sms.png");
      if (!res.ok) throw new Error(`Sample download failed: ${res.status}`);
      const blob = await res.blob();
      void check(new File([blob], "fake-parcel-sms.png", { type: "image/png" }));
    } catch {
      setError("networkError");
      setStatus("error");
    }
  }, [check]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) void check(file);
  };

  const busy = status === "checking";

  const started = preview !== null;

  const uploadLayout = started
    ? "gap-4 p-3 text-start min-[820px]:flex-col min-[820px]:gap-5 min-[820px]:p-6 min-[820px]:text-center"
    : "min-h-64 flex-col justify-center gap-3 p-6 text-center";
  const uploadContent = preview ? (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview, not optimisable */}
      <img
        src={preview}
        alt=""
        className="size-16 shrink-0 rounded-md object-cover object-top shadow-md min-[820px]:h-auto min-[820px]:max-h-[420px] min-[820px]:w-auto min-[820px]:max-w-[230px] min-[820px]:object-contain min-[820px]:shadow-lg"
      />
      <span className="flex min-w-0 flex-col gap-1">
        <span className={linkClass}>{s.different}</span>
        <span className="text-sm text-ink-2">{s.privacy}</span>
      </span>
    </>
  ) : (
    <>
      <span className="candy rounded-lg bg-accent px-6 py-3 text-lg font-semibold text-surface">{s.choose}</span>
      <span className="text-sm text-ink-2 pointer-coarse:hidden">{s.drop}</span>
      <span className="max-w-64 text-pretty text-ink-2">{s.dropHint}</span>
    </>
  );

  return (
    <div
      className={`mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 min-[820px]:gap-10 sm:px-6 ${
        season === "xmas" ? `pb-40 sm:pb-52 lg:pt-24 ${started ? "pt-20" : "pt-32"}` : "py-8 sm:py-14"
      }`}
    >
      <Backdrop season={season} still={status === "done"} started={started} />
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-wider text-on-page-accent">{s.season}</p>
        <h1 className="max-w-3xl font-head text-[clamp(30px,5vw,50px)] [font-weight:var(--season-weight)] leading-[1.08] text-balance">{s.title}</h1>
        <p className={`max-w-2xl text-lg text-pretty text-on-page-2 ${started ? "max-[820px]:hidden" : ""}`}>{s.intro}</p>
      </header>

      <div className="grid gap-5 min-[820px]:grid-cols-[5fr_7fr] min-[820px]:items-start min-[820px]:gap-8">
        <section aria-label={s.choose} className="flex min-w-0 flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            <label className="flex flex-col gap-1 text-sm text-on-page-2">
              {s.country}
              <select
                value={country}
                onChange={(e) => changeSettings({ lang, country: e.target.value as CountryCode })}
                disabled={busy}
                className={selectClass}
              >
                {COUNTRIES.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.flag} {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1 text-sm text-on-page-2">
              {s.language}
              <select
                value={lang}
                onChange={(e) => changeSettings({ lang: e.target.value as Lang, country })}
                disabled={busy}
                className={selectClass}
              >
                {LANGS.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            disabled={busy}
            className={`block w-full rounded-lg disabled:cursor-wait ${pageFocusRing} ${dragging ? "ring-4 ring-focus" : ""}`}
          >
            {season === "xmas" && (
              <Present compact={started} inner={uploadLayout}>
                {uploadContent}
              </Present>
            )}
            {season === "newyear" && (
              <Ticket lang={lang} compact={started} inner={uploadLayout}>
                {uploadContent}
              </Ticket>
            )}
            {season === "cny" && (
              <RedPacket compact={started} inner={uploadLayout}>
                {uploadContent}
              </RedPacket>
            )}
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void check(file);
              e.target.value = "";
            }}
          />
          {!started && <p className="text-sm text-on-page-2">{s.privacy}</p>}
        </section>

        <section ref={resultRef} tabIndex={-1} aria-live="polite" aria-busy={busy} className={`min-w-0 scroll-mt-4 rounded-[18px] ${pageFocusRing}`}>
          {status === "idle" && (
            <LabelCard>
              <p className="text-ink-2">{s.empty}</p>
              <button type="button" onClick={trySample} className={`min-h-11 self-start rounded-sm text-start ${linkClass} ${focusRing}`}>
                {s.sample}
              </button>
            </LabelCard>
          )}
          {busy && (
            <LabelCard>
              <p className="font-medium">{s.checking}</p>
              <div aria-hidden className="flex animate-pulse flex-col gap-5">
                <div className="flex items-center justify-between">
                  <div className="h-14 w-3/5 -rotate-3 rounded-md bg-line" />
                  <div className="h-10 w-16 rounded-md bg-line" />
                </div>
                <div className="flex flex-col gap-2">
                  <div className="h-4 rounded bg-line" />
                  <div className="h-4 w-4/5 rounded bg-line" />
                </div>
                {[0, 1, 2].map((row) => (
                  <div key={row} className="flex items-center gap-3">
                    <div className="size-7 shrink-0 rounded-full bg-line" />
                    <div className="h-4 w-1/2 rounded bg-line" />
                  </div>
                ))}
              </div>
            </LabelCard>
          )}
          {status === "error" && (
            <LabelCard>
              <div role="alert" className="flex flex-col items-start gap-5">
                <Stamp tone={error === "dailyLimit" ? "warn" : "neutral"}>
                  {error === "dailyLimit" ? s.dailyStamp : error === "noMessageHelp" ? s.no_message : s.notChecked}
                </Stamp>
                <p className="text-lg">{error && s[error]}</p>
              </div>
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
                {!lastFile && error === "networkError" && (
                  <button type="button" onClick={trySample} className={primaryButton}>
                    {s.tryAgain}
                  </button>
                )}
                {lastFile && !["notImage", "badType", "tooLarge", "unreadable", "noMessageHelp", "dailyLimit"].includes(error ?? "") && (
                  <button type="button" onClick={() => void check(lastFile)} className={primaryButton}>
                    {s.tryAgain}
                  </button>
                )}
              </div>
            </LabelCard>
          )}
          {status === "done" && result && <ResultCard data={result} s={s} season={season} />}
        </section>
      </div>
    </div>
  );
}

function LabelCard({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative animate-[fadein_.3s_ease-out]">
      <div className="overflow-hidden rounded-[18px] bg-surface text-ink">
        <div aria-hidden className="label-strip h-1.5" />
        <div className="flex flex-col gap-6 p-5 sm:p-8">{children}</div>
      </div>
      <SnowCap className="hidden [[data-season=xmas]_&]:block" />
    </div>
  );
}

function Stamp({ tone, children }: { tone: Tone; children: React.ReactNode }) {
  return (
    <h2
      className={`-rotate-3 rounded-md border-4 border-double px-4 py-2 font-display text-[clamp(24px,4vw,36px)] font-extrabold uppercase leading-[1.1] text-balance ${STAMP_TONE[tone]}`}
    >
      {children}
    </h2>
  );
}

function ResultCard({ data, s, season }: { data: CheckResponse; s: Strings; season: Season }) {
  const { analysis, meta, report } = data;
  const noMessage = analysis.verdict === "no_message";
  // Reporting and sharing a warning only make sense when something looks wrong.
  const isWarning = analysis.verdict === "scam" || analysis.verdict === "suspicious";
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [manualCopy, setManualCopy] = useState<string | null>(null);

  const shareCard = async () => {
    setSharing(true);
    setActionError(null);
    try {
      const siteUrl = window.location.origin;
      const blob = await renderShareCard(data, s, siteUrl);
      const file = new File([blob], "scam-warning.png", { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], text: warningText(data, s, siteUrl) });
          return;
        } catch (err) {
          // The user closed the share sheet, so don't download anything either.
          if (err instanceof DOMException && err.name === "AbortError") return;
        }
      }
      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement("a"), { href: url, download: "scam-warning.png" });
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error(err);
      setActionError(s.shareFailed);
    } finally {
      setSharing(false);
    }
  };

  const copyText = async () => {
    setActionError(null);
    const text = warningText(data, s, window.location.origin);
    // execCommand runs first, while the tap still counts as a user gesture; in-app browsers (WhatsApp, Facebook)
    // often block the Clipboard API but allow it.
    if (!legacyCopy(text)) {
      try {
        await navigator.clipboard.writeText(text);
      } catch {
        setActionError(s.copyFailed);
        setManualCopy(text);
        return;
      }
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <LabelCard>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Stamp tone={VERDICT_TONE[analysis.verdict]}>{s[analysis.verdict]}</Stamp>
        {!noMessage && (
          <p className="flex shrink-0 items-baseline gap-2">
            <span className="text-3xl font-semibold tabular-nums sm:text-4xl">{analysis.confidence}%</span>
            <span className="text-sm text-ink-2">{s.confident}</span>
          </p>
        )}
      </div>

      {analysis.verdict === "likely_safe" && (
        <p className="flex items-center gap-3 font-semibold">
          {season === "xmas" && analysis.redFlags.length === 0 && <Bells className="w-14 shrink-0" />}
          {s.stillVerify}
        </p>
      )}

      {noMessage ? (
        <p className="text-lg text-pretty">{s.noMessageHelp}</p>
      ) : (
        analysis.summary && <p className="text-lg text-pretty">{analysis.summary}</p>
      )}

      {analysis.redFlags.length > 0 && (
        <div>
          <h3 className="mb-3 font-display text-xl font-semibold">{s.redFlagsFound}</h3>
          <ol className="flex flex-col gap-4">
            {analysis.redFlags.map((f, i) => (
              <li key={i} className="flex gap-3">
                <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-danger text-sm font-bold tabular-nums text-surface">
                  {i + 1}
                </span>
                <span className="min-w-0 pt-0.5">
                  <span className="block font-bold">{f.flag}</span>
                  {f.evidence && <span className="mt-0.5 block font-mono text-sm wrap-anywhere text-ink-2">&ldquo;{f.evidence}&rdquo;</span>}
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {!noMessage && analysis.advice && (
        <div className="border-s-4 border-accent ps-4">
          <h3 className="font-semibold text-accent">{s.whatToDo}</h3>
          <p>{analysis.advice}</p>
        </div>
      )}
      {isWarning && (
        <>
          <p>
            <span className="font-semibold">{s.report} </span>
            {report}
          </p>

          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={shareCard} disabled={sharing} className={primaryButton}>
              {s.shareCard}
            </button>
            <button
              type="button"
              onClick={copyText}
              className={`min-h-11 rounded-lg border border-accent px-5 py-2 font-semibold text-accent hover:bg-surface-2 ${focusRing}`}
            >
              {copied ? s.copied : s.copyText}
            </button>
          </div>
          {actionError && (
            <p role="alert" className="text-danger">
              {actionError}
            </p>
          )}
          {manualCopy && (
            <textarea
              readOnly
              value={manualCopy}
              rows={6}
              aria-label={s.copyText}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded-lg border border-line bg-surface p-3 text-sm"
            />
          )}
        </>
      )}

      <p className="text-sm text-ink-2">{s.disclaimer}</p>

      <footer className="border-t border-dashed border-line pt-4 font-mono text-xs text-ink-2">
        {meta.model} · {(meta.latencyMs / 1000).toFixed(2)}s · via Nebius
      </footer>
    </LabelCard>
  );
}

function legacyCopy(text: string): boolean {
  const area = Object.assign(document.createElement("textarea"), { value: text, readOnly: true });
  area.style.position = "fixed";
  area.style.opacity = "0";
  document.body.appendChild(area);
  area.select();
  try {
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    area.remove();
  }
}
