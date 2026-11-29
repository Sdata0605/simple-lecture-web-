import { describe, expect, it } from "vitest";
import { boardBullets, boardEnglish, hasBoardEnglish } from "./boardText";

describe("boardEnglish", () => {
  it("leaves pure English text unchanged", () => {
    const text = "Photosynthesis converts light, water & CO2 into glucose.";
    expect(boardEnglish(text)).toBe(text);
  });

  it("removes Devanagari text", () => {
    expect(boardEnglish("प्रकाश संश्लेषण Photosynthesis")).toBe("Photosynthesis");
  });

  it("removes Kannada text", () => {
    expect(boardEnglish("ಬೆಳಕು Light")).toBe("Light");
  });

  it("removes Tamil text", () => {
    expect(boardEnglish("ஒளி Light")).toBe("Light");
  });

  it("removes Telugu text", () => {
    expect(boardEnglish("కాంతి Light")).toBe("Light");
  });

  it("removes Malayalam text", () => {
    expect(boardEnglish("പ്രകാശം Light")).toBe("Light");
  });

  it("keeps the English part of mixed text", () => {
    expect(boardEnglish("Light means प्रकाश energy")).toBe("Light means energy");
  });

  it("keeps maths expressions and arrows", () => {
    expect(boardEnglish("(a+b)² = a² + 2ab + b²")).toBe("(a+b)² = a² + 2ab + b²");
    expect(boardEnglish("x → y")).toBe("x → y");
  });

  it("collapses whitespace and tidies spaces before punctuation", () => {
    expect(boardEnglish("  Hello \t\n   world  ")).toBe("Hello world");
    expect(boardEnglish("Hello , world !")).toBe("Hello, world!");
  });
});

describe("hasBoardEnglish", () => {
  it("is false for empty text, whitespace and symbols only", () => {
    expect(hasBoardEnglish("")).toBe(false);
    expect(hasBoardEnglish("   ")).toBe(false);
    expect(hasBoardEnglish("→ = + ∑")).toBe(false);
  });

  it("is false for text with only non-Latin script", () => {
    expect(hasBoardEnglish("नमस्ते")).toBe(false);
  });

  it("is true when letters or digits remain", () => {
    expect(hasBoardEnglish("x = 2")).toBe(true);
    expect(hasBoardEnglish("42")).toBe(true);
  });
});

describe("boardBullets", () => {
  it("cleans each bullet and drops the ones that end up empty", () => {
    expect(boardBullets(["Energy", "  ", "ऊर्जा", "Mass → energy", ""])).toEqual(["Energy", "Mass → energy"]);
  });

  it("returns an empty list for an empty list", () => {
    expect(boardBullets([])).toEqual([]);
  });
});

describe("boardEnglish: romanized Indian-language text is not English", () => {
  it("drops Hinglish sentences", () => {
    expect(boardEnglish("Leaves mein chlorophyll sunlight ko trap karta hai.")).toBe("");
    expect(boardEnglish("Sabse pehle, plants ke andar jo green pigment hota hai.")).toBe("");
  });
  it("drops Kanglish sentences", () => {
    expect(boardEnglish("Idu nanna mattu ninna illa.")).toBe("");
  });
  it("keeps real English that happens to contain a short word like 'ka' or 'se'", () => {
    expect(boardEnglish("Photosynthesis takes place in the leaves.")).toBe("Photosynthesis takes place in the leaves.");
    expect(boardEnglish("Kakashi is a character.")).toBe("Kakashi is a character.");
  });
});
