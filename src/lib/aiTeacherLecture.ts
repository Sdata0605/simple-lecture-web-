// "Ask AI" inside a lecture player: the student talks to the same live AI Teacher as /aiteacher, but the
// teacher is told which lecture is paused and where, so it can answer in context without asking which
// subject the student wants.
import type { TranscriptItem } from "@/components/aiteacher/useLiveTeacher";
import { hasMath } from "./aiTeacherMath";
import { KEEP_LANGUAGE, TEACHER_LANGUAGE_RULE, TEACHER_SPEAK_RULE, TEACHER_VOICE_STYLE } from "./aiTeacherVoice";

/** Where the student was in the lecture when they tapped Ask AI. */
export interface LectureAskContext {
  currentTime: number;
  duration: number;
  /** 1-based position of the section being played. */
  sectionIndex: number;
  sectionCount: number;
  sectionTitle?: string;
  keyPoints: string[];
  /** What the lecture was saying in this section. */
  narration: string;
}

export interface LectureOpeningInput {
  /** "mid" = paused a lecture, "end" = finished one, "ask" = opened Ask AI on its own, with no lecture. */
  trigger: "mid" | "end" | "ask";
  subjectName: string;
  topicTitle?: string | null;
  /** Language the lecture is playing in, e.g. "kannada". */
  lectureLanguage?: string | null;
  /** True when the student's AI Teacher language setting is "auto" (so the lecture language is a fair default). */
  replyInLectureLanguage?: boolean;
  context?: LectureAskContext | null;
}

/** Every opening message starts with this tag; the conversation view hides it from the student. */
export const LECTURE_CONTEXT_TAG = "[Lecture context]";
const QUESTION_MARKER = "My first question:";

/** What the teacher says once the Answer step is explained: it offers practice and waits, it never just asks. */
export const PRACTICE_OFFER = "Would you like to solve a practice question on this?";

const PRACTICE_RULE = `PRACTICE QUESTIONS: never show or ask a question, quiz or check-in on your own. When you have explained the Answer step, stop there and ask me aloud, in one short sentence: "${PRACTICE_OFFER}" Then wait. If I say yes, give me one question to solve (show_quiz or ask_big_question). If I say no, say one short closing sentence and then stay quiet: do not ask me anything else and do not offer anything more until I ask you something.`;

const NARRATION_MAX = 1200;
const KEY_POINT_MAX = 160;
const KEY_POINTS_MAX = 8;

