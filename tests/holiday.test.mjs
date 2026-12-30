import assert from "node:assert/strict";
import test from "node:test";
import {
  getNewYearCountdown,
  getShanghaiHoliday,
  getShanghaiNewYearNumber,
  PIXEL_DIGITS,
} from "../src/utils/holiday.ts";

test("getShanghaiHoliday detects christmas, newyear, and normal dates", () => {
  assert.equal(getShanghaiHoliday(new Date("2026-12-24T12:00:00+08:00")), "christmas");
  assert.equal(getShanghaiHoliday(new Date("2026-12-31T01:25:00+08:00")), "newyear");
  assert.equal(getShanghaiHoliday(new Date("2027-01-05T23:00:00+08:00")), "newyear");
  assert.equal(getShanghaiHoliday(new Date("2027-01-06T00:10:00+08:00")), "none");
});

test("getShanghaiNewYearNumber resolves upcoming year before midnight and same year after", () => {
  assert.equal(getShanghaiNewYearNumber(new Date("2026-12-31T01:25:00+08:00")), 2027);
  assert.equal(getShanghaiNewYearNumber(new Date("2027-01-03T10:00:00+08:00")), 2027);
  assert.equal(getShanghaiNewYearNumber(new Date("2027-12-31T20:00:00+08:00")), 2028);
});

test("getNewYearCountdown reports remaining time before midnight and null afterwards", () => {
  const before = getNewYearCountdown(new Date("2026-12-31T23:59:30+08:00"));
  assert.ok(before);
  assert.equal(before.remainingMs, 30_000);
  assert.match(before.label, /30 秒/);

  assert.equal(getNewYearCountdown(new Date("2027-01-01T00:00:01+08:00")), null);
});

test("PIXEL_DIGITS contains non-empty SVG path strings for digits 0-9", () => {
  for (let d = 0; d <= 9; d += 1) {
    const path = PIXEL_DIGITS[String(d)];
    assert.equal(typeof path, "string");
    assert.ok(path.length > 0, `missing path for digit ${d}`);
  }
});
