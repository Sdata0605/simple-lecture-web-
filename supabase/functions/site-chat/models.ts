// Ordered OpenRouter model chain for the public "Ask SimpleLecture AI" page (/ask-ai/).
// site-chat tries each model in order; on an HTTP error, timeout or empty answer it moves to the next.
// If every model fails, it answers with the top retrieved website text and its link (never an error).
// Edit this list to change the order or swap models. The answering model is logged and returned.
export const SITE_CHAT_MODELS: string[] = [
  "google/gemini-2.5-flash",
  "openai/gpt-4o-mini",
  "google/gemini-2.5-flash-lite",
  "google/gemini-2.0-flash-001",
];

/** Per-model timeout before falling back to the next one. */
export const MODEL_TIMEOUT_MS = 15_000;

/** Total time the model chain may use; when it runs out, the answer falls back to the retrieved text. */
export const ANSWER_BUDGET_MS = 40_000;

/** Query-embedding call timeout (on failure the search is keyword-only). */
export const EMBED_TIMEOUT_MS = 5_000;

/** Per-attempt timeout for search_site_chat_chunks (retried once, then keyword-only). */
export const SEARCH_TIMEOUT_MS = 6_000;

/** Embedding model; must match the dimension of site_chat_chunks.embedding (768) and the AI teacher index. */
export { EMBED_MODEL, EMBED_DIMS } from "../_shared/knowledgeIndex.ts";