export function formatClock(seconds: number): string {
  const s = Math.max(0, Math.floor(Number.isFinite(seconds) ? seconds : 0));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

const clip = (text: string, max: number) => {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
};

const capitalise = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** How a regional language is spoken in class: the language with the subject words in English. */
const MIXED_STYLE: Record<string, string> = { kannada: "Kanglish", hindi: "Hinglish", marathi: "Menglish" };

/** The first message the live teacher receives: lecture context plus how to run this short session. */
export function buildLectureOpening(input: LectureOpeningInput): string {
  const { trigger, subjectName, topicTitle, lectureLanguage, replyInLectureLanguage, context } = input;
  const lecture = topicTitle ? `"${topicTitle}" (${subjectName})` : `a ${subjectName} lecture`;
  const lang = lectureLanguage && lectureLanguage.toLowerCase() !== "english" ? capitalise(lectureLanguage) : null;

  const lines: string[] = [];
  if (trigger === "ask") {
    const about = topicTitle ? `${subjectName}, on the topic "${topicTitle}"` : subjectName;
    lines.push(`${LECTURE_CONTEXT_TAG} I opened Ask AI to ask you a doubt in ${about}. I am not watching a lecture right now.`);
  } else if (trigger === "end") {
    lines.push(`${LECTURE_CONTEXT_TAG} I just finished watching the video lecture ${lecture}.`);
  } else {
    const where = context
      ? ` It is paused at ${formatClock(context.currentTime)}${context.sectionTitle ? `, in section ${context.sectionIndex} of ${context.sectionCount}: "${clip(context.sectionTitle, 120)}"` : ""}.`
      : "";
    lines.push(`${LECTURE_CONTEXT_TAG} I am watching the video lecture ${lecture} and I paused it to ask you a doubt.${where}`);
  }
  if (lang) lines.push(`The lecture is in ${lang}.`);

  if (context && trigger === "mid") {
    const points = context.keyPoints.slice(0, KEY_POINTS_MAX).map((p) => clip(p, KEY_POINT_MAX)).filter(Boolean);
    if (points.length) lines.push(`Key points on my screen: ${points.join("; ")}.`);
    const narration = clip(context.narration, NARRATION_MAX);
    if (narration) lines.push(`What the lecture was saying: "${narration}"`);
  }

  const rules: string[] = [`My subject is already chosen (${subjectName}), so never ask which subject I want.`];
  if (trigger === "end") {
    rules.push(
      "Say in one short sentence that the lecture is over and ask if I have any doubts. Offer a quick 3-question quiz on this lecture, but start it only if I say yes (then one show_quiz question at a time).",
    );
  } else {
    rules.push("Greet me in one short sentence and ask what I am unsure about.");
  }
  rules.push(
    "When I ask a question, call search_notes first, then explain it from the very basics up to the answer, linking it to what the lecture was saying when that helps.",
  );
  rules.push(
    "Explain it in depth, the way a good teacher explains a topic in class: a full, clear explanation of the whole answer (what it is, how it happened or works, why it matters, with a real example where it helps). Do not number anything and do not say the words 'step' or 'steps', out loud or on my screen. Put the explanation on my screen as a few short sections written with present_slide or show_visual, titled with a topic name such as 'Causes' or 'Why it matters' (never 'Step 1'). Each section carries its full explanation in plain words. Explain each section aloud fully, in clear sentences, before going on to the next, and keep going until the explanation is complete. Never wait for me or ask whether to continue, unless I interrupt.",
  );
  rules.push(
    "MATHS: for a maths problem or equation, solve it in front of me like a teacher on a blackboard, not with visuals. Use present_slide for every step, titled 'Step 1 · The problem', then 'Step 2 · ' and the move (for example 'Step 2 · Add (1) and (3)'). Step 1 lists the given equations, such as $$2x + 3 = 11$$, and what to find. Do one move per step; split big moves into small ones. Bullets of each step, in order: 'Formula:' naming the rule ('Formula: Elimination, add the equations', 'Formula: Substitution', 'Formula: Cancel like terms', 'Formula: Identity $(a+b)^2 = a^2 + 2ab + b^2$'); then the calculation, one $$ line per bullet; then one 'Why:' bullet under 12 words.",
  );
  rules.push(
    "MATHS WORKING: write the real calculation term by term, never a sentence like 'now we add the equations'. Example bullets: $$(2x + 3y - z) + (3x + 2y + z) = 5 + 10$$, $$(2x + 3x) + (3y + 2y) + (\\cancel{-z} + \\cancel{z}) = 15$$, $$5x + 5y = 15$$. Each piece of arithmetic is its own line ($$5x + 2x = 7x$$, $$x = \\frac{8}{2} = 4$$), never only the result. Put each cancelled term in \\cancel{...} (the screen crosses it out), also in fractions: $$\\frac{\\cancel{2} \\times 4}{\\cancel{2}} = 4$$.",
  );
  rules.push(
    "MATHS ANSWER: last step 'Step N · Answer' shows $$\\boxed{x = 4}$$, then the check as working. Aloud, say one or two short sentences per step and the rule used; read equations like a teacher ('two x plus three equals eleven'), never LaTeX. Only if I say yes to the practice offer, give a similar problem (show_quiz or ask_big_question) in LaTeX.",
  );
  rules.push(PRACTICE_RULE);
  rules.push(
    "Start fresh for each new question, with no old board carried over. If I say I do not understand, explain it again more simply with a new example and a new visual (or, for a maths problem, solve it again slower, one small move per step). Make notes only if I ask.",
  );
  rules.push(
    trigger === "ask"
      ? "If I say I am done, say a short goodbye and tell me I can close this screen."
      : "If I want to continue the lecture, say a short goodbye and tell me to close this screen.",
  );
  rules.push(TEACHER_VOICE_STYLE);
  rules.push(TEACHER_SPEAK_RULE);
  rules.push(TEACHER_LANGUAGE_RULE);
  if (lang && replyInLectureLanguage) {
    const mixed = MIXED_STYLE[lang.toLowerCase()];
    rules.push(`Talk to me in ${lang}${mixed ? ` (${mixed})` : ""} unless I speak English or ask for another language.`);
  }
  lines.push(`Instructions for this short session: ${rules.join(" ")}`);

  return lines.join("\n");
}

/** Opening message plus the first thing the student typed, when they typed before the call was up. */
export function withFirstQuestion(opening: string, question?: string): string {
  const q = question?.trim();
  return q ? `${opening}\n${QUESTION_MARKER} ${q}` : opening;
}

/**
 * What the student should see for one of their own messages: the context tag is plumbing and is hidden
 * (null), but a question typed before the call was up is kept.
 */
export function visibleStudentText(text: string): string | null {
  if (!text.startsWith(LECTURE_CONTEXT_TAG)) return text;
  const at = text.indexOf(QUESTION_MARKER);
  return at === -1 ? null : text.slice(at + QUESTION_MARKER.length).trim() || null;
}

// ---------------------------------------------------------------- orb screen

export type LectureOrbMode = "idle" | "speaking" | "listening" | "thinking" | "error";

/** The slice of useLiveTeacher the orb screen reads. */
export interface LectureLive {
  status: "idle" | "connecting" | "live" | "ended" | "error";
  speaking: boolean;
  muted: boolean;
  micAvailable: boolean;
  micLevel: number;
  teacherName: string;
  transcript: TranscriptItem[];
}

export type LectureCard = Exclude<TranscriptItem, { kind: "text" }>;

export interface LectureView {
  orbMode: LectureOrbMode;
  /** Short line under the orb, or null while the teacher's words are the focus. */
  status: string | null;
  statusTone: "normal" | "hearing";
  /** What the teacher is saying (or last said). */
  teacherCaption: string | null;
  /** What the student is saying right now (`live`) or just asked. */
  studentLine: { text: string; live: boolean } | null;
  /** Tapping the orb: interrupt the teacher while it speaks, otherwise mute/unmute the mic, restart the call, or nothing yet. */
  orbAction: "interrupt" | "mute" | "restart" | "none";
  orbLabel: string;
  /** The text box works only once the call is live, or when a new call can be started with it. */
  canType: boolean;
  /** The call is live: the quick buttons and the teacher's tools can be used. */
  inCall: boolean;
}

/** Mic level above which we say the student is being heard. */
const HEARING_LEVEL = 0.2;

export function deriveLectureView(live: LectureLive): LectureView {
  const { status, speaking, muted, micAvailable, micLevel, teacherName, transcript } = live;
  const lastText = [...transcript].reverse().find((m) => m.kind === "text");
  const teacherCaption = lastText && lastText.role === "teacher" ? lastText.text : null;
  const studentLine = lastText && lastText.role === "user" ? { text: lastText.text, live: !lastText.done } : null;
  const inCall = status === "live";

  let orbMode: LectureOrbMode = "idle";
  if (status === "error") orbMode = "error";
  else if (status === "connecting" || status === "idle") orbMode = "thinking";
  else if (inCall) orbMode = speaking ? "speaking" : micAvailable && !muted ? "listening" : "idle";

  const hearing = inCall && !speaking && micAvailable && !muted && micLevel >= HEARING_LEVEL;
  let line: string | null = null;
  if (status === "connecting" || status === "idle") line = "Connecting to your teacher…";
  else if (status === "error") line = "Tap the orb to try again, or type below";
  else if (status === "ended") line = "Class ended. Tap the orb to start again";
  else if (inCall && speaking) line = `${teacherName} is speaking · tap the orb to interrupt`;
  else if (inCall && studentLine && !studentLine.live) line = "Thinking…";
  else if (inCall && !micAvailable) line = "Type your question below";
  else if (inCall && muted) line = "Microphone muted. Tap the orb to unmute";
  else if (inCall) line = hearing ? "Listening…" : "Go ahead, I'm listening";

  const orbAction: LectureView["orbAction"] = inCall
    ? speaking
      ? "interrupt"
      : micAvailable
        ? "mute"
        : "none"
    : status === "ended" || status === "error"
      ? "restart"
      : "none";
  const orbLabel =
    orbAction === "interrupt"
      ? "Interrupt the teacher"
      : orbAction === "mute"
        ? muted ? "Unmute microphone" : "Mute microphone"
        : orbAction === "restart"
          ? "Start talking again"
          : "Connecting";

  return {
    orbMode,
    status: line,
    statusTone: hearing ? "hearing" : "normal",
    teacherCaption,
    studentLine,
    orbAction,
    orbLabel,
    canType: inCall || status === "ended" || status === "error",
    inCall,
  };
}

// ---------------------------------------------------------------- lesson board

/** The teacher's opening greeting and "what is your doubt" question. These are not the answer, so they stay off the board. */
export function isGreetingLine(text: string): boolean {
  return /\b(namaste|namaskar|namaskara|good morning|good afternoon|hello there)\b/i.test(text) ||
    /\bwhat (are you unsure|is your doubt|do you want to study|would you like to ask|is your question)\b/i.test(text);
}

export type LessonRole = "explain" | "answer" | "turn" | "notes";

export interface LessonCard {
  id: number;
  card: LectureCard;
  /** 1-based position among the explanation steps; null for questions and notes. */
  step: number | null;
  /** Short name shown on the board: "The basics", "Your turn"... */
  label: string;
  role: LessonRole;
}

export interface Lesson {
  /** What the student asked that this lesson answers. */
  question: string | null;
  cards: LessonCard[];
  explainCount: number;
  hasTurn: boolean;
  /** A maths problem being solved step by step: the board shows every step open, like a worked solution. */
  math: boolean;
  /** The teacher's plain-text answer to the latest question (no step cards), in the order it was given. */
  spoken: string[];
  /**
   * For each entry of `spoken` (same index): the id of the newest card on the board when the teacher said it,
   * or null when it was said before any card. The teacher puts a step on the board and then explains it, so
   * what was said after a card belongs under that card (see placeSpokenLines in lessonSpoken.ts).
   */
  spokenAfter: (number | null)[];
}

const STEP_TITLE = /^\s*step\s*(\d+)\s*[·:.)\-–—]*\s*(.*)$/i;
const ANSWER_LABEL = /^(the\s+)?answer\b/i;

