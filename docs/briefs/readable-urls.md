# Brief: readable learning URLs

## Problem

Learning URLs are built from raw UUIDs, for example
`/learning/4c10bc8e-acbc-4b76-b7f5-54376c030cb0/11111111-2222-3333-4444-555555555555/pyq`.
They are unreadable, cannot be shared sensibly and are not indexable. Logged-out visitors get a
"Login Required" card even for content that is in the free preview.

## URL scheme

```
/course/<course-slug>/<subject-slug>/<tab-slug>/[?chapter=<chapter-slug>[&topic=<topic-slug>]]
/course/<course-slug>/learn/          (course opened, no subject picked yet, e.g. the mobile subject list)
```

- `<course-slug>` is `courses.slug`, e.g. `class-10-sslc-karnataka`.
- `<subject-slug>` is `popular_subjects.slug`, e.g. `science`, `maths`, `social-science`
  (globally unique index `popular_subjects_slug_key`; resolved within the course's subjects).
- `<tab-slug>` is one of:

| Tab label       | Tab slug          | Internal tab value |
|-----------------|-------------------|--------------------|
| Classes         | `classes`         | `videos`           |
| Notes           | `notes`           | `notes`            |
| Important Notes | `important-notes` | `important-notes`  |
| AI              | `ai-teacher`      | `ai-assistant`     |
| Questions       | `questions`       | `all-questions` (checkers: `questions`) |
| Solutions       | `solutions`       | `solutions`        |
| Assignments     | `assignments`     | `assignments`      |
| DPP             | `dpp`             | `dpp`              |
| Results         | `results`         | `my-results`       |
| Doubts          | `doubts`          | `doubts`           |
| PYQ's           | `pyq`             | `pyqs`             |

  The tab segment is always written once a subject is selected (`classes` is the default).
  The "AI Teacher" button opens the Ask AI overlay; it is not a tab and has no URL of its own.
- Chapter and topic are query parameters, written only when one is selected. Chapters and topics
  have no slug column, so the slug is derived on the client:
  - chapter: `<chapter_number>-<title>` e.g. `?chapter=1-chemical-reactions-and-equations`
  - topic: `<topic_number>-<title>` inside that chapter, e.g. `&topic=1-1-chemical-equations`
  Both are matched against the chapter list already loaded for the subject. A UUID is still accepted
  (old links) and is rewritten to the slug after load.

Examples:

- `/course/class-10-sslc-karnataka/science/pyq/`
- `/course/class-10-sslc-karnataka/maths/notes/?chapter=3-pair-of-linear-equations-in-two-variables`

No UUID appears in the URL in any state.

## Route clashes

| Path | Page |
|------|------|
| `/course/:slug` | ProgramDetail (course sales page), unchanged |
| `/course/:slug/preview` | CoursePreview, unchanged (static segment ranks above `:subjectSlug`) |
| `/course/:slug/learn` | new: learning page, no subject |
| `/course/:slug/:subjectSlug` | new: learning page, tab `classes` |
| `/course/:slug/:subjectSlug/:tabSlug` | new: learning page |

No subject has the slug `preview` or `learn` (checked in the DB). `/learn/:slug` (SEO landing pages)
is a different top-level path and is not affected.

## Behaviour per state

The route component looks up the course by slug, then decides the mode:

| State | Mode | Tabs |
|-------|------|------|
| Logged out | free preview | free-preview tabs open; locked tabs show the lock card |
| Logged in, not purchased | free preview (same as logged out) | same as logged out |
| Logged in, purchased (enrolled) or checker | full learning page | all tabs, all chapters |

Free preview (existing rules, unchanged): only subjects that have at least one free chapter
(`course_free_access_chapters`) are listed; locked chapters show the "Purchase required" dialog;
AI and Doubts are capped by the per-course quota; PYQs are limited to the free chapters.

New rule, the tab gate. In free preview a tab is open only when:

1. the selected subject has at least one free chapter, and
2. the tab is a free-preview tab: `classes`, `notes`, `important-notes`, `ai-teacher`, `questions`,
   `solutions`, `doubts`, `pyq`, and
3. the selected chapter or topic (if any) is in a free chapter.

The locked tabs are `assignments`, `dpp` and `results` (practice and progress tracking that belong
to the purchased course). For a locked tab the content area shows a lock card: lock icon,
"Part of the full course", a short line, a **Buy course** button linking to `/course/<course-slug>/`,
and for logged-out visitors a "Log in" link that returns to the same URL. The tab bar, sidebar and
preview banner stay as they are, so the visitor can switch back to an open tab.

## URL updates

The page reads the slug params on load and writes them back with `navigate(..., { replace: true })`
whenever the subject, tab, chapter or topic changes, so Back is not cluttered. Behaviour and visuals
of the learning page are otherwise unchanged.

## Old UUID URLs

`/learning/:courseId[/:subjectId[/:tab]]` (and the older `?subject=&tab=` query form) look up
`courses.slug` and `popular_subjects.slug` by id and redirect with replace to the readable URL, for
logged-in and logged-out visitors alike. `?topic=` / `?chapter=` ids are carried over and rewritten to
slugs once the chapter list loads. If the course id is unknown the old page is rendered as before.
`/course/:slug/preview` sends enrolled students to `/course/<slug>/learn/`.

## Indexing

- Free preview, open tab: indexable (`index, follow`), canonical
  `https://simplelecture.com/course/<course-slug>/<subject-slug>/<tab-slug>/` (no query string),
  title "<Subject> <Tab> | <Course>".
- Locked tab, locked subject, or the full (purchased) page: `noindex, nofollow`.
- `/learning/*` stays disallowed in robots.txt and noindex.
