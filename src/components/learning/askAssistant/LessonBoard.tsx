// The lesson board, drawn as one continuous black chalkboard: what the student asked is written across the top
// as the heading, and the teacher's explanation is written below it, top to bottom, part after part (basics,
// build up, example, answer; a question to solve only if the student wants one). There are no boxes, step
// numbers, progress pills or fold/unfold controls: each part is a handwritten heading underlined in chalk and
// its lines, and parts are separated by a hand-drawn chalk rule (styles in lesson-board.css). A maths problem
// is written the same way, as a worked solution line by line.
// A part that has just arrived is "written" in like chalk: its heading first, then each line of the body in
// turn. Parts already on the board when it mounts, or once written, never replay. The board follows the
// writing: the newest part scrolls into view, and so does each new line while the student is following along.
// When the teacher answers in plain text with no cards (lesson.spoken), that answer is written on the board
// instead, one chalk line per sentence, so every answer appears on the board; with cards it is not repeated.
// Everything written on the board is English only (boardEnglish); the card bodies are cleaned in LessonCards.
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type AnimationEvent, type CSSProperties } from "react";
import { Sparkles } from "lucide-react";
import { isGreetingLine, type Lesson, type LessonCard } from "@/lib/aiTeacherLecture";
import { boardEnglish } from "@/lib/boardText";
import { CardBody, type CardActions } from "./LessonCards";

/** Chalk timing, kept in step with the lb-chalk-* rules in lesson-board.css. */
const CHALK_BODY_START_MS = 700;
const CHALK_STAGGER_MS = 420;
const CHALK_LINE_MS = 650;

/** Breathing room kept above a part's heading / below a line when the board scrolls to it. */
const SCROLL_MARGIN_PX = 16;
/** A line being written this far below the visible board still counts as "the student is following along". */
const FOLLOW_SLACK_PX = 220;

/** The pieces of a card body that are written in one after another, in document order. */
const CHALK_UNITS = [
  ".lb-bullets > li",
  ".lb-work > *",
  ".lb-scene > *",
  ".lb-timeline > li",
  ".lb-flow > li",
  ".lb-col > *",
  ".lb-grid > *",
  ".lb-caption",
  ".lb-question",
  ".lb-hint",
  ".lb-options > *",
  ".lb-feel > *",
  ".lb-textarea",
  ".lb-send",
  ".lb-sent",
  ".lb-doc",
].join(", ");

/** The heading the teacher writes for a part. Generic step names ("Step 2") are not written: no step chrome. */
function heading(item: LessonCard): string {
  if (item.role === "notes") return "Study notes";
  if (item.role === "turn" && item.card.kind === "quiz") return "Quick question";
  return item.label.replace(/^\s*step\s*\d+\s*[:.\-–—)]?\s*/i, "");
}

/** The English-only version of `text` for the board, or "" when nothing readable is left. */
function onBoard(text: string): string {
  const clean = boardEnglish(text);
  return /[A-Za-z0-9]/.test(clean) ? clean : "";
}

interface ChalkLine {
  key: string;
  text: string;
}

/**
 * The teacher's plain-text answer (no step cards) as chalk lines: one line per sentence, English only, lines
 * with nothing English left skipped. Keys come from the position in the raw text, so they stay the same while
 * the answer streams in and only genuinely new sentences are written in.
 */
function spokenLines(spoken: readonly string[]): ChalkLine[] {
  const lines: ChalkLine[] = [];
  spoken.forEach((entry, e) => {
    entry.split(/\n+/).forEach((paragraph, p) => {
      paragraph.split(/(?<=[.!?])\s+/).forEach((sentence, s) => {
        // The greeting ("Namaste! What are you unsure about today?") is not part of the explanation.
        if (isGreetingLine(sentence)) return;
        const text = onBoard(sentence);
        if (text) lines.push({ key: `${e}.${p}.${s}`, text });
      });
    });
  });
  return lines;
}

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** The board's own scroll container (the .aa-board panel around it), never the page or an outer panel. */
function scrollerOf(el: HTMLElement | null): HTMLElement | null {
  let node = el?.parentElement ?? null;
  while (node && node !== document.body) {
    const { overflowY } = window.getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll") return node.scrollHeight > node.clientHeight ? node : null;
    node = node.parentElement;
  }
  return null;
}

