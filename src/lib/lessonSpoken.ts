// What the teacher says aloud, turned into chalk lines for the lesson board and placed under the step it
// explains. The live transcript keeps cards and the teacher's speech in the order they happened, and the teacher
// puts a step on the board first and then explains it, so a line belongs to the newest card that was on the
// board when it was said (Lesson.spokenAfter). Lines said before any card (the lead-in), or about a card that is
// no longer on the board, are kept in `lead` and shown above the first step, so nothing said is lost.
import { isGreetingLine } from "./aiTeacherLecture";
import { boardEnglish } from "./boardText";

export interface ChalkLine {
  /** Stable while the answer streams in: built from the position in the raw spoken text. */
  key: string;
  /** English-only text, ready for toInlineMathMarkdown. */
  text: string;
  /** The card this line is written under, or null for the lead-in. */
  card: number | null;
}

export interface PlacedSpoken {
  /** Every line, in the order it was said. */
  all: ChalkLine[];
  /** Lines with no card on the board to sit under, in order. */
  lead: ChalkLine[];
  /** Lines under each card, by card id, in order. */
  byCard: Map<number, ChalkLine[]>;
}

/** The English-only version of `text` for the board, or "" when nothing readable is left. */
export function onBoard(text: string): string {
  const clean = boardEnglish(text);
  return /[A-Za-z0-9]/.test(clean) ? clean : "";
}

/** Longest spoken line kept under a maths step; the working on the board carries the rest. */
const MATHS_SPOKEN_MAX = 110;

/**
 * For a maths solution the board shows the working, so only one short spoken line is written under a step:
 * the first sentence, cut at a word boundary. Other subjects keep every line (this is only used when
 * lesson.math is true).
 */
export function briefForMaths(list: readonly ChalkLine[]): ChalkLine[] {
  const first = list[0];
  if (!first) return [];
  if (first.text.length <= MATHS_SPOKEN_MAX) return [first];
  // Do not cut inside inline maths: an odd number of $ before the cut means we are inside one.
  let cut = first.text.lastIndexOf(" ", MATHS_SPOKEN_MAX);
  if (cut < 40) cut = MATHS_SPOKEN_MAX;
  const head = first.text.slice(0, cut);
  if ((head.match(/\$/g) ?? []).length % 2 === 1) return [first];
  return [{ ...first, text: head.replace(/[\s,;:]+$/, "") + "…" }];
}

/**
 * The teacher's spoken text as chalk lines (one per sentence, English only, greeting and empty lines skipped),
 * each placed under the card it was said after. `spokenAfter[i]` is the newest card id when `spoken[i]` was said;
 * `cardIds` are the cards on the board now.
 */
export function placeSpokenLines(
  spoken: readonly string[],
  spokenAfter: readonly (number | null | undefined)[],
  cardIds: readonly number[],
): PlacedSpoken {
  const onBoardNow = new Set(cardIds);
  const all: ChalkLine[] = [];
  const lead: ChalkLine[] = [];
  const byCard = new Map<number, ChalkLine[]>();
  spoken.forEach((entry, e) => {
    const after = spokenAfter[e];
    const card = after != null && onBoardNow.has(after) ? after : null;
    entry.split(/\n+/).forEach((paragraph, p) => {
      paragraph.split(/(?<=[.!?])\s+/).forEach((sentence, s) => {
        // The greeting ("Namaste! What are you unsure about today?") is not part of the explanation.
        if (isGreetingLine(sentence)) return;
        const text = onBoard(sentence);
        if (!text) return;
        const line: ChalkLine = { key: `${e}.${p}.${s}`, text, card };
        all.push(line);
        if (card === null) lead.push(line);
        else {
          const list = byCard.get(card);
          if (list) list.push(line);
          else byCard.set(card, [line]);
        }
      });
    });
  });
  return { all, lead, byCard };
}
