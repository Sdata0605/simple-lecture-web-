// What the teacher writes on the lesson blackboard for each part: chalk lines with a dash, emoji sketches
// joined by drawn arrows, the question to solve, the understanding check, written answers and study notes.
// Nothing here is drawn as a boxed card: outlines are dashed chalk and arrows are hand-drawn (lesson-board.css).
// Same behaviour as the AI Teacher page's cards (aiteacher/Cards.tsx, QuizCard.tsx), which are styled for a
// light page and so are not reused here.
import { Fragment, useState, type CSSProperties } from "react";
import { CheckCircle2, Download, FileText, Send, XCircle } from "lucide-react";
import type { LessonCard } from "@/lib/aiTeacherLecture";
import {
  bulletKind,
  formulaMarkdown,
  hasMath,
  isBoxedAnswer,
  normalizeMathDelimiters,
  splitFormula,
  stripWhy,
  toInlineMathMarkdown,
  toMathMarkdown,
} from "@/lib/aiTeacherMath";
import type { VisualData } from "@/components/aiteacher/Cards";
import type { QuizItem } from "@/components/aiteacher/QuizCard";
import { Markdown } from "@/components/aiteacher/Markdown";
import { docToHtml, downloadWord, printPdf, type DocData } from "@/lib/aiTeacherExport";
import { boardBullets, boardEnglish, hasBoardEnglish } from "@/lib/boardText";

/** The English-only version of a board string, or "" when nothing English is left (so nothing is drawn). */
function englishOrEmpty(text?: string): string {
  const cleaned = boardEnglish(text ?? "");
  return hasBoardEnglish(cleaned) ? cleaned : "";
}

/** A hand-drawn chalk arrow between two ideas on the board. */
function ChalkArrow({ dir = "right", className = "" }: { dir?: "right" | "down"; className?: string }) {
  return (
    <svg
      className={`lb-chalk-arrow lb-chalk-arrow--${dir}${className ? ` ${className}` : ""}`}
      viewBox="0 0 48 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M3 13 C 14 10, 26 15, 41 11.5" />
      <path d="M33 5.5 L 42 11.5 L 33.5 18" />
    </svg>
  );
}

/**
 * One line of chalk. A short lead term before a colon ("Photosynthesis: plants make food") is underlined as
 * the key word, the way a teacher marks it; anything else is written as it is.
 */
function ChalkLine({ text }: { text: string }) {
  const match = /^([^:]{2,40}?):\s+(\S.*)$/.exec(text);
  if (!match || /^\d+$/.test(match[1].trim())) return <>{text}</>;
  return (
    <>
      <span className="lb-key">{match[1]}</span>: {match[2]}
    </>
  );
}

/** What a card can tell the teacher. */
export interface CardActions {
  reportQuizAnswer: (quiz: QuizItem, optionIndex: number) => void;
  reportUnderstanding: (choice: "got_it" | "somewhat" | "confused") => void;
  answerBigQuestion: (answer: string) => void;
}

export function CardBody({ item, actions, math = false }: { item: LessonCard; actions: CardActions; math?: boolean }) {
  const card = item.card;
  switch (card.kind) {
    case "visual":
      return <Visual visual={card.visual} />;
    case "slide": {
      const bullets = boardBullets(card.bullets);
      return math ? (
        <Working bullets={bullets} />
      ) : (
        <ul className="lb-bullets">
          {bullets.map((bullet, i) => (
            <li key={i}>
              {hasMath(bullet) ? <Markdown>{toInlineMathMarkdown(bullet)}</Markdown> : <ChalkLine text={bullet} />}
            </li>
          ))}
        </ul>
      );
    }
    case "quiz":
      return <Quiz quiz={card.quiz} onAnswer={(i) => actions.reportQuizAnswer(card.quiz, i)} />;
    case "understand":
      return <Understand topic={card.topic} onChoose={actions.reportUnderstanding} />;
    case "bigq":
      return <BigQuestion question={card.question} hint={card.hint} onSubmit={actions.answerBigQuestion} />;
    case "document":
      return <Notes format={card.format} doc={card.doc} />;
  }
}

// ---------------------------------------------------------------- maths working

/**
 * One step of a worked solution, the way a teacher writes it: the formula or rule used in a highlighted box
 * ("Formula: ..."), then each line of working typeset and written in one after another, then the reason for the
 * move ("Why: ...") as a short note; any other line is plain text. `--i` staggers the writing-in.
 * Cancelling is drawn by KaTeX's built-in \cancel{...} inside an equation (a red stroke that is animated across
 * the term in lesson-board.css); ~~text~~ in a plain line is struck through the same way. A line with
 * \boxed{...} is the final answer and is highlighted.
 */
