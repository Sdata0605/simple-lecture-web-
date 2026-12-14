// Maths on the lesson board. When a student asks a maths problem the teacher solves it step by step, writing
// each line of working as LaTeX in a slide bullet; the board typesets it (KaTeX) and lays the steps out like a
// worked solution. These helpers decide what a bullet is and clean up the LaTeX models actually send.

/** LaTeX commands that mean "this line is maths" even when the model forgot the $ signs. */
const LATEX_COMMAND =
  /\\(frac|dfrac|sqrt|times|cdot|div|boxed|pm|le|ge|leq|geq|neq|approx|pi|theta|alpha|beta|sum|int|lim|log|sin|cos|tan|Rightarrow|rightarrow|therefore|angle|triangle|text)(?![a-zA-Z])/;

/** Converts \( \) and \[ \] (which the markdown renderer does not read) to $ and $$. */
export function normalizeMathDelimiters(line: string): string {
  return line
    .replace(/\\\[([\s\S]+?)\\\]/g, (_match, inner: string) => "$$" + inner.trim() + "$$")
    .replace(/\\\(([\s\S]+?)\\\)/g, (_match, inner: string) => "$" + inner.trim() + "$");
}

/**
 * Markdown with $ / $$ maths, whichever delimiters the model used: \( \) and \[ \] are converted, and a line
 * that is bare LaTeX (a backslash command, no $) is treated as a display equation.
 */
export function toMathMarkdown(line: string): string {
  const text = normalizeMathDelimiters(line.trim());
  // A whole line wrapped in mismatched dollar signs, such as "$3x = 18$$", is a display equation with its
  // delimiters fixed: "$$3x = 18$$".
  const fixed = text.replace(/^\$+([^$]+?)\$+$/, (_match, inner: string) => "$$" + inner.trim() + "$$");
  return !fixed.includes("$") && LATEX_COMMAND.test(fixed) ? "$$" + fixed + "$$" : fixed;
}

/** Like toMathMarkdown but for text that sits inside a line (answer options): equations stay inline. */
export function toInlineMathMarkdown(line: string): string {
  return toMathMarkdown(line).replace(/\$\$([\s\S]+?)\$\$/g, (_match, inner: string) => "$" + inner.trim() + "$");
}

/** True when the line contains maths. */
export function hasMath(line: string): boolean {
  return toMathMarkdown(line).includes("$");
}

export type BulletKind = "formula" | "equation" | "why" | "note";

/** A bullet naming the rule used for a step: "Formula: ...", "Rule: ..." or "Identity: ...". */
const FORMULA_LABEL = /^(formula|rule|identity)\s*:\s*/i;
const WHY_LABEL = /^why\s*:\s*/i;

/**
 * The formula or rule used for a step ("Formula: $(a+b)^2 = a^2 + 2ab + b^2$", shown in a highlighted box), an
 * equation line (shown big), the reason for a move ("Why: ..."), or ordinary text. The labels are checked on
 * the raw line, so a label followed by bare LaTeX is not mistaken for a whole-line equation.
 */
export function bulletKind(line: string): BulletKind {
  const raw = line.trim();
  if (FORMULA_LABEL.test(raw)) return "formula";
  if (WHY_LABEL.test(raw)) return "why";
  return toMathMarkdown(raw).includes("$$") ? "equation" : "note";
}

/** The reason text without its "Why:" label. */
export function stripWhy(line: string): string {
  return line.trim().replace(WHY_LABEL, "");
}

/** The tip bullet split into its label (always "Tip" on the board) and the rule itself. */
export function splitFormula(line: string): { label: string; body: string } {
  const raw = line.trim();
  const match = FORMULA_LABEL.exec(raw);
  return { label: "Tip", body: match ? raw.slice(match[0].length) : raw };
}

/**
 * The rule inside a formula box as inline Markdown. A bare identity with no $ and no words, such as
 * "(a+b)^2 = a^2 + 2ab + b^2", is typeset as maths; a named rule ("Elimination: add the equations") stays text.
 */
export function formulaMarkdown(body: string): string {
  const md = toInlineMathMarkdown(body);
  if (md.includes("$")) return md;
  return /[=^]/.test(md) && !/[A-Za-z]{3,}/.test(md) ? "$" + md.trim() + "$" : md;
}

/** True when the line is the final, boxed answer. */
export function isBoxedAnswer(line: string): boolean {
  return /\\boxed\s*\{/.test(line);
}
