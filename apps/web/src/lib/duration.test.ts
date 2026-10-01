import { describe, expect, it } from "vite-plus/test";
import {
  formatDuration,
  MAX_DURATION_SECONDS,
  parseDuration,
  totalLoggedSeconds,
} from "./duration";

describe("parseDuration", () => {
  it("reads a bare number as minutes", () => {
    expect(parseDuration("90")).toBe(5400);
    expect(parseDuration("45")).toBe(2700);
  });

  it("reads hour and minute units", () => {
    expect(parseDuration("2h")).toBe(7200);
    expect(parseDuration("30m")).toBe(1800);
    expect(parseDuration("1h 30m")).toBe(5400);
  });

  it("accepts the long and short spellings of each unit", () => {
    expect(parseDuration("2hrs")).toBe(7200);
    expect(parseDuration("2 hours")).toBe(7200);
    expect(parseDuration("15 mins")).toBe(900);
    expect(parseDuration("15 minutes")).toBe(900);
  });

  it("accepts fractional hours", () => {
    expect(parseDuration("1.5h")).toBe(5400);
    expect(parseDuration("0.25h")).toBe(900);
  });

  it("ignores casing, padding and separators", () => {
    expect(parseDuration("  1H30M  ")).toBe(5400);
    expect(parseDuration("1h, 30m")).toBe(5400);
  });

  it("rejects trailing junk instead of parsing the prefix", () => {
    expect(parseDuration("1h potato")).toBeNull();
    expect(parseDuration("abc")).toBeNull();
  });

  it("rejects empty, zero and negative input", () => {
    expect(parseDuration("")).toBeNull();
    expect(parseDuration("   ")).toBeNull();
    expect(parseDuration("0")).toBeNull();
    expect(parseDuration("0m")).toBeNull();
    expect(parseDuration("-30m")).toBeNull();
  });

  it("rejects entries longer than a single day", () => {
    expect(parseDuration("24h")).toBe(MAX_DURATION_SECONDS);
    expect(parseDuration("25h")).toBeNull();
    expect(parseDuration("999999")).toBeNull();
  });
});

describe("formatDuration", () => {
  it("formats hours, minutes and both", () => {
    expect(formatDuration(7200)).toBe("2h");
    expect(formatDuration(1800)).toBe("30m");
    expect(formatDuration(5400)).toBe("1h 30m");
  });

  it("falls back to zero for missing or running entries", () => {
    expect(formatDuration(null)).toBe("0m");
    expect(formatDuration(undefined)).toBe("0m");
    expect(formatDuration(0)).toBe("0m");
  });

  it("round-trips what parseDuration produces", () => {
    for (const input of ["2h", "30m", "1h 30m"]) {
      expect(formatDuration(parseDuration(input))).toBe(input);
    }
  });
});

describe("totalLoggedSeconds", () => {
  it("sums stored durations", () => {
    expect(totalLoggedSeconds([{ duration: 3600 }, { duration: 1800 }])).toBe(
      5400,
    );
  });

  it("skips running entries that have no duration yet", () => {
    expect(totalLoggedSeconds([{ duration: 3600 }, { duration: null }])).toBe(
      3600,
    );
  });

  it("is zero for an empty task", () => {
    expect(totalLoggedSeconds([])).toBe(0);
  });
});