function Working({ bullets }: { bullets: string[] }) {
  return (
    <div className="lb-work">
      {bullets.map((bullet, i) => {
        const style = { "--i": i } as CSSProperties;
        const kind = bulletKind(bullet);
        if (kind === "formula") {
          const { label, body } = splitFormula(bullet);
          return (
            <div key={i} className="lb-formula" style={style}>
              <span>{label}</span>
              <Markdown>{formulaMarkdown(body)}</Markdown>
            </div>
          );
        }
        if (kind === "equation") {
          return (
            <div key={i} className={`lb-eq${isBoxedAnswer(bullet) ? " lb-eq--answer" : ""}`} style={style}>
              <Markdown>{toMathMarkdown(bullet)}</Markdown>
            </div>
          );
        }
        if (kind === "why") {
          return (
            <div key={i} className="lb-why" style={style}>
              <span>Why</span>
              <Markdown>{toInlineMathMarkdown(stripWhy(bullet))}</Markdown>
            </div>
          );
        }
        return (
          <div key={i} className="lb-line" style={style}>
            <Markdown>{toMathMarkdown(bullet)}</Markdown>
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------- visuals

function Visual({ visual }: { visual: VisualData }) {
  const { kind, caption } = visual;
  // English-only tiles; a tile with nothing English left is not drawn.
  const items = visual.items
    .map((it) => ({
      ...it,
      title: englishOrEmpty(it.title),
      text: englishOrEmpty(it.text),
      group: it.group ? englishOrEmpty(it.group) : it.group,
    }))
    .filter((it) => it.title || it.text);
  const captionText = englishOrEmpty(caption);
  let body: JSX.Element;

  if (kind === "scene") {
    body = (
      <div className="lb-scene">
        {items.map((it, i) => (
          <Fragment key={i}>
            <div className="lb-sketch lb-sketch--col">
              <span className="lb-emoji" role="img" aria-label={it.title}>{it.emoji}</span>
              <b>{it.title}</b>
              {it.text && <small>{it.text}</small>}
            </div>
            {i < items.length - 1 && (
              <span className="lb-arrow" aria-hidden="true">
                <ChalkArrow />
              </span>
            )}
          </Fragment>
        ))}
      </div>
    );
  } else if (kind === "timeline") {
    body = (
      <ol className="lb-timeline">
        {items.map((it, i) => (
          <li key={i}>
            <span className="lb-node" aria-hidden="true">{it.emoji}</span>
            <b>{it.title}</b>
            {it.text && <small>{it.text}</small>}
          </li>
        ))}
      </ol>
    );
  } else if (kind === "steps") {
    body = (
      <ol className="lb-flow">
        {items.map((it, i) => (
          <li key={i}>
            <div className="lb-sketch">
              <span className="lb-emoji lb-emoji--sm" aria-hidden="true">{it.emoji}</span>
              <span className="lb-sketch__text">
                <b>{it.title}</b>
                {it.text && <small>{it.text}</small>}
              </span>
            </div>
            {i < items.length - 1 && (
              <span className="lb-down" aria-hidden="true">
                <ChalkArrow dir="down" />
              </span>
            )}
          </li>
        ))}
      </ol>
    );
  } else if (kind === "compare") {
    const groups: string[] = [];
    items.forEach((it) => {
      const g = it.group || "";
      if (!groups.includes(g)) groups.push(g);
    });
    body = (
      <div className="lb-compare">
        {groups.slice(0, 2).map((g) => (
          <div key={g} className="lb-col">
            {g && <p className="lb-col__title">{g}</p>}
            {items
              .filter((it) => (it.group || "") === g)
              .map((it, i) => (
                <div key={i} className="lb-sketch lb-sketch--plain">
                  <span className="lb-emoji lb-emoji--sm" aria-hidden="true">{it.emoji}</span>
                  <span className="lb-sketch__text">
                    <b>{it.title}</b>
                    {it.text && <small>{it.text}</small>}
                  </span>
                </div>
              ))}
          </div>
        ))}
      </div>
    );
  } else {
    body = (
      <div className="lb-grid">
        {items.map((it, i) => (
          <div key={i} className="lb-sketch">
            <span className="lb-emoji lb-emoji--sm" aria-hidden="true">{it.emoji}</span>
            <span className="lb-sketch__text">
              <b>{it.title}</b>
              {it.text && <small>{it.text}</small>}
            </span>
          </div>
        ))}
      </div>
    );
  }

  return (
    <>
      {body}
      {captionText && (
        <p className="lb-caption">
          <ChalkArrow className="lb-caption__mark" />
          <span>{captionText}</span>
        </p>
      )}
    </>
  );
}

// ---------------------------------------------------------------- questions

const LETTERS = "ABCDEFGH";

function Quiz({ quiz, onAnswer }: { quiz: QuizItem; onAnswer: (optionIndex: number) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  const answered = picked !== null;
  const right = picked === quiz.correctIndex;
  const question = englishOrEmpty(quiz.question);
  const explanation = englishOrEmpty(quiz.explanation);

  return (
    <div>
      {question && <Markdown className="lb-question">{normalizeMathDelimiters(question)}</Markdown>}
      <div className="lb-options" role="radiogroup" aria-label="Answer options">
        {quiz.options.map((rawOption, i) => {
          // Matching uses the original index; only the displayed text is cleaned.
          const option = englishOrEmpty(rawOption);
          if (!option) return null;
          const isCorrect = i === quiz.correctIndex;
          const state = answered ? (isCorrect ? " is-right" : picked === i ? " is-wrong" : " is-dim") : "";
          return (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={picked === i}
              disabled={answered}
              className={`lb-opt${state}`}
              onClick={() => {
                setPicked(i);
                onAnswer(i);
              }}
            >
              <span className="lb-letter">{LETTERS[i]}</span>
              <span className="lb-opt__text">
                <Markdown>{toInlineMathMarkdown(option)}</Markdown>
              </span>
              {answered && isCorrect && <CheckCircle2 size={16} aria-hidden="true" />}
              {answered && picked === i && !isCorrect && <XCircle size={16} aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      {answered && (
        <div className={`lb-feedback${right ? " is-right" : " is-wrong"}`}>
          <p>{right ? "Correct!" : `Not quite. The correct answer is ${LETTERS[quiz.correctIndex]}.`}</p>
          {explanation ? (
            <div className="lb-feedback__why">
              <Markdown>{toInlineMathMarkdown(explanation)}</Markdown>
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
}

function Understand({ topic, onChoose }: { topic?: string; onChoose: (choice: "got_it" | "somewhat" | "confused") => void }) {
  const [picked, setPicked] = useState<string | null>(null);
  const options = [
    { id: "got_it" as const, emoji: "👍", label: "Got it!" },
    { id: "somewhat" as const, emoji: "🤔", label: "Somewhat" },
    { id: "confused" as const, emoji: "😕", label: "Confused" },
  ];
  const topicText = englishOrEmpty(topic);
  return (
    <div>
      <p className="lb-question">Are you understanding{topicText ? ` “${topicText}”` : ""}?</p>
      <div className="lb-feel">
        {options.map((o) => (
          <button
            key={o.id}
            type="button"
            disabled={!!picked}
            className={`lb-feel__btn${picked === o.id ? " is-picked" : picked ? " is-dim" : ""}`}
            onClick={() => {
              setPicked(o.id);
              onChoose(o.id);
            }}
          >
            <span aria-hidden="true">{o.emoji}</span>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function BigQuestion({ question, hint, onSubmit }: { question: string; hint?: string; onSubmit: (answer: string) => void }) {
  const [text, setText] = useState("");
  const [sent, setSent] = useState<string | null>(null);
  const questionText = englishOrEmpty(question);
  const hintText = englishOrEmpty(hint);
  return (
    <div>
      {questionText && <Markdown className="lb-question">{normalizeMathDelimiters(questionText)}</Markdown>}
      {hintText && <p className="lb-hint">Hint: {hintText}</p>}
      {sent ? (
        <p className="lb-sent">
          <span>Your answer</span>
          {sent}
        </p>
      ) : (
        <>
          <textarea
            className="lb-textarea"
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={3}
            maxLength={1200}
            placeholder="Say your answer out loud, or type it here…"
            aria-label="Your answer"
          />
          <button
            type="button"
            className="lb-send"
            disabled={text.trim().length < 3}
            onClick={() => {
              const answer = text.trim();
              setSent(answer);
              onSubmit(answer);
            }}
          >
            <Send size={14} aria-hidden="true" /> Send my answer
          </button>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- notes

function Notes({ format, doc }: { format: "pdf" | "word" | "both"; doc: DocData }) {
  const html = docToHtml(doc);
  const title = englishOrEmpty(doc.title);
  return (
    <div className="lb-doc">
      <span className="lb-doc__icon" aria-hidden="true"><FileText size={20} /></span>
      <div className="lb-doc__text">
        {title && <b>{title}</b>}
        <small>
          {doc.sections.length} sections · {doc.mcqs.length} MCQs · {doc.big_questions.length} big questions
        </small>
        <div className="lb-doc__buttons">
          {(format === "pdf" || format === "both") && (
            <button type="button" className="lb-ghost" onClick={() => printPdf(html)}>
              <Download size={14} aria-hidden="true" /> PDF
            </button>
          )}
          {(format === "word" || format === "both") && (
            <button type="button" className="lb-ghost" onClick={() => downloadWord(html, doc.title)}>
              <Download size={14} aria-hidden="true" /> Word
            </button>
          )}
        </div>
        {(format === "pdf" || format === "both") && <small>PDF opens your browser's print window: choose “Save as PDF”.</small>}
      </div>
    </div>
  );
}
