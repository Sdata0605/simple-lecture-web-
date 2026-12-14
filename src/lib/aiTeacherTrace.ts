// Timing log for the AI Teacher (voice, cards and answers). Each event gets a time since the session started and
// the time since the previous event, so a pause can be traced to what the teacher was waiting for.
//   - Printed to the browser console with an "[AIT]" prefix.
//   - Kept in memory (the last 1000 events), and copied to the clipboard on request.
//   - A STALL event is written when a turn is open and nothing has arrived from the server for STALL_MS.
// On by default. To turn it off on a device, set localStorage "aiteacher.trace" to "0".
// To read the log, open the browser console and run:  aiTeacherTrace.dump()   or   aiTeacherTrace.copy()

import { safeLocalStorage } from "@/lib/safeStorage";

const MAX_EVENTS = 1000;
/** Silence from the server, while a turn is open, that counts as a stall. */
export const STALL_MS = 8000;
/** Silence between two server messages that is worth a note even when no turn is open. */
const GAP_NOTE_MS = 2000;

interface TraceEvent {
  /** Milliseconds since the first event of this log. */
  at: number;
  /** Milliseconds since the previous event. */
  gap: number;
  stage: string;
  data?: Record<string, unknown>;
}

const events: TraceEvent[] = [];
let origin = 0;
let previous = 0;
let lastServerAt = 0;
let stallWatch: number | null = null;
let stallReported = false;
let turnOpen = false;
let describeState: () => Record<string, unknown> = () => ({});

export function traceEnabled(): boolean {
  return safeLocalStorage.getItem("aiteacher.trace") !== "0";
}

/** Records one event. `data` should be small (ids, counts, durations, names) and must not contain secrets. */
export function trace(stage: string, data?: Record<string, unknown>): void {
  if (!traceEnabled()) return;
  const now = performance.now();
  if (events.length === 0) origin = now;
  const at = Math.round(now - origin);
  const gap = Math.round(now - (previous || now));
  previous = now;
  const event: TraceEvent = { at, gap, stage, data };
  events.push(event);
  if (events.length > MAX_EVENTS) events.splice(0, events.length - MAX_EVENTS);
  // eslint-disable-next-line no-console
  console.log(`[AIT +${(at / 1000).toFixed(2)}s, +${gap}ms] ${stage}`, data ?? "");
}

/** Marks that something arrived from the server (resets the stall watch). */
export function touchServer(): void {
  lastServerAt = performance.now();
  stallReported = false;
}

/** Tells the watch whether a turn is open (the teacher is speaking or about to). */
export function setTurnOpen(open: boolean): void {
  turnOpen = open;
  if (!open) stallReported = false;
}

/** Lets the watch print what the teacher was doing when a stall happens (queued speech, waiting tool, etc.). */
export function setStateReporter(fn: () => Record<string, unknown>): void {
  describeState = fn;
}

/** Starts the stall watch. Call once when the voice session goes live; stop it when the session ends. */
export function startStallWatch(): void {
  if (stallWatch !== null || typeof window === "undefined") return;
  lastServerAt = performance.now();
  stallWatch = window.setInterval(() => {
    if (!traceEnabled() || !turnOpen || stallReported) return;
    const silent = performance.now() - lastServerAt;
    if (silent >= STALL_MS) {
      stallReported = true;
      trace("STALL", { silentForS: Math.round(silent / 100) / 10, ...describeState() });
    }
  }, 1000);
}

export function stopStallWatch(): void {
  if (stallWatch !== null) window.clearInterval(stallWatch);
  stallWatch = null;
  turnOpen = false;
  stallReported = false;
}

/** Notes a gap between two server messages, when it is long enough to matter. */
export function noteServerGap(): void {
  if (!traceEnabled() || lastServerAt === 0) return;
  const gap = performance.now() - lastServerAt;
  if (gap >= GAP_NOTE_MS) trace("server:gap", { gapMs: Math.round(gap) });
}

export function dumpTrace(): string {
  return events
    .map((e) => `${(e.at / 1000).toFixed(2)}s  +${e.gap}ms  ${e.stage}${e.data ? "  " + JSON.stringify(e.data) : ""}`)
    .join("\n");
}

export function clearTrace(): void {
  events.length = 0;
  origin = 0;
  previous = 0;
}

if (typeof window !== "undefined") {
  (window as unknown as { aiTeacherTrace: unknown }).aiTeacherTrace = {
    dump: () => {
      const text = dumpTrace();
      // eslint-disable-next-line no-console
      console.log(text);
      return text;
    },
    copy: async () => {
      const text = dumpTrace();
      await navigator.clipboard.writeText(text);
      return `Copied ${events.length} events`;
    },
    clear: clearTrace,
  };
}
