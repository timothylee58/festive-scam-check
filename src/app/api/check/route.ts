import { findCountry } from "@/lib/countries";
import { isLang, LANGS } from "@/lib/i18n";
import { analyseScreenshot, NEBIUS_MODEL } from "@/lib/nebius";
import { isRateLimited, takeDailyCheck } from "@/lib/rateLimit";
import type { CheckError, CheckResponse } from "@/lib/types";

const MAX_BYTES = 4 * 1024 * 1024;
// Leaves room for the multipart wrapper around a 4 MB image.
const MAX_REQUEST_BYTES = 5 * 1024 * 1024;
const ALLOWED = ["image/png", "image/jpeg", "image/webp"];

// The model call gives up after 55 seconds, just before this limit.
export const maxDuration = 60;

export async function POST(request: Request) {
  if (Number(request.headers.get("content-length")) > MAX_REQUEST_BYTES) {
    return Response.json({ error: "Image is over 4 MB.", code: "too_large" } satisfies CheckError, { status: 413 });
  }
  if (await isRateLimited(request)) {
    return Response.json(
      { error: "Too many checks. Try again in a minute.", code: "rate_limited" } satisfies CheckError,
      { status: 429, headers: { "Retry-After": "60" } },
    );
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Send the screenshot as multipart form data.", code: "bad_request" } satisfies CheckError, { status: 400 });
  }

  const file = form.get("image");
  if (!(file instanceof File)) {
    return Response.json({ error: "No screenshot attached.", code: "no_image" } satisfies CheckError, { status: 400 });
  }
  if (!ALLOWED.includes(file.type)) {
    return Response.json({ error: "Use a PNG, JPEG or WebP image.", code: "bad_type" } satisfies CheckError, { status: 415 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "Image is over 4 MB.", code: "too_large" } satisfies CheckError, { status: 413 });
  }

  const country = findCountry(String(form.get("country") ?? ""));
  const langField = form.get("lang");
  const lang = isLang(langField) ? langField : "en";
  const { modelName: answerLanguage, flagExamples, foreignSender } = LANGS.find((l) => l.code === lang)!;

  // The image is only forwarded to the model and never stored.
  const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
  const dataUrl = `data:${file.type};base64,${base64}`;

  const started = performance.now();
  try {
    // Only checks that are about to reach the model count, so bad requests can't use up the day's allowance.
    if (!(await takeDailyCheck())) {
      return Response.json(
        { error: "Daily limit reached. Try again tomorrow.", code: "daily_limit" } satisfies CheckError,
        { status: 429 },
      );
    }
    const analysis = await analyseScreenshot(dataUrl, { country, answerLanguage, flagExamples, foreignSender });
    const latencyMs = Math.round(performance.now() - started);
    const body: CheckResponse = {
      analysis,
      report: country.report[lang],
      meta: { model: NEBIUS_MODEL, country: country.code, latencyMs, provider: "Nebius Token Factory" },
    };
    return Response.json(body);
  } catch (err) {
    console.error("[check] analysis failed:", err);
    return Response.json(
      { error: "The scam check failed. Please try again in a moment.", code: "check_failed" } satisfies CheckError,
      { status: 502 },
    );
  }
}
