import assert from "node:assert/strict";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { CHINESE_NEW_YEAR, newYearOf, SEASON_RANGES, SEASON_SCRIPT, seasonOn } from "../src/lib/seasons.ts";

const noon = (day) => new Date(`${day}T12:00:00+08:00`);

// What the browser script picks, so it can't drift from seasonOn.
function scriptSeason(now, search = "") {
  const root = { dataset: {} };
  class FakeDate extends Date {
    static now = () => now.getTime();
  }
  runInNewContext(SEASON_SCRIPT, { document: { documentElement: root }, location: { search }, URLSearchParams, Date: FakeDate });
  return root.dataset;
}

const CASES = [
  ["2026-12-09", "xmas"], // outside every window, so the default
  ["2026-12-10", "xmas"],
  ["2026-12-17", "xmas"],
  ["2026-12-25", "xmas"],
  ["2026-12-26", "newyear"],
  ["2027-01-01", "newyear"],
  ["2027-01-06", "newyear"],
  ["2027-01-07", "xmas"],
  ["2027-01-21", "xmas"],
  ["2027-01-22", "cny"],
  ["2027-02-06", "cny"],
  ["2027-02-11", "cny"],
  ["2027-02-12", "xmas"],
  ["2027-07-15", "xmas"],
  ["2028-01-10", "xmas"],
  ["2028-01-11", "cny"],
  ["2028-01-31", "cny"],
];

for (const [day, season] of CASES) {
  test(`${day} shows ${season}`, () => {
    assert.equal(seasonOn(noon(day)), season);
    assert.equal(scriptSeason(noon(day)).season, season);
  });
}

test("the windows are the agreed ones", () => {
  assert.deepEqual(SEASON_RANGES.slice(0, 3), [
    { season: "xmas", from: "2026-12-10", to: "2026-12-25" },
    { season: "newyear", from: "2026-12-26", to: "2027-01-06" },
    { season: "cny", from: "2027-01-22", to: "2027-02-11" },
  ]);
});

test("the day changes at midnight in Kuala Lumpur, not UTC", () => {
  assert.equal(seasonOn(new Date("2026-12-25T15:59:59Z")), "xmas");
  assert.equal(seasonOn(new Date("2026-12-25T16:00:00Z")), "newyear");
});

test("windows never overlap and every festive day keeps its own season", () => {
  for (let i = 1; i < SEASON_RANGES.length; i++) assert.ok(SEASON_RANGES[i - 1].to < SEASON_RANGES[i].from);
  for (const day of Object.values(CHINESE_NEW_YEAR)) assert.equal(seasonOn(noon(day)), "cny");
});

test("?season= previews a season, and unknown values are ignored", () => {
  assert.deepEqual(scriptSeason(noon("2026-12-19"), "?season=cny"), { season: "cny", seasonSwap: "" });
  assert.deepEqual(scriptSeason(noon("2026-12-19"), "?season=easter"), { season: "xmas" });
  assert.deepEqual(scriptSeason(noon("2027-02-06"), "?season=xmas"), { season: "xmas" });
});

test("the New Year ticket shows the right year", () => {
  assert.equal(newYearOf(noon("2026-12-31")), 2027);
  assert.equal(newYearOf(noon("2027-01-01")), 2027);
});
