import { describe, expect, it } from "vitest";
import { placeSpokenLines } from "./lessonSpoken";

const texts = (lines: { text: string }[] | undefined) => (lines ?? []).map((l) => l.text);

describe("placeSpokenLines: the teacher's explanation under each step", () => {
  it("writes each line under the step it was said after", () => {
    const placed = placeSpokenLines(
      [
        "Let us start by listing the atoms. On the left we have 2 hydrogen and 2 oxygen.",
        "Oxygen is not balanced, so put a 2 in front of water.",
        "Now hydrogen is 4 on the right.",
      ],
      [10, 11, 12],
      [10, 11, 12],
    );
    expect(placed.lead).toEqual([]);
    expect(texts(placed.byCard.get(10))).toEqual(["Let us start by listing the atoms.", "On the left we have 2 hydrogen and 2 oxygen."]);
    expect(texts(placed.byCard.get(11))).toEqual(["Oxygen is not balanced, so put a 2 in front of water."]);
    expect(texts(placed.byCard.get(12))).toEqual(["Now hydrogen is 4 on the right."]);
    expect(placed.all.map((l) => l.card)).toEqual([10, 10, 11, 12]);
  });

  it("keeps lines said before any step, or about a step no longer on the board, as the lead-in", () => {
    const placed = placeSpokenLines(["Let us balance this.", "Old board line.", "Step one line."], [null, 3, 7], [7]);
    expect(texts(placed.lead)).toEqual(["Let us balance this.", "Old board line."]);
    expect(texts(placed.byCard.get(7))).toEqual(["Step one line."]);
    expect(placed.all).toHaveLength(3);
  });

  it("puts everything in the lead-in when there are no cards (plain-text answer)", () => {
    const placed = placeSpokenLines(["A noun is a word. It names a thing."], [], []);
    expect(texts(placed.lead)).toEqual(["A noun is a word.", "It names a thing."]);
    expect(placed.byCard.size).toBe(0);
  });

  it("keeps keys stable from the position in the raw text and skips the greeting", () => {
    const placed = placeSpokenLines(["Namaste! What are you unsure about today?", "First line.\nSecond line."], [null, 5], [5]);
    expect(placed.all.map((l) => l.key)).toEqual(["1.0.0", "1.1.0"]);
    expect(texts(placed.byCard.get(5))).toEqual(["First line.", "Second line."]);
  });
});
