# UI Brief: Percentage Calculator

- Route: `/tools/percentage-calculator/` (public, no login)
- Title: `Percentage Calculator for SSLC, PUC & CBSE Marks | SimpleLecture`
- Meta description: "Free marks percentage calculator for SSLC, PUC and CBSE students. Enter marks for up to 6 subjects to see your total, overall percentage and score band instantly."
- Canonical: `https://simplelecture.com/tools/percentage-calculator/`
- Schema: one `WebApplication` object (name, url, applicationCategory `EducationalApplication`, operatingSystem `Any`, `offers` price 0 INR). No ratings, no reviews.

## Goal
A student types marks obtained and maximum marks for up to 6 subjects and immediately sees total marks, overall percentage (2 decimals) and a neutral score band. If they enter a pass mark (percentage), they also see a pass / needs review line. Everything runs in the browser; nothing is saved or sent.

## Layout (mobile-first)
Page shell: `min-h-screen bg-background text-foreground`, shared `Header` on top, `Footer` at the bottom, `main` uses `container mx-auto px-4 py-10 md:py-16 max-w-3xl`.

1. Hero (centered)
   - `Badge`: "Free tool"
   - `h1` (`text-3xl md:text-4xl font-bold`): "Percentage Calculator for SSLC, PUC & CBSE Marks"
   - Intro (`text-muted-foreground`): "Enter the marks you scored and the maximum marks for each subject. Your total and percentage update as you type."
2. Subjects card (`Card`)
   - Card title: "Your marks"
   - One row per subject. Mobile: subject name full width, then two inputs side by side (Obtained / Max). `sm` and up: a single row with name (flex-1), obtained (w-28), max (w-28), and a remove icon button.
   - Starts with 3 rows; "Add subject" button (outline, `Plus` icon) adds up to 6, then is disabled with helper text "Maximum of 6 subjects."
   - Remove button (ghost, `X` icon) on each row, hidden when only 1 row remains.
   - Below rows: optional "Pass mark (%)" input, `w-full sm:w-40`, helper text "Optional. Enter the pass percentage your board or school uses."
   - "Reset" button (ghost) clears all rows back to 3 empty rows and clears pass mark.
3. Result card (`Card`, `border-primary/30`), `aria-live="polite"`
   - Total: "Total marks: {obtained} / {max}"
   - Percentage: large `text-4xl font-bold text-primary`, e.g. "86.33%"
   - Band line in `text-muted-foreground`
   - Pass line only if a valid pass mark is entered
4. Note (`text-xs text-muted-foreground`): "This calculator gives a simple percentage of total marks. Boards may use their own grading, rounding or best-of-subjects rules, so always check your official marks card."
5. CTA strip: "Want to score higher next time?" + `Button` link "Explore courses" to `/programs/`.

## Colours
Only existing tokens: `bg-background`, `text-foreground`, `text-muted-foreground`, `bg-muted` (row backgrounds on mobile: `bg-muted/40 rounded-lg p-3`), `primary` for the percentage and primary buttons, `text-destructive` for inline errors, `border-input` default inputs, `aria-invalid` inputs get `border-destructive`. Pass line: `text-primary` for pass, `text-destructive` for needs review. No new colours.

## Score band copy (not official grades)
- 90 and above: "Outstanding score band (90%+)"
- 75 to below 90: "Excellent score band (75-89.99%)"
- 60 to below 75: "Good score band (60-74.99%)"
- 35 to below 60: "Fair score band (35-59.99%)"
- below 35: "Keep practising (below 35%)"
Followed by: "Score bands are a simple guide, not an official board grade."

## Pass line copy
- percentage >= pass mark: "Pass: your overall {p}% meets the pass mark of {pass}%."
- otherwise: "Needs review: your overall {p}% is below the pass mark of {pass}%."

## States
- Empty (no subject has both numbers): result card shows "Enter marks obtained and maximum marks for at least one subject to see your percentage." No percentage shown.
- Partially filled row (only one of the two fields): row ignored for totals, no error.
- Row errors (inline under the row, `text-sm text-destructive`, `role="alert"`):
  - non-numeric: "Marks must be numbers."
  - negative: "Marks cannot be negative."
  - max 0: "Maximum marks must be greater than 0."
  - obtained > max: "Marks obtained cannot be more than maximum marks."
- If any filled row has an error the result card shows "Fix the highlighted subjects to see your percentage." instead of numbers.
- Pass mark error (not a number or outside 0-100): "Pass mark must be a number from 0 to 100." Pass line hidden.

## Accessibility
- Every input has a visible `Label` on mobile; on wider screens labels stay visible above the first row's columns and are `sr-only` for later rows. Each input also has a unique `aria-label`: "Subject {n} name", "Subject {n} marks obtained", "Subject {n} maximum marks".
- Number inputs use `type="text" inputMode="decimal"` so validation messages are ours, not the browser's.
- Error inputs get `aria-invalid="true"` and `aria-describedby` pointing at the error message id.
- Remove buttons: `aria-label="Remove subject {n}"`. Add button text is visible.
- Result card is `aria-live="polite"` so screen readers hear updates.
- Tap targets at least 40px high (default shadcn `h-10`).
