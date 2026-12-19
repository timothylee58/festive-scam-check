export type Verdict = "scam" | "suspicious" | "likely_safe" | "no_message";

export interface RedFlag {
  flag: string;
  evidence: string;
}

export interface ScamAnalysis {
  verdict: Verdict;
  confidence: number;
  summary: string;
  redFlags: RedFlag[];
  advice: string;
  detectedLanguage: string;
}

export interface CheckResponse {
  analysis: ScamAnalysis;
  report: string;
  meta: {
    model: string;
    country: string;
    latencyMs: number;
    provider: "Nebius Token Factory";
  };
}

export interface CheckError {
  error: string;
  // Lets the page show a translated message for errors it knows about.
  code?: ErrorCode;
}

export type ErrorCode = "rate_limited" | "daily_limit" | "too_large" | "bad_type" | "no_image" | "bad_request" | "check_failed";
