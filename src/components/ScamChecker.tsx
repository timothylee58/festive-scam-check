"use client";

import { useCallback, useRef, useState } from "react";
import { shrinkImage } from "@/lib/image";
import type { CheckError, CheckResponse, Verdict } from "@/lib/types";

type Status = "idle" | "checking" | "done" | "error";

const VERDICT_STYLE: Record<Verdict, { label: string; tone: string; icon: string }> = {
  scam: { label: "Likely a scam", tone: "bg-red-50 text-red-800 ring-red-200", icon: "⛔" },
  suspicious: { label: "Suspicious", tone: "bg-amber-50 text-amber-900 ring-amber-200", icon: "⚠️" },
  likely_safe: { label: "Looks safe", tone: "bg-emerald-50 text-emerald-800 ring-emerald-200", icon: "✅" },
};

export function ScamChecker() {
  const [status, setStatus] = useState<Status>("idle");
  const [preview, setPreview] = useState<string | null>(null);
  const [result, setResult] = useState<CheckResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const check = useCallback(async (file: File) => {
    if (!file.type.startsWith("image/")) {
      setStatus("error");
      setError("That file isn't an image. Upload a PNG or JPG screenshot.");
      return;
    }
    setPreview((old) => {
      if (old) URL.revokeObjectURL(old);
      return URL.createObjectURL(file);
    });
    setStatus("checking");
    setResult(null);
    setError(null);
    try {
      const body = new FormData();
      body.append("image", await shrinkImage(file));
      const res = await fetch("/api/check", { method: "POST", body });
      const data = (await res.json()) as CheckResponse | CheckError;
      if (!res.ok || "error" in data) throw new Error("error" in data ? data.error : "Request failed");
      setResult(data);
      setStatus("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setStatus("error");
    }
  }, []);

  const trySample = useCallback(async () => {
    const res = await fetch("/samples/fake-parcel-sms.png");
    const blob = await res.blob();
    void check(new File([blob], "fake-parcel-sms.png", { type: "image/png" }));
  }, [check]);

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) void check(file);
  };

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <section aria-label="Upload a screenshot" className="flex flex-col gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          disabled={status === "checking"}
          className={`flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-red-300 disabled:cursor-wait ${
            dragging ? "border-red-500 bg-red-50" : "border-zinc-300 bg-white hover:border-red-400 hover:bg-red-50/40"
          }`}
        >
          {preview ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob preview, not optimisable
            <img src={preview} alt="Your uploaded screenshot" className="max-h-80 rounded-lg object-contain shadow" />
          ) : (
            <>
              <span aria-hidden className="text-4xl">📱</span>
              <span className="text-base font-semibold text-zinc-900">Drop a screenshot here, or tap to choose</span>
              <span className="text-sm text-zinc-500">Suspicious SMS, parcel notice or gift-card email. PNG or JPG.</span>
            </>
          )}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="sr-only"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void check(file);
            e.target.value = "";
          }}
        />
        <button
          type="button"
          onClick={trySample}
          disabled={status === "checking"}
          className="self-start text-sm font-medium text-red-700 underline underline-offset-4 hover:text-red-900 disabled:opacity-50"
        >
          No screenshot? Try a fictional fake parcel SMS
        </button>
        <p className="text-xs text-zinc-500">Your image is sent to the AI model for this check only and is not stored.</p>
      </section>

      <section aria-live="polite" aria-busy={status === "checking"} className="flex flex-col">
        {status === "idle" && (
          <div className="flex h-full min-h-64 items-center justify-center rounded-2xl bg-zinc-100 p-6 text-center text-sm text-zinc-500">
            Your verdict and red flags will appear here.
          </div>
        )}

        {status === "checking" && (
          <div className="flex h-full min-h-64 flex-col items-center justify-center gap-3 rounded-2xl bg-zinc-100 p-6">
            <span className="size-8 animate-spin rounded-full border-4 border-zinc-300 border-t-red-600" aria-hidden />
            <span className="text-sm text-zinc-600">Reading the message and checking for scam patterns…</span>
          </div>
        )}

        {status === "error" && (
          <div role="alert" className="rounded-2xl bg-red-50 p-6 text-sm text-red-800 ring-1 ring-red-200">
            {error}
          </div>
        )}

        {status === "done" && result && <ResultCard data={result} />}
      </section>
    </div>
  );
}

function ResultCard({ data }: { data: CheckResponse }) {
  const { analysis, meta } = data;
  const style = VERDICT_STYLE[analysis.verdict];
  return (
    <article className="flex flex-col gap-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200 animate-[fadein_.3s_ease-out]">
      <header className={`flex items-center justify-between gap-3 rounded-xl px-4 py-3 ring-1 ${style.tone}`}>
        <span className="flex items-center gap-2 text-lg font-bold">
          <span aria-hidden>{style.icon}</span>
          {style.label}
        </span>
        <span className="text-sm font-medium">{analysis.confidence}% confident</span>
      </header>

      {analysis.summary && <p className="text-zinc-800">{analysis.summary}</p>}

      {analysis.redFlags.length > 0 && (
        <div>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-zinc-500">Red flags</h2>
          <ul className="flex flex-col gap-2">
            {analysis.redFlags.map((f, i) => (
              <li key={i} className="rounded-lg bg-zinc-50 p-3 text-sm">
                <span className="font-semibold text-zinc-900">🚩 {f.flag}</span>
                {f.evidence && <span className="mt-1 block text-zinc-600">&ldquo;{f.evidence}&rdquo;</span>}
              </li>
            ))}
          </ul>
        </div>
      )}

      {analysis.advice && (
        <p className="rounded-lg bg-blue-50 p-3 text-sm text-blue-900">
          <span className="font-semibold">What to do: </span>
          {analysis.advice}
        </p>
      )}

      <footer className="flex flex-wrap gap-x-4 gap-y-1 border-t border-zinc-100 pt-3 font-mono text-xs text-zinc-500">
        <span>Model: {meta.model}</span>
        <span>Latency: {(meta.latencyMs / 1000).toFixed(2)}s</span>
        <span>Via {meta.provider}</span>
        <span>Language: {analysis.detectedLanguage}</span>
      </footer>
    </article>
  );
}