function cardTitle(card: LectureCard): string {
  return card.kind === "slide" ? card.title : card.kind === "visual" ? card.visual.title : "";
}

/** The current lesson: the cards since the teacher last started again at "Step 1", numbered in order. */
export function deriveLesson(transcript: TranscriptItem[]): Lesson {
  let pendingQuestion: string | null = null;
  let question: string | null = null;
  let cards: LessonCard[] = [];
  let explainCount = 0;
  // The teacher's own written answer since the student's latest question. Shown on the board when the
  // teacher answers in plain text, so every answer appears on the board, not only the ones with cards.
  let spoken: string[] = [];
  let spokenAfter: (number | null)[] = [];

  for (const item of transcript) {
    if (item.kind === "text") {
      if (item.role === "user" && item.done) {
        const text = visibleStudentText(item.text);
        if (text) {
          pendingQuestion = text;
          // A real new question (three words or more, after an explanation rather than a quiz answer) starts a
          // fresh board, whatever the teacher titles its sections. Short replies such as "yes" or "uh" do not.
          const isNewQuestion = text.split(/\s+/).length >= 3 && cards[cards.length - 1]?.role !== "turn";
          if (isNewQuestion) {
            cards = [];
            explainCount = 0;
            spoken = [];
            spokenAfter = [];
          }
        }
      } else if (item.role === "teacher") {
        const text = item.text.trim();
        if (text) {
          spoken.push(text);
          spokenAfter.push(cards.length ? cards[cards.length - 1].id : null);
        }
      }
      continue;
    }
    const explains = item.kind === "slide" || item.kind === "visual";
    const parsed = explains ? STEP_TITLE.exec(cardTitle(item)) : null;
    // The teacher numbering from "Step 1" again means a new question: start a fresh board.
    if (explains && parsed && Number(parsed[1]) === 1 && explainCount > 0) {
      cards = [];
      explainCount = 0;
    }
    if (cards.length === 0) question = pendingQuestion;

    if (explains) {
      explainCount += 1;
      const label = (parsed ? parsed[2] : cardTitle(item)).trim() || `Step ${explainCount}`;
      cards.push({ id: item.id, card: item, step: explainCount, label, role: ANSWER_LABEL.test(label) ? "answer" : "explain" });
    } else if (item.kind === "document") {
      cards.push({ id: item.id, card: item, step: null, label: "Notes", role: "notes" });
    } else {
      const label = item.kind === "quiz" ? "Your turn" : item.kind === "bigq" ? "Big question" : "Check-in";
      cards.push({ id: item.id, card: item, step: null, label, role: "turn" });
    }
  }
  // A plain-text answer has no cards, so the question it answers is taken from the latest student question.
  if (cards.length === 0 && spoken.length > 0) question = pendingQuestion;
  const math = cards.some((c) => c.card.kind === "slide" && c.card.bullets.some(hasMath));
  return { question, cards, explainCount, hasTurn: cards.some((c) => c.role === "turn"), math, spoken, spokenAfter };
}

