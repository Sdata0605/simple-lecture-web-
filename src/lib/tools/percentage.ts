export interface SubjectInput {
  obtained: string;
  max: string;
}

export type RowResult =
  | { status: "empty" }
  | { status: "error"; error: string }
  | { status: "ok"; obtained: number; max: number };

export const MAX_SUBJECTS = 6;

export const ERRORS = {
  notNumber: "Marks must be numbers.",
  negative: "Marks cannot be negative.",
  maxZero: "Maximum marks must be greater than 0.",
  overMax: "Marks obtained cannot be more than maximum marks.",
  passMark: "Pass mark must be a number from 0 to 100.",
} as const;

/** Strict decimal parse. Returns null for blank input, NaN for anything that is not a plain decimal number. */
export function parseMark(raw: string): number | null {
  const s = raw.trim();
  if (s === "") return null;
  if (!/^-?\d+(\.\d+)?$|^-?\.\d+$/.test(s)) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

export function validateRow(row: SubjectInput): RowResult {
  const o = parseMark(row.obtained);
  const m = parseMark(row.max);
  if (o === null || m === null) {
    // Only one (or neither) field filled: still flag non-numbers early.
    if ((o !== null && Number.isNaN(o)) || (m !== null && Number.isNaN(m))) {
      return { status: "error", error: ERRORS.notNumber };
    }
    return { status: "empty" };
  }
  if (Number.isNaN(o) || Number.isNaN(m)) return { status: "error", error: ERRORS.notNumber };
  if (o < 0 || m < 0) return { status: "error", error: ERRORS.negative };
  if (m <= 0) return { status: "error", error: ERRORS.maxZero };
  if (o > m) return { status: "error", error: ERRORS.overMax };
  return { status: "ok", obtained: o, max: m };
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export interface Summary {
  rows: RowResult[];
  hasErrors: boolean;
  counted: number;
  totalObtained: number;
  totalMax: number;
  /** null when nothing valid to compute or any row has an error */
  percentage: number | null;
}

export function summarize(rows: SubjectInput[]): Summary {
  const results = rows.slice(0, MAX_SUBJECTS).map(validateRow);
  let totalObtained = 0;
  let totalMax = 0;
  let counted = 0;
  let hasErrors = false;
  for (const r of results) {
    if (r.status === "error") hasErrors = true;
    if (r.status === "ok") {
      totalObtained += r.obtained;
      totalMax += r.max;
      counted += 1;
    }
  }
  const percentage = !hasErrors && counted > 0 && totalMax > 0 ? round2((totalObtained / totalMax) * 100) : null;
  return {
    rows: results,
    hasErrors,
    counted,
    totalObtained: round2(totalObtained),
    totalMax: round2(totalMax),
    percentage,
  };
}

export function scoreBand(percentage: number): string {
  if (percentage >= 90) return "Outstanding score band (90%+)";
  if (percentage >= 75) return "Excellent score band (75-89.99%)";
  if (percentage >= 60) return "Good score band (60-74.99%)";
  if (percentage >= 35) return "Fair score band (35-59.99%)";
  return "Keep practising (below 35%)";
}

export type PassMarkResult = { status: "empty" } | { status: "error"; error: string } | { status: "ok"; value: number };

export function validatePassMark(raw: string): PassMarkResult {
  const n = parseMark(raw);
  if (n === null) return { status: "empty" };
  if (Number.isNaN(n) || n < 0 || n > 100) return { status: "error", error: ERRORS.passMark };
  return { status: "ok", value: n };
}

export function passLine(percentage: number, passMark: number): { passed: boolean; text: string } {
  const p = percentage.toFixed(2);
  if (percentage >= passMark) {
    return { passed: true, text: `Pass: your overall ${p}% meets the pass mark of ${passMark}%.` };
  }
  return { passed: false, text: `Needs review: your overall ${p}% is below the pass mark of ${passMark}%.` };
}
