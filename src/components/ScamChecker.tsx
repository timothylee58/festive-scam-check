"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { COUNTRIES, type CountryCode } from "@/lib/countries";
import { LANGS, t, type Lang, type Strings } from "@/lib/i18n";
import { shrinkImage } from "@/lib/image";
import { renderShareCard, warningText } from "@/lib/shareCard";
import type { CheckError, CheckResponse, ErrorCode, Verdict } from "@/lib/types";

type Status = "idle" | "checking" | "done" | "error";
type ErrorKey = "notImage" | "tooMany" | "dailyLimit" | "tooLarge" | "badType" | "checkFailed" | "networkError" | "unreadable";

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

const VERDICT_STYLE: Record<Verdict, { tone: string; icon: string }> = {
  scam: { tone: "bg-red-50 text-red-800 ring-red-200", icon: "⛔" },
  suspicious: { tone: "bg-amber-50 text-amber-900 ring-amber-200", icon: "⚠️" },
  likely_safe: { tone: "bg-emerald-50 text-emerald-800 ring-emerald-200", icon: "✅" },
  no_message: { tone: "bg-zinc-100 text-zinc-800 ring-zinc-300", icon: "❔" },
};

const selectClass =
  "rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-200";

export function ScamChecker() {
  const [lang, setLang] = useState<Lang>("en");
  const [country, setCountry] = useState<CountryCode>("MY");
  const [status, setStatus] = useState<Status>("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResponse | null>(null);
  const [error, setError] = useState<ErrorKey | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const [lastFile, setLastFile] = useState<File | null>(null);
  // Only the newest check may update the page, so a slow older request can't overwrite a newer answer.
  const latestRequest = useRef(0);
  const s = t(lang);

  useEffect(() => {
    document.documentElement.lang = lang === "zh" ? "zh-Hans" : lang;
  }, [lang]);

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

  return (
    <div className="flex flex-col gap-8">
      <header className="flex flex-col gap-3">
        <p className="text-sm font-semibold uppercase tracking-widest text-red-700">{s.eyebrow}</p>
        <h1 className="text-3xl font-bold tracking-tight text-balance text-zinc-900 sm:text-4xl">{s.title}</h1>
        <p className="max-w-2xl text-pretty text-zinc-600">{s.intro}</p>
      </header>

      <div className="flex flex-wrap gap-4">
        <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600">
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
        <label className="flex flex-col gap-1 text-xs font-medium text-zinc-600">
          {s.language}
          <select value={lang} onChange={(e) => changeSettings({ lang: e.target.value as Lang, country })} disabled={busy} className={selectClass}>
            {LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section aria-label={s.drop} className="flex flex-col gap-3">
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
            className={`flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-300 disabled:cursor-wait ${
              dragging ? "border-red-500 bg-red-50" : "border-zinc-300 bg-white hover:border-red-400 hover:bg-red-50/40"
            }`}
          >
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element -- local blob preview, not optimisable
              <img src={preview} alt="" className="max-h-80 rounded-lg object-contain shadow" />
            ) : (
              <>
                <span aria-hidden className="text-4xl">
                  📱
                </span>
                <span className="text-base font-semibold text-zinc-900">{s.drop}</span>
                <span className="text-sm text-zinc-500">{s.dropHint}</span>
              </>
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
          <button
            type="button"
            onClick={trySample}
            disabled={busy}
            className="self-start text-sm font-medium text-red-700 underline underline-offset-4 hover:text-red-900 disabled:opacity-50"
          >
            {s.sample}
          </button>
          <p className="text-xs text-zinc-500">{s.privacy}</p>
        </section>

        <section aria-live="polite" aria-busy={busy} className="flex flex-col">
          {status === "idle" && (
            <div className="flex h-full min-h-64 items-center justify-center rounded-2xl bg-zinc-100 p-6 text-center text-sm text-zinc-500">
              {s.empty}
            </div>
          )}
          {status === "checking" && (
            <div className="flex h-full min-h-64 flex-col items-center justify-center gap-3 rounded-2xl bg-zinc-100 p-6">
              <span className="size-8 animate-spin rounded-full border-4 border-zinc-300 border-t-red-600" aria-hidden />
              <span className="text-sm text-zinc-600">{s.checking}</span>
            </div>
          )}
          {status === "error" && (
            <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl bg-red-50 p-6 text-sm text-red-800 ring-1 ring-red-200">
              <p>{error && s[error]}</p>
              {lastFile && !["notImage", "badType", "tooLarge", "unreadable", "dailyLimit"].includes(error ?? "") && (
                <button
                  type="button"
                  onClick={() => void check(lastFile)}
                  className="rounded-lg bg-red-700 px-4 py-2 font-semibold text-white hover:bg-red-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-300"
                >
                  {s.tryAgain}
                </button>
              )}
            </div>
          )}
          {status === "done" && result && <ResultCard data={result} s={s} />}
        </section>
      </div>
    </div>
  );
}

function ResultCard({ data, s }: { data: CheckResponse; s: Strings }) {
  const { analysis, meta, report } = data;
  const style = VERDICT_STYLE[analysis.verdict];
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
    <article className="flex animate-[fadein_.3s_ease-out] flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200">
      <header className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 ring-1 ${style.tone}`}>
        <span className="flex items-center gap-2 text-lg font-bold">
          <span aria-hidden>{style.icon}</span>
          {s[analysis.verdict]}
        </span>
        {!noMessage && (
          <span className="text-sm font-medium">
            {analysis.confidence}% {s.confident}
          </span>
        )}
      </header>

      {analysis.verdict === "likely_safe" && <p className="text-sm font-medium text-zinc-700">{s.stillVerify}</p>}

      {noMessage ? (
        <p className="text-zinc-800">{s.noMessageHelp}</p>
      ) : (
        analysis.summary && <p className="text-zinc-800">{analysis.summary}</p>
      )}

      {analysis.redFlags.length > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-500">{s.redFlags}</h2>
          <ul className="flex flex-col gap-2">
            {analysis.redFlags.map((f, i) => (
              <li key={i} className="rounded-lg bg-zinc-50 p-3 text-sm">
                <span className="font-semibold text-zinc-900">🚩 {f.flag}</span>
                {f.evidence && <span className="mt-1 block break-words text-zinc-600">&ldquo;{f.evidence}&rdquo;</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {!noMessage && analysis.advice && (
        <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">
          <span className="font-semibold">{s.whatToDo} </span>
          {analysis.advice}
        </p>
      )}
      {isWarning && (
        <>
          <p className="text-sm text-zinc-700">
            <span className="font-semibold">{s.report} </span>
            {report}
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={shareCard}
              disabled={sharing}
              className="rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white hover:bg-red-800 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-300 disabled:opacity-60"
            >
              {s.shareCard}
            </button>
            <button
              type="button"
              onClick={copyText}
              className="rounded-lg px-4 py-2 text-sm font-semibold text-zinc-800 ring-1 ring-zinc-300 hover:bg-zinc-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-zinc-300"
            >
              {copied ? s.copied : s.copyText}
            </button>
          </div>
          {actionError && (
            <p role="alert" className="text-sm text-red-700">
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
              className="w-full rounded-lg border border-zinc-300 p-3 text-sm text-zinc-800"
            />
          )}
        </>
      )}

      <p className="text-xs text-zinc-500">{s.disclaimer}</p>

      <footer className="flex flex-wrap gap-x-4 gap-y-1 border-t border-zinc-100 pt-3 font-mono text-xs text-zinc-500">
        <span>Model: {meta.model}</span>
        <span>Latency: {(meta.latencyMs / 1000).toFixed(2)}s</span>
        <span>Via {meta.provider}</span>
        <span>Language: {analysis.detectedLanguage}</span>
      </footer>
    </article>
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