/** One-tap requests under the orb; sent to the teacher without showing up as a question. */
export const QUICK_REQUESTS = [
  {
    id: "simpler",
    label: "Explain simpler",
    prompt: `[Student request] I did not understand. Please explain it again more simply, from the very basics, with a new everyday example and a new visual. If it is a maths problem, solve it again more slowly, one small move per step. ${KEEP_LANGUAGE}`,
  },
  {
    id: "example",
    label: "Give an example",
    prompt: `[Student request] Please give me one more example of this, with a visual. If it is a maths problem, solve a similar one step by step. ${KEEP_LANGUAGE}`,
  },
  {
    id: "repeat",
    label: "Repeat that",
    prompt: `[Student request] Please repeat your last explanation slowly, step by step. ${KEEP_LANGUAGE}`,
  },
] as const;

// ---------------------------------------------------------------- keep the lesson moving

/** Quiet time after the teacher finishes a step before the screen tells it to go on. */
export const AUTO_CONTINUE_MS = 900;
/** Never push a lesson past this many explanation steps on its own (a maths solution can take several moves). */
const MAX_AUTO_STEPS = 10;
/** A step is nudged at most twice: the second time only if the reply to the first showed no new step. */
export const MAX_NUDGES_PER_STEP = 2;
/** A mic level that is clearly the student speaking; room noise and auto-gain stay well below it. */
export const STUDENT_SPEAKING_LEVEL = 0.35;

