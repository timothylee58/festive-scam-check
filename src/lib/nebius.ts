import type { Country } from "./countries";
import type { RedFlag, ScamAnalysis, Verdict } from "./types";

const BASE_URL = process.env.NEBIUS_BASE_URL ?? "https://api.tokenfactory.nebius.com/v1";
export const NEBIUS_MODEL = process.env.NEBIUS_MODEL ?? "Qwen/Qwen2.5-VL-72B-Instruct";

const BASE_PROMPT = `You are a fraud analyst who checks screenshots of messages (SMS, WhatsApp, email, parcel notices) for scams.
Christmas parcel-delivery and gift-card scams are common right now. Look for: fake courier names or look-alike domains, shortened or odd links, small "redelivery" or "customs" fees, urgency or threats, requests for card details, OTPs, gift cards or bank logins, mismatched sender numbers, spelling and grammar errors, and prizes that are too good to be true.
The message may be in any language (e.g. English, Malay, Chinese, Indonesian, Tamil). Judge it in its own language.
Reply with ONLY a JSON object, no markdown, in this exact shape:
{"verdict":"scam"|"suspicious"|"likely_safe","confidence":0-100,"summary":"one sentence","red_flags":[{"flag":"short name","evidence":"exact text or detail from the image"}],"advice":"one or two sentences of what the reader should do","detected_language":"language of the message"}
If the image is not a message at all, use verdict "likely_safe", confidence 0, and say so in the summary.`;

function buildPrompt(country: Country, answerLanguage: string): string {
  return `${BASE_PROMPT}
The reader is in ${country.name}. Scams common there: ${country.patterns}
Write "summary", "flag", and "advice" in ${answerLanguage}. Keep "evidence" as the exact original text from the image. Keep JSON keys and verdict values in English.`;
}

const VERDICTS: Verdict[] = ["scam", "suspicious", "likely_safe"];

// Vision models sometimes wrap JSON in prose or code fences, so grab the outermost object.
function extractJson(text: string): unknown {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("Model did not return JSON");
  return JSON.parse(text.slice(start, end + 1));
}

function normalise(raw: unknown): ScamAnalysis {
  const r = (raw ?? {}) as Record<string, unknown>;
  const verdict = VERDICTS.includes(r.verdict as Verdict) ? (r.verdict as Verdict) : "suspicious";
  const confidence = Math.max(0, Math.min(100, Math.round(Number(r.confidence) || 0)));
  const flags = Array.isArray(r.red_flags) ? r.red_flags : [];
  const redFlags: RedFlag[] = flags
    .map((f) => {
      const o = (f ?? {}) as Record<string, unknown>;
      return { flag: String(o.flag ?? "").trim(), evidence: String(o.evidence ?? "").trim() };
    })
    .filter((f) => f.flag.length > 0)
    .slice(0, 8);
  return {
    verdict,
    confidence,
    summary: String(r.summary ?? "").trim(),
    redFlags,
    advice: String(r.advice ?? "").trim(),
    detectedLanguage: String(r.detected_language ?? "unknown").trim(),
  };
}

export async function analyseScreenshot(
  dataUrl: string,
  opts: { country: Country; answerLanguage: string },
): Promise<ScamAnalysis> {
  const apiKey = process.env.NEBIUS_API_KEY;
  if (!apiKey) throw new Error("NEBIUS_API_KEY is not set on the server");

  const res = await fetch(`${BASE_URL}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: NEBIUS_MODEL,
      temperature: 0.1,
      max_tokens: 700,
      messages: [
        { role: "system", content: buildPrompt(opts.country, opts.answerLanguage) },
        {
          role: "user",
          content: [
            { type: "text", text: "Is this message a scam? Answer with the JSON object only." },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!res.ok) {
    const detail = (await res.text()).slice(0, 300);
    throw new Error(`Nebius API ${res.status}: ${detail}`);
  }

  const json = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = json.choices?.[0]?.message?.content ?? "";
  return normalise(extractJson(content));
}
