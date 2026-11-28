import { useCallback, useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import { Bot, Send, Sparkles } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { SEOHead } from "@/components/SEO/SEOHead";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";

// UI brief: docs/briefs/ask-ai.md. Backend: supabase/functions/site-chat.

const DAILY_LIMIT = 100;
const MAX_CHARS = 500;
const HISTORY_SIZE = 6;
const SESSION_KEY = "sl_ask_ai_session";

const WELCOME = "Hi! I'm SimpleLecture AI. Ask me about our courses, subjects, prices, enrolment or how the website works.";
const SUGGESTIONS = [
  "Which courses do you offer?",
  "How much does a course cost?",
  "Do you have courses for SSLC and PUC?",
  "How does the AI doubt solving work?",
  "How do I enrol and pay?",
  "Can I learn in Kannada or other languages?",
];
const ERR_BUSY = "The assistant is busy right now. Please try again in a minute.";
const ERR_UNAVAILABLE = "Ask AI is not available right now. Please try again later.";
const ERR_GENERIC = "Something went wrong. Please check your connection and try again.";
const ERR_TOO_LONG = `Please keep questions under ${MAX_CHARS} characters.`;

interface Source { title: string; url: string }
interface Message {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources?: Source[];
  error?: boolean;
  retryQuestion?: string;
}

function sessionId(): string {
  try {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) {
      id = typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      localStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return "no-storage";
  }
}

/** Calls site-chat. supabase-js reports non-2xx as an error; the JSON body is on error.context. */
async function callSiteChat(body: Record<string, unknown>): Promise<{ status: number; payload: any }> {
  const { data, error } = await supabase.functions.invoke("site-chat", { body });
  if (!error) return { status: 200, payload: data };
  const ctx = (error as any)?.context;
  let payload: any = null;
  let status = 0;
  if (ctx && typeof ctx.json === "function") {
    status = ctx.status ?? 0;
    payload = await ctx.json().catch(() => null);
  } else if (ctx?.body) {
    try { payload = typeof ctx.body === "string" ? JSON.parse(ctx.body) : ctx.body; } catch { payload = null; }
  }
  return { status, payload };
}

const AskAI = () => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [remaining, setRemaining] = useState<number | null>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const nextId = useRef(1);

  const limitReached = remaining !== null && remaining <= 0;

  useEffect(() => {
    let cancelled = false;
    callSiteChat({ action: "usage", sessionId: sessionId() }).then(({ payload }) => {
      if (!cancelled && typeof payload?.remaining === "number") setRemaining(payload.remaining);
    });
    return () => { cancelled = true; };
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const reduce = typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ top: el.scrollHeight, behavior: reduce ? "auto" : "smooth" });
  }, [messages, sending]);

  const send = useCallback(async (raw: string) => {
    const question = raw.trim();
    if (!question || sending || limitReached) return;
    if (question.length > MAX_CHARS) {
      setMessages((m) => [...m, { id: nextId.current++, role: "assistant", content: ERR_TOO_LONG, error: true }]);
      return;
    }
    const history = messages
      .filter((m) => !m.error)
      .slice(-HISTORY_SIZE)
      .map((m) => ({ role: m.role, content: m.content }));
    setMessages((m) => [...m, { id: nextId.current++, role: "user", content: question }]);
    setInput("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    setSending(true);
    try {
      const { status, payload } = await callSiteChat({ action: "ask", question, sessionId: sessionId(), history });
      if (typeof payload?.remaining === "number") setRemaining(payload.remaining);
      if (payload?.answer) {
        setMessages((m) => [...m, { id: nextId.current++, role: "assistant", content: payload.answer, sources: payload.sources || [] }]);
      } else if (payload?.code === "DAILY_LIMIT") {
        setRemaining(0);
      } else {
        const text = status === 502 || payload?.code === "ALL_MODELS_FAILED" ? ERR_BUSY
          : status === 503 || payload?.code === "NO_KEY" ? ERR_UNAVAILABLE
          : payload?.code === "BAD_REQUEST" && payload?.error ? String(payload.error)
          : ERR_GENERIC;
        setMessages((m) => [...m, { id: nextId.current++, role: "assistant", content: text, error: true, retryQuestion: question }]);
      }
    } catch {
      setMessages((m) => [...m, { id: nextId.current++, role: "assistant", content: ERR_GENERIC, error: true, retryQuestion: question }]);
    } finally {
      setSending(false);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [messages, sending, limitReached]);

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      send(input);
    }
  };

  const avatar = (
    <div className="flex h-7 w-7 md:h-8 md:w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary" aria-hidden="true">
      <Bot className="h-4 w-4" />
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <SEOHead
        title="Ask SimpleLecture AI | SimpleLecture"
        description="Ask SimpleLecture AI anything about our courses, subjects, prices, enrolment and how the website works. Free, instant answers, up to 100 questions a day."
        canonicalUrl="https://simplelecture.com/ask-ai/"
      />
      <Header />
      <main className="flex-1 container mx-auto px-4 py-6 md:py-10 max-w-3xl flex flex-col">
        <div className="text-center mb-6">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 text-primary px-3 py-1 text-xs font-medium mb-3">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" /> AI help desk
          </span>
          <h1 className="text-2xl md:text-4xl font-bold mb-2">Ask SimpleLecture AI</h1>
          <p className="text-sm md:text-base text-muted-foreground">
            Questions about our courses, prices, subjects or how the site works? Ask here and get an instant answer.
          </p>
        </div>

        <Card className="flex flex-col min-h-[60vh] md:h-[65vh] overflow-hidden">
          <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-4" role="log" aria-live="polite" aria-label="Conversation">
            <div className="flex items-start gap-2">
              {avatar}
              <div className="max-w-[85%] rounded-2xl rounded-bl-sm bg-muted text-foreground px-4 py-2.5 whitespace-pre-wrap break-words">
                <span className="sr-only">SimpleLecture AI said: </span>{WELCOME}
              </div>
            </div>
            {messages.length === 0 && !limitReached && (
              <div className="flex flex-wrap gap-2 pl-9 md:pl-10">
                {SUGGESTIONS.map((s) => (
                  <Button key={s} type="button" variant="outline" size="sm" className="rounded-full h-auto min-h-9 whitespace-normal text-left" onClick={() => send(s)} disabled={sending}>
                    {s}
                  </Button>
                ))}
              </div>
            )}

            {messages.map((m) =>
              m.role === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-br-sm bg-primary text-primary-foreground px-4 py-2.5 whitespace-pre-wrap break-words">
                    <span className="sr-only">You said: </span>{m.content}
                  </div>
                </div>
              ) : (
                <div key={m.id} className="flex items-start gap-2">
                  {avatar}
                  <div className="max-w-[85%] space-y-2">
                    <div
                      className={m.error
                        ? "rounded-2xl rounded-bl-sm bg-destructive/10 text-destructive px-4 py-2.5 whitespace-pre-wrap break-words"
                        : "rounded-2xl rounded-bl-sm bg-muted text-foreground px-4 py-2.5 whitespace-pre-wrap break-words"}
                      role={m.error ? "alert" : undefined}
                    >
                      <span className="sr-only">SimpleLecture AI said: </span>{m.content}
                      {m.error && m.retryQuestion && (
                        <div className="mt-2">
                          <Button type="button" variant="ghost" size="sm" onClick={() => send(m.retryQuestion!)} disabled={sending || limitReached}>
                            Try again
                          </Button>
                        </div>
                      )}
                    </div>
                    {m.sources && m.sources.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs text-muted-foreground">Related:</span>
                        {m.sources.map((s) => (
                          <Link key={s.url} to={s.url} className="text-xs border rounded-full px-3 py-1 hover:bg-muted transition-colors">
                            {s.title}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )
            )}

            {sending && (
              <div className="flex items-start gap-2">
                {avatar}
                <div className="rounded-2xl rounded-bl-sm bg-muted px-4 py-3.5">
                  <span className="sr-only">SimpleLecture AI is typing</span>
                  <span className="flex gap-1" aria-hidden="true">
                    <span className="h-2 w-2 rounded-full bg-muted-foreground/60 animate-pulse" />
                    <span className="h-2 w-2 rounded-full bg-muted-foreground/60 animate-pulse [animation-delay:150ms]" />
                    <span className="h-2 w-2 rounded-full bg-muted-foreground/60 animate-pulse [animation-delay:300ms]" />
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="border-t p-3">
            {limitReached ? (
              <div className="bg-muted/50 rounded-lg p-4 text-sm text-center" role="status">
                You've reached today's limit of {DAILY_LIMIT} questions. Please come back tomorrow, or visit our{" "}
                <Link to="/contact/" className="text-primary underline underline-offset-2">Contact page</Link> for help.
              </div>
            ) : (
              <form
                className="flex items-end gap-2"
                onSubmit={(e) => { e.preventDefault(); send(input); }}
              >
                <div className="flex-1">
                  <Textarea
                    ref={inputRef}
                    value={input}
                    onChange={(e) => {
                      setInput(e.target.value);
                      const el = e.target; // grow up to ~4 rows (max-h-32), then scroll
                      el.style.height = "auto";
                      el.style.height = `${Math.min(el.scrollHeight, 128)}px`;
                    }}
                    onKeyDown={onKeyDown}
                    placeholder="Ask about courses, prices, subjects…"
                    aria-label="Your question"
                    maxLength={MAX_CHARS}
                    rows={1}
                    className="min-h-10 max-h-32 resize-none"
                  />
                  {input.length > 400 && (
                    <p className="mt-1 text-xs text-muted-foreground text-right">{input.length}/{MAX_CHARS}</p>
                  )}
                </div>
                <Button type="submit" size="icon" className="h-10 w-10 shrink-0" aria-label="Send question" disabled={!input.trim() || sending}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            )}
          </div>
        </Card>

        <p className="text-xs text-muted-foreground text-center mt-3">
          SimpleLecture AI answers only questions about SimpleLecture and its courses. Answers can be wrong; check the course page before you pay.
          {remaining !== null && <> {remaining} of {DAILY_LIMIT} questions left today.</>}
        </p>
      </main>
      <Footer />
    </div>
  );
};

export default AskAI;