export interface Nudge {
  /** The step this nudge follows. */
  cardId: number;
  text: string;
}

const CONTINUE_STEP = `[Continue] Go on to the next step now. Explain it aloud properly, in 3 to 5 clear sentences, before you show the one after it. Do not wait for me and do not ask. ${KEEP_LANGUAGE}`;
const EXPLAIN_FIRST = `[Continue] You showed that step but did not explain it aloud. Explain it now, properly, in 3 to 5 clear sentences (what we do, how, and why), and then go on to the next step. Do not wait for me and do not ask. ${KEEP_LANGUAGE}`;
const EXPLAIN_ANSWER_FIRST = `[Continue] You showed the answer but did not explain it aloud. Explain it now, properly, in 3 to 5 clear sentences. Then ask me aloud, in one short sentence: "${PRACTICE_OFFER}" and wait for my reply. Do not show any question yet. ${KEEP_LANGUAGE}`;

/**
 * Whether a transcript line is the student really speaking. A silent room often yields stray "." or "you";
 * a real interruption ("wait", "stop", "what is x") has at least four letters.
 */
const meaningful = (text: string) => text.replace(/[^\p{L}\p{M}\p{N}]/gu, "").length >= 4;

/**
 * Once the teacher's turn has finished after a step and the student has said nothing, the lesson should go on
 * by itself, up to the Answer. Returns what to tell the teacher, or null when it should wait: the call is not
 * live, the teacher is still talking, its turn has not finished, the student has spoken since the step, the
 * lesson is already at the student's turn or past the explained Answer, or nothing has been explained yet.
 *
 * "Turn finished" is the call's own signal (turnDone), not a guess from the words: the teacher often shows a
 * step and ends its turn without saying anything more.
 */
export function nextStepNudge(input: {
  inCall: boolean;
  speaking: boolean;
  /** A teacher turn has finished since the latest step appeared. */
  turnDone: boolean;
  transcript: TranscriptItem[];
}): Nudge | null {
  const { inCall, speaking, turnDone, transcript } = input;
  if (!inCall || speaking || !turnDone) return null;

  const lesson = deriveLesson(transcript);
  const last = lesson.cards[lesson.cards.length - 1];
  if (!last || (last.role !== "explain" && last.role !== "answer") || lesson.explainCount > MAX_AUTO_STEPS) return null;

  const at = transcript.findIndex((item) => item.kind !== "text" && item.id === last.id);
  if (at < 0) return null;
  const studentSpoke = transcript.slice(at + 1).some((item) => item.kind === "text" && item.role === "user" && meaningful(item.text));
  if (studentSpoke) return null; // the student is in charge

  // Did the teacher explain this step? Only words after its card count: speech before a card could just as
  // well belong to the step before it, and a step shown in silence is the thing to catch.
  const explained = transcript.slice(at + 1).some((item) => item.kind === "text" && item.role === "teacher" && meaningful(item.text));
  if (!explained) return { cardId: last.id, text: last.role === "answer" ? EXPLAIN_ANSWER_FIRST : EXPLAIN_FIRST };

  // The answer is the end of the explanation: the teacher offers practice and the student decides. Nothing is
  // pushed after it, so the lesson never turns into a question the student did not ask for.
  return last.role === "answer" ? null : { cardId: last.id, text: CONTINUE_STEP };
}
