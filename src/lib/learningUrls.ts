// Readable learning URLs: /course/<course-slug>/<subject-slug>/<tab-slug>/[<chapter-slug>/[<topic-slug>/]]
// Old ?chapter=&topic= query URLs redirect to the path form.
// See docs/briefs/readable-urls.md.

/** Internal tab value -> URL tab slug. */
export const TAB_TO_SLUG: Record<string, string> = {
  videos: "classes",
  notes: "notes",
  "important-notes": "important-notes",
  "ai-assistant": "ai-teacher",
  "all-questions": "questions",
  questions: "questions", // checker questions list
  solutions: "solutions",
  assignments: "assignments",
  dpp: "dpp",
  "my-results": "results",
  doubts: "doubts",
  pyqs: "pyq",
};

/** URL tab slug (new and legacy forms) -> internal tab value. */
const SLUG_TO_TAB: Record<string, string> = {
  classes: "videos",
  videos: "videos",
  notes: "notes",
  "important-notes": "important-notes",
  "ai-teacher": "ai-assistant",
  ai: "ai-assistant",
  "ai-assistant": "ai-assistant",
  questions: "all-questions",
  "all-questions": "all-questions",
  solutions: "solutions",
  assignments: "assignments",
  dpp: "dpp",
  results: "my-results",
  "my-results": "my-results",
  doubts: "doubts",
  pyq: "pyqs",
  pyqs: "pyqs",
};

/** Tabs a free-preview visitor may open (in a subject/chapter that is in the free preview). */
export const FREE_PREVIEW_TABS = new Set([
  "videos", "notes", "important-notes", "ai-assistant", "all-questions", "solutions", "doubts", "pyqs",
]);

/** Path segment used when the course is open but no subject is selected. */
export const NO_SUBJECT_SEGMENT = "learn";

export function tabFromSlug(segment?: string | null): string | null {
  if (!segment) return null;
  return SLUG_TO_TAB[segment.toLowerCase()] ?? null;
}

export function tabToSlug(tab: string): string {
  return TAB_TO_SLUG[tab] ?? "classes";
}

export function slugify(value: unknown): string {
  return String(value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function chapterSlug(chapter: { chapter_number?: unknown; title?: string | null }): string {
  return [slugify(chapter.chapter_number), slugify(chapter.title)].filter(Boolean).join("-");
}

export function topicSlug(topic: { topic_number?: unknown; title?: string | null }): string {
  return [slugify(topic.topic_number), slugify(topic.title)].filter(Boolean).join("-");
}

export function buildLearningPath(
  courseSlug: string,
  subjectSlug?: string | null,
  tab?: string | null,
  chapter?: string | null,
  topic?: string | null,
): string {
  if (!subjectSlug) return `/course/${courseSlug}/${NO_SUBJECT_SEGMENT}/`;
  let path = `/course/${courseSlug}/${subjectSlug}/${tabToSlug(tab || "videos")}/`;
  if (chapter) {
    path += `${encodeURIComponent(chapter)}/`;
    if (topic) path += `${encodeURIComponent(topic)}/`;
  }
  return path;
}
