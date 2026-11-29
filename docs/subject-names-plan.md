# Subject names: canonical plan

Date: 2026-11-29. Branch: `fix/subject-fix2`.

## Rules

1. Clean Title Case, no leading/trailing or double spaces, no shouting all-caps
   (acronyms such as CBSE, SST, SQL, JEE, NEET stay upper case).
2. CBSE, never CBSC.
3. Entrance suffix style is `(JEE/NEET)` (JEE first), the same order as the
   `JEE/NEET ...` subjects.
4. Duplicate names across course levels (Accountancy, Biology, Business Studies,
   Chemistry, Computer Science, Economics, Math, Physics): the pipeline tables
   contain **none** of these names, so the owner's pipeline data does not
   distinguish CBSE from PUC. Decision: keep the CBSE and PUC names identical
   and rely on the slug (`-puc`) and the category. No " (PUC)" suffix is added.
5. `Math` (CBSE/PUC) and `Maths` (SSLC) are different subjects and both stay.
   `Maths` is the key the SSLC pipelines use (hundreds of rows).
6. `video_job_prefixes.subject_name` stores the name with all whitespace removed
   (code: `subjectName.replace(/\s+/g, "")`). Its canonical value is the
   canonical name with spaces removed. `full_prefix` is an opaque job id that
   already exists on the GPU server, so it is NOT changed.

## popular_subjects

Rows not listed are already canonical (Accountancy, D.Pharm, CBSE Mathematics,
CBSE Science and CBSE SST were fixed earlier).

| slug | current name | canonical name |
|---|---|---|
| chemistry | `Chemistry ` | `Chemistry` |
| fundamentals-of-computers | `Fundamentals of Computers ` | `Fundamentals of Computers` |
| jee-neet-physics | `JEE/NEET Physics ` | `JEE/NEET Physics` |
| physics | `Physics ` | `Physics` |
| physics-neet-jee | `Physics (NEET/JEE)` | `Physics (JEE/NEET)` |
| science-biotechnology | `SCIENCE BIOTECHNOLOGY` | `Science Biotechnology` |
| science-psychology | `science Psychology` | `Science Psychology` |

Side effect noted: `Physics` and `Chemistry` now share a name with their PUC
rows (as Biology, Economics etc. already did). Edge functions that look up
`popular_subjects` by `ilike('name', ...)` with `maybeSingle()` get no row for an
ambiguous name; `public-topic-content` then falls back to the slug (`physics`,
`chemistry`), and the avatar lookups find nothing (both rows have no avatar_id).

## Pipeline tables (subject_name)

| table | old value | canonical value | rows |
|---|---|---|---|
| auto_pipeline_reports | `Physics (NEET/JEE)` | `Physics (JEE/NEET)` | 16 |
| auto_pipeline_runs | `Physics (NEET/JEE)` | `Physics (JEE/NEET)` | 11 |
| auto_submission_runs | `CBSC SST` | `CBSE SST` | 1 |
| auto_submission_runs | `Fundamentals of Computers ` | `Fundamentals of Computers` | 2 |
| auto_submission_runs | `SCIENCE BIOTECHNOLOGY` | `Science Biotechnology` | 2 |
| auto_submission_runs | `science Psychology` | `Science Psychology` | 1 |
| notes_auto_pipeline_runs | `Fundamentals of Computers ` | `Fundamentals of Computers` | 1 |
| notes_auto_pipeline_runs | `SCIENCE BIOTECHNOLOGY` | `Science Biotechnology` | 2 |
| notes_auto_pipeline_runs | `science Psychology` | `Science Psychology` | 2 |
| video_job_prefixes | `CBSCSST` | `CBSESST` | 2 |
| video_job_prefixes | `ID.PHARM` | `D.Pharm` | 3 |
| video_job_prefixes | `Physics(NEET/JEE)` | `Physics(JEE/NEET)` | 12 |
| video_job_prefixes | `SCIENCEBIOTECHNOLOGY` | `ScienceBiotechnology` | 2 |
| video_job_prefixes | `sciencePsychology` | `SciencePsychology` | 2 |

Already canonical, unchanged: `Maths`, `Science`, `Social Science`,
`Accountancy`, `CBSE Science`, `CBSE SST` and the space-stripped forms
`Maths`, `Science`, `SocialScience`, `CBSEScience`, `CBSESST`,
`FundamentalsofComputers`, `Accountancy`. `kannada_queue_items`,
`language_generation_runs`, `presentation_update_runs` and `jobs.subject` hold
only canonical values. All affected runs are completed, failed or cancelled
(none active). No rows are deleted.

## Code

No code uses any old value as a key (grep of `src` and `supabase/functions`;
no DB function mentions them either). The only old strings are two form
placeholders (`e.g., Physics (NEET/JEE)`) in `src/pages/admin/PopularSubjectsForm.tsx`
and `src/pages/admin/SubjectForm.tsx`, updated to `Physics (JEE/NEET)`.
New names reach the pipelines from `popular_subjects.name`, so future rows use
the canonical names automatically.
