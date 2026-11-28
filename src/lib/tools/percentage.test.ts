import { describe, it, expect } from "vitest";
import { ERRORS, passLine, scoreBand, summarize, validatePassMark, validateRow } from "./percentage";

describe("validateRow", () => {
  it("treats blank or half-filled rows as empty", () => {
    expect(validateRow({ obtained: "", max: "" }).status).toBe("empty");
    expect(validateRow({ obtained: "45", max: "" }).status).toBe("empty");
  });
  it("rejects non-numbers", () => {
    expect(validateRow({ obtained: "abc", max: "100" })).toEqual({ status: "error", error: ERRORS.notNumber });
    expect(validateRow({ obtained: "12x", max: "" })).toEqual({ status: "error", error: ERRORS.notNumber });
  });
  it("rejects negatives, zero max and obtained > max", () => {
    expect(validateRow({ obtained: "-1", max: "100" })).toEqual({ status: "error", error: ERRORS.negative });
    expect(validateRow({ obtained: "0", max: "0" })).toEqual({ status: "error", error: ERRORS.maxZero });
    expect(validateRow({ obtained: "101", max: "100" })).toEqual({ status: "error", error: ERRORS.overMax });
  });
  it("accepts valid decimals", () => {
    expect(validateRow({ obtained: " 72.5 ", max: "80" })).toEqual({ status: "ok", obtained: 72.5, max: 80 });
  });
});

describe("summarize", () => {
  it("computes totals and 2-decimal percentage", () => {
    const s = summarize([
      { obtained: "85", max: "100" },
      { obtained: "90", max: "100" },
      { obtained: "84", max: "100" },
    ]);
    expect(s.totalObtained).toBe(259);
    expect(s.totalMax).toBe(300);
    expect(s.percentage).toBe(86.33);
  });
  it("ignores empty rows and returns null when nothing is filled", () => {
    expect(summarize([{ obtained: "", max: "" }]).percentage).toBeNull();
    expect(summarize([{ obtained: "40", max: "80" }, { obtained: "", max: "" }]).percentage).toBe(50);
  });
  it("returns null percentage when any row has an error", () => {
    const s = summarize([{ obtained: "50", max: "100" }, { obtained: "120", max: "100" }]);
    expect(s.hasErrors).toBe(true);
    expect(s.percentage).toBeNull();
  });
  it("only counts the first 6 subjects", () => {
    const rows = Array.from({ length: 7 }, () => ({ obtained: "50", max: "100" }));
    expect(summarize(rows).counted).toBe(6);
  });
});

describe("scoreBand / pass mark", () => {
  it("maps band boundaries", () => {
    expect(scoreBand(90)).toMatch(/Outstanding/);
    expect(scoreBand(89.99)).toMatch(/Excellent/);
    expect(scoreBand(60)).toMatch(/Good/);
    expect(scoreBand(35)).toMatch(/Fair/);
    expect(scoreBand(34.99)).toMatch(/Keep practising/);
  });
  it("validates pass mark range", () => {
    expect(validatePassMark("").status).toBe("empty");
    expect(validatePassMark("35")).toEqual({ status: "ok", value: 35 });
    expect(validatePassMark("101").status).toBe("error");
    expect(validatePassMark("x").status).toBe("error");
  });
  it("builds pass / needs review lines", () => {
    expect(passLine(35, 35)).toEqual({ passed: true, text: "Pass: your overall 35.00% meets the pass mark of 35%." });
    expect(passLine(34.5, 35).passed).toBe(false);
  });
});