export function LessonBoard({ lesson, actions }: { lesson: Lesson; actions: CardActions }) {
  const { cards, question } = lesson;
  const latest = cards.length ? cards[cards.length - 1].id : null;
  const boardRef = useRef<HTMLDivElement>(null);

  // The teacher's full explanation (spoken text) is written on the board line by line: as the whole answer when
  // there are no cards, and under the cards otherwise, so a short card never hides what the teacher said.
  const lines = spokenLines(lesson.spoken);
  const lastLine = lines.length ? lines[lines.length - 1].key : null;
  const spokenList = () => (
    <ul className="lb-bullets lb-spoken">
      {lines.map((line) => {
        const delay = lineDelay.get(line.key) ?? -1;
        return (
          <li
            key={line.key}
            data-line={line.key}
            className={delay >= 0 ? "lb-chalk-line" : undefined}
            style={delay >= 0 ? ({ "--chalk-delay": `${delay}ms` } as CSSProperties) : undefined}
          >
            {line.text}
          </li>
        );
      })}
    </ul>
  );
  // Lines already there when the board mounts are shown at once; each later line is written in once, with
  // lines that arrive together written one after another. The delay is fixed per line, so it never replays.
  const lineDelayRef = useRef<Map<string, number> | null>(null);
  if (lineDelayRef.current === null) lineDelayRef.current = new Map(lines.map((l) => [l.key, -1]));
  const lineDelay = lineDelayRef.current;
  let arrivingNow = 0;
  lines.forEach((l) => {
    if (!lineDelay.has(l.key)) lineDelay.set(l.key, arrivingNow++ * CHALK_STAGGER_MS);
  });

  // Parts on the board when it first mounts are already written; only later arrivals are chalked in.
  const seenRef = useRef<Set<number> | null>(null);
  if (seenRef.current === null) seenRef.current = new Set(cards.map((c) => c.id));
  const seen = seenRef.current;
  const [writing, setWriting] = useState<ReadonlySet<number>>(() => new Set());
  const timersRef = useRef(new Map<number, number>());

  /** Scrolls only the board panel (never the page) so that `el` is in view. */
  const reveal = useCallback((el: Element, align: "top" | "bottom") => {
    const scroller = scrollerOf(boardRef.current);
    if (!scroller) return;
    const box = scroller.getBoundingClientRect();
    const rect = el.getBoundingClientRect();
    const behavior: ScrollBehavior = prefersReducedMotion() ? "auto" : "smooth";
    if (align === "top") {
      // Bring a new part's heading near the top, unless it already sits comfortably in view.
      const fits = rect.top >= box.top && rect.bottom <= box.bottom;
      if (fits) return;
      scroller.scrollTo({ top: scroller.scrollTop + rect.top - box.top - SCROLL_MARGIN_PX, behavior });
    } else {
      const below = rect.bottom + SCROLL_MARGIN_PX - box.bottom;
      // Follow a new line only while the student is reading near the writing, not after they scrolled back up.
      if (below > 0 && rect.top < box.bottom + FOLLOW_SLACK_PX) scroller.scrollTo({ top: scroller.scrollTop + below, behavior });
    }
  }, []);

  // Follow the teacher: the newest part scrolls into view as it starts being written.
  useLayoutEffect(() => {
    if (latest === null) return;
    const el = boardRef.current?.querySelector(`[data-card="${latest}"]`);
    if (el) reveal(el, "top");
  }, [latest, reveal]);

  // The same for a plain-text answer: its newest line comes into view (at once when motion is reduced; with
  // motion, each line is also followed as its chalk animation starts, below).
  useLayoutEffect(() => {
    if (lastLine === null) return;
    const el = boardRef.current?.querySelector(`[data-line="${lastLine}"]`);
    if (el) reveal(el, "bottom");
  }, [lastLine, reveal]);

  // A new part starts being written.
  useLayoutEffect(() => {
    const arrived = cards.filter((c) => !seen.has(c.id)).map((c) => c.id);
    if (arrived.length === 0) return;
    arrived.forEach((id) => seen.add(id));
    setWriting((prev) => new Set([...prev, ...arrived]));
  }, [cards, seen]);

  // Number the lines of each part being written so they appear in order, and stop "writing" once the last
  // line is down: from then on the part is plain chalk, so a re-render never replays it.
  useLayoutEffect(() => {
    const timers = timersRef.current;
    writing.forEach((id) => {
      if (timers.has(id)) return;
      const body = boardRef.current?.querySelector(`[data-card="${id}"] .lb-part__body`);
      const units = body ? Array.from(body.querySelectorAll<HTMLElement>(CHALK_UNITS)) : [];
      units.forEach((el, i) => {
        el.classList.add("lb-chalk-unit");
        el.style.setProperty("--chalk-i", String(i));
      });
      const ms = CHALK_BODY_START_MS + units.length * CHALK_STAGGER_MS + CHALK_LINE_MS + 250;
      const timer = window.setTimeout(() => {
        timers.delete(id);
        setWriting((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }, ms);
      timers.set(id, timer);
    });
  }, [writing]);

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timer) => window.clearTimeout(timer));
      timers.clear();
    };
  }, []);

  // Each line starts its chalk animation in turn; keep the line being written in view.
  const onAnimationStart = (event: AnimationEvent<HTMLDivElement>) => {
    const target = event.target;
    if (target instanceof HTMLElement && (target.classList.contains("lb-chalk-unit") || target.classList.contains("lb-chalk-line"))) {
      reveal(target, "bottom");
    }
  };

  const askedText = question ? onBoard(question) : "";
  const asked = askedText ? (
    <header className="lb-ask">
      <span className="lb-ask__label">You asked</span>
      <h2 className="lb-ask__q">{askedText}</h2>
    </header>
  ) : null;

  // The teacher answered in plain text: that answer is written on the board as chalk lines.
  if (cards.length === 0 && lines.length > 0) {
    return (
      <div ref={boardRef} className="lb-chalkboard lb-slate lb-slate--spoken" onAnimationStart={onAnimationStart}>
        {asked}
        <section className="lb-part lb-part--spoken" aria-label="The teacher's answer">
          {spokenList()}
        </section>
      </div>
    );
  }

  if (cards.length === 0) {
    return (
      <div className="lb-empty lb-chalkboard">
        <span className="aa-mic-chip" aria-hidden="true"><Sparkles size={16} /></span>
        <h2>Ask me anything</h2>
        <p>I'll explain it from the very basics, one step at a time, so you really understand it.</p>
        <div className="lb-empty__path" aria-hidden="true">
          <span>The basics</span>
          <span>Build up</span>
          <span>Example</span>
          <span>Answer</span>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={boardRef}
      className={`lb-chalkboard lb-slate${lesson.math ? " lb-board--math" : ""}`}
      onAnimationStart={onAnimationStart}
    >
      {asked}

      {cards.map((item) => {
        const isLatest = item.id === latest;
        const isWriting = writing.has(item.id) || !seen.has(item.id);
        const headingText = onBoard(heading(item));
        return (
          <section
            key={item.id}
            data-card={item.id}
            aria-label={headingText || undefined}
            className={`lb-part lb-part--${item.role}${isLatest ? " is-latest" : ""}${isWriting ? " lb-part--writing" : ""}`}
          >
            {headingText && (
              <h3 className="lb-part__title">
                <span>{headingText}</span>
              </h3>
            )}
            <div className="lb-part__body">
              <CardBody item={item} actions={actions} math={lesson.math} />
            </div>
          </section>
        );
      })}

      {lines.length > 0 && (
        <section className="lb-part lb-part--spoken lb-part--full" aria-label="The full explanation">
          <h3 className="lb-part__title">
            <span>Full explanation</span>
          </h3>
          {spokenList()}
        </section>
      )}
    </div>
  );
}
