# UI Brief: Ask SimpleLecture AI

- Route: `/ask-ai/` (public, works logged out)
- Title: `Ask SimpleLecture AI | SimpleLecture`
- Meta description: "Ask SimpleLecture AI anything about our courses, subjects, prices, enrolment and how the website works. Free, instant answers, up to 100 questions a day."
- Canonical: `https://simplelecture.com/ask-ai/`
- Backend: edge function `site-chat` (`action: "ask"` and `action: "usage"`), called with `supabase.functions.invoke`. The signed-in user's JWT is sent automatically; logged-out visitors send the anon key plus an anonymous session id.
- Schema: none (a chat tool has no content worth structured data).

## Goal
A visitor types a question about SimpleLecture (courses, subjects, prices, offers, enrolment, payments, account, features, blog, policies) and gets a short answer grounded in website content, with up to 3 links to the relevant pages. Questions about anything else get a polite one-line refusal from the assistant. Each user (or anonymous session) can ask 100 questions per day (India time).

## Layout (mobile-first)
Page shell: `min-h-screen flex flex-col bg-background text-foreground`, shared `Header` on top, `Footer` at the bottom. `main` is `flex-1 container mx-auto px-4 py-6 md:py-10 max-w-3xl flex flex-col`.

1. Hero (centered, compact)
   - Small badge-style pill with `Sparkles` icon: "AI help desk"
   - `h1` (`text-2xl md:text-4xl font-bold`): "Ask SimpleLecture AI"
   - Intro (`text-muted-foreground text-sm md:text-base`): "Questions about our courses, prices, subjects or how the site works? Ask here and get an instant answer."
2. Chat card (`Card`, `flex flex-col`, height `min-h-[60vh] md:h-[65vh]`)
   - Message list (`flex-1 overflow-y-auto p-4 space-y-4`), `role="log"`, `aria-live="polite"`, `aria-label="Conversation"`.
   - Empty state (before the first question): welcome bubble from the assistant plus the suggested questions (see below).
   - Input bar pinned to the bottom of the card (`border-t p-3`).
3. Footnote under the card (`text-xs text-muted-foreground text-center mt-3`): "SimpleLecture AI answers only questions about SimpleLecture and its courses. Answers can be wrong; check the course page before you pay." followed by the remaining-count line.

## Chat bubbles
- User bubble: right aligned, `max-w-[85%] rounded-2xl rounded-br-sm bg-primary text-primary-foreground px-4 py-2.5`, `whitespace-pre-wrap break-words`.
- Assistant bubble: left aligned, with a 32px round avatar (`bg-primary/10 text-primary`, `Bot` icon) to its left. Bubble `max-w-[85%] rounded-2xl rounded-bl-sm bg-muted text-foreground px-4 py-2.5`, `whitespace-pre-wrap break-words`. Plain text only (no HTML rendering); URLs inside the text are not auto-linked.
- Sources: under an assistant bubble, a row of up to 3 small outline chips (`text-xs border rounded-full px-3 py-1 hover:bg-muted`) linking to the page (`Link` for internal paths). Label: the page title. Prefix text `text-xs text-muted-foreground`: "Related:".
- Typing indicator while waiting: assistant bubble containing three pulsing dots (`animate-pulse`, `bg-muted-foreground/60`), with `sr-only` text "SimpleLecture AI is typing".
- Error bubble (network or server error): assistant-side bubble with `bg-destructive/10 text-destructive` and the error copy; the failed question can be re-sent with a "Try again" ghost button inside the bubble.

## Input
- `Textarea` (1 row, grows to 4 rows max, `resize-none`), placeholder: "Ask about courses, prices, subjects…", `aria-label="Your question"`, `maxLength=500`.
- Enter sends, Shift+Enter makes a new line.
- Send `Button` (icon, `Send` icon, `aria-label="Send question"`), disabled while empty, while waiting, or when the limit is reached.
- Character counter appears only above 400 characters: "{n}/500" in `text-xs text-muted-foreground`.
- After sending, the input clears and keeps focus; the list scrolls to the newest message.

## Suggested questions
Shown as wrapping outline chips (`Button variant="outline" size="sm" rounded-full`) under the welcome bubble before the first question, and hidden after it. Clicking a chip sends it immediately.
- "Which courses do you offer?"
- "How much does a course cost?"
- "Do you have courses for SSLC and PUC?"
- "How does the AI doubt solving work?"
- "How do I enrol and pay?"
- "Can I learn in Kannada or other languages?"

## Exact copy
- Welcome bubble: "Hi! I'm SimpleLecture AI. Ask me about our courses, subjects, prices, enrolment or how the website works."
- Refusal (sent by the assistant for off-topic questions): "Sorry, I can only answer questions about SimpleLecture, its courses and how the website works."
- Remaining line (footnote): "{remaining} of 100 questions left today." When unknown (before the first usage reply) the line is hidden.
- Limit reached (replaces the input bar, `bg-muted/50 rounded-lg p-4 text-sm text-center`, `role="status"`): "You've reached today's limit of 100 questions. Please come back tomorrow, or visit our Contact page for help." with "Contact page" linking to `/contact/`.
- Busy (all models failed, HTTP 502): "The assistant is busy right now. Please try again in a minute."
- Not configured (HTTP 503): "Ask AI is not available right now. Please try again later."
- Network / other error: "Something went wrong. Please check your connection and try again."
- Too long (client-side guard): "Please keep questions under 500 characters."

## Behaviour
- Anonymous session id: random UUID stored in `localStorage` key `sl_ask_ai_session`; sent with every request.
- History: the last 6 messages (user and assistant) are sent with each question so follow-ups work. The conversation lives in component state only (cleared on reload).
- On mount, call `usage` to show the remaining count; update it from every `ask` reply (`remaining`). A 429 `DAILY_LIMIT` reply sets remaining to 0 and shows the limit message.
- The model id returned by the server is not shown to users.

## Mobile layout
- Below `md`: hero shrinks (`text-2xl`, intro `text-sm`), card takes the remaining height (`min-h-[60vh]`), bubbles `max-w-[85%]`, suggestion chips wrap, the input bar stays at the bottom of the card. Avatar shrinks to 28px.
- Tap targets at least 40px (send button `h-10 w-10`).
- No horizontal scroll: bubbles use `break-words`.

## Colours
Only existing tokens: `bg-background`, `text-foreground`, `bg-card`, `bg-muted`, `text-muted-foreground`, `bg-primary`/`text-primary-foreground` (user bubbles, send button), `bg-primary/10` + `text-primary` (avatar, hero pill), `bg-destructive/10` + `text-destructive` (errors), `border` / `border-input`. Works in light and dark themes through the same tokens. No new colours.

## Accessibility
- Message list is a `role="log"` live region (`aria-live="polite"`), so new answers are announced.
- Each bubble has an `sr-only` speaker prefix: "You said:" / "SimpleLecture AI said:".
- Textarea and send button have labels; focus returns to the textarea after sending.
- The limit message uses `role="status"`; errors use `role="alert"`.
- Visible focus rings from the shared `Button`/`Textarea` components; colour contrast comes from the existing tokens.
- Typing dots are `aria-hidden`, with the `sr-only` typing text.
- Respects reduced motion: no motion beyond the shared `animate-pulse`, and scrolling uses `behavior: "smooth"` only when `prefers-reduced-motion` is not set.
