export type Season = "xmas" | "newyear" | "cny";

const SEASONS: Season[] = ["xmas", "newyear", "cny"];
export const DEFAULT_SEASON: Season = "xmas";

// A design shows from this many days before its festive day to this many days after it.
export const DAYS_BEFORE = 15;
export const DAYS_AFTER = 5;

// First day of Chinese New Year, from the Hong Kong Observatory's calendar tables:
// https://www.hko.gov.hk/en/gts/time/conversion.htm
// Don't calculate these with Intl: it is a day out for 2027 and 2030. Add 2032 onwards before February 2031.
export const CHINESE_NEW_YEAR: Record<number, string> = {
  2027: "2027-02-06",
  2028: "2028-01-26",
  2029: "2029-02-13",
  2030: "2030-02-03",
  2031: "2031-01-23",
};

export type SeasonRange = { season: Season; from: string; to: string };

const addDays = (day: string, n: number) => new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);
const later = (a: string, b: string) => (a > b ? a : b);

// Dates are YYYY-MM-DD and inclusive. Where two seasons overlap, the earlier one keeps its festive day
// and the next one takes over the day after.
function buildRanges(): SeasonRange[] {
  const festivals: { season: Season; day: string }[] = Object.values(CHINESE_NEW_YEAR).map((day) => ({ season: "cny", day }));
  for (let year = 2026; year <= 2040; year++) {
    festivals.push({ season: "xmas", day: `${year}-12-25` }, { season: "newyear", day: `${year + 1}-01-01` });
  }
  festivals.sort((a, b) => a.day.localeCompare(b.day));

  return festivals.map(({ season, day }, i) => {
    let from = addDays(day, -DAYS_BEFORE);
    let to = addDays(day, DAYS_AFTER);
    const previous = festivals[i - 1];
    const next = festivals[i + 1];
    if (previous && addDays(previous.day, DAYS_AFTER) >= from) from = later(from, addDays(previous.day, 1));
    if (next && addDays(next.day, -DAYS_BEFORE) <= to) to = later(day, addDays(next.day, -DAYS_BEFORE - 1));
    return { season, from, to };
  });
}

export const SEASON_RANGES = buildRanges();

// Today's date in Kuala Lumpur, which is always UTC+8.
const kualaLumpurDay = (now: Date) => new Date(now.getTime() + 8 * 3_600_000).toISOString().slice(0, 10);

export function seasonOn(now: Date): Season {
  const day = kualaLumpurDay(now);
  return SEASON_RANGES.find((r) => r.from <= day && day <= r.to)?.season ?? DEFAULT_SEASON;
}

// The year the New Year design counts down to, or has just welcomed.
export function newYearOf(now: Date): number {
  const [year, month] = kualaLumpurDay(now).split("-").map(Number);
  return month > 6 ? year + 1 : year;
}

// The page is a static file that can be cached for a long time, so the visitor's browser picks the season.
// This runs in <head>, before anything is drawn. `?season=newyear` previews a season on any date.
// data-season-swap hides the page until React has replaced the default season's words and shapes.
export const SEASON_SCRIPT = `(() => {
  const asked = new URLSearchParams(location.search).get("season");
  const day = new Date(Date.now() + 288e5).toISOString().slice(0, 10);
  const range = ${JSON.stringify(SEASON_RANGES)}.find((r) => r.from <= day && day <= r.to);
  const season = ${JSON.stringify(SEASONS)}.includes(asked) ? asked : range ? range.season : "${DEFAULT_SEASON}";
  const root = document.documentElement;
  root.dataset.season = season;
  if (season !== "${DEFAULT_SEASON}") root.dataset.seasonSwap = "";
})()`;
