// The AI Teacher's blackboard is English only. The teacher speaks the student's language, but anything
// written on the board (titles, bullets, labels, captions) is passed through here first. Characters from
// non-Latin scripts (Devanagari, Kannada, Tamil, Telugu, Malayalam, Arabic...) are removed; Latin letters,
// digits, punctuation, math symbols and arrows are kept.

/** Allowed on the board, as code point ranges: basic Latin + Latin-1 + Latin Extended (U+0000-U+024F),
 *  general punctuation (U+2000-U+206F), super/subscripts (U+2070-U+209F), currency (U+20A0-U+20CF),
 *  letterlike symbols (U+2100-U+214F), number forms (U+2150-U+218F), arrows (U+2190-U+21FF),
 *  math operators (U+2200-U+22FF), and a few check marks (U+2713-U+2714). */
const ALLOWED_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0x0000, 0x024f],
  [0x2000, 0x206f],
  [0x2070, 0x209f],
  [0x20a0, 0x20cf],
  [0x2100, 0x214f],
  [0x2150, 0x218f],
  [0x2190, 0x21ff],
  [0x2200, 0x22ff],
  [0x0370, 0x03ff],
  [0x2713, 0x2714],
];

/** Zero-width characters that should become plain spaces rather than disappear. */
const SPACER_CODES = new Set([0x200b, 0x200c, 0x200d, 0xfeff]);

function isAllowed(code: number): boolean {
  return ALLOWED_RANGES.some(([from, to]) => code >= from && code <= to);
}

/** Common Hindi, Kannada and other Indian-language words written in English letters (Hinglish, Kanglish). */
const ROMANIZED_INDIC = new Set([
  "hai", "hain", "ki", "ke", "ka", "ko", "mein", "nahi", "nahin", "kya", "aur", "yeh", "ye", "woh", "wo", "bhi",
  "tha", "thi", "hum", "aap", "sabse", "pehle", "karta", "karte", "karti", "hota", "hoti", "se", "par", "liye",
  "kuch", "kare", "jab", "tak", "sab", "apna", "apni", "apne", "wale", "wali", "kisi", "kaise", "kyun", "kyu",
  "illa", "iddu", "idu", "ide", "mattu", "aagi", "alli", "nalli", "yenu", "adu", "beku", "illi", "hage", "tumba",
  "nanna", "ninna", "avaru", "naavu", "neenu", "ondu", "enu", "madu", "maadi", "helu", "hege", "yaava",
  "anta", "antha", "antu", "eeg", "eega", "namge", "namma", "madbeku", "madona", "madodu", "madidhre", "madu", "idakke", "idhralo", "adhrinda", "adhu", "adu", "agi", "agutte", "gotaguttte", "gotiddhevi", "gotaguttu", "iralakku", "bareyabahudu", "sikkuthe", "thappu", "navu", "illi", "alli", "edu", "ide", "madi", "modalu", "bekku", "beku", "agatte", "aagatte", "agutte", "maadona", "maadodu", "mado", "madido", "naanu", "nimma", "yake", "yaake", "nodu", "irutte", "irodu", "ittu", "idhu",
]);

/** True when the text is Hindi/Kannada written in English letters: two or more such words, and a fair share of
 *  the words. English sentences with a stray "ka" or "se" are not affected. */
export function isRomanizedIndic(text: string): boolean {
  const words = text.toLowerCase().match(/[a-z]+/g) ?? [];
  if (words.length === 0) return false;
  const hits = words.filter((w) => ROMANIZED_INDIC.has(w)).length;
  return hits >= 2 && hits / words.length >= 0.15;
}

/** Keeps only the English-compatible characters of `text`, with whitespace tidied. Romanized Indian-language
 *  text is dropped entirely (it is not English). */
export function boardEnglish(text: string): string {
  let out = "";
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (SPACER_CODES.has(code) || /\s/.test(ch)) out += " ";
    else if (isAllowed(code)) out += ch;
    // Other characters (non-Latin scripts, emoji) are dropped; the spoken explanation keeps them.
  }
  const clean = out.replace(/\s+/g, " ").replace(/\s+([.,;:!?)\]])/g, "$1").trim();
  return isRomanizedIndic(clean) ? "" : clean;
}

/** True when the text still has something readable in English after cleaning. */
export function hasBoardEnglish(text: string): boolean {
  return /[A-Za-z0-9]/.test(boardEnglish(text));
}

/** Cleans a list of bullets for the board and drops the ones that end up empty. */
export function boardBullets(bullets: readonly string[]): string[] {
  return bullets.map(boardEnglish).filter(hasBoardEnglish);
}
