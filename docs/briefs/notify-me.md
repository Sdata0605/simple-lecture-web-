# UI Brief: Notify me (Coming Soon courses)

- Component: `src/components/course/NotifyMeButton.tsx`
- Data: `public.course_waitlist` (one row per user per course), written with the browser Supabase client under RLS.
- Delivery: admin runs the `notify-course-launch` edge function once a course is live; it sends one email (SMTP, same transport as the email OTP) and one SMS (Nettyfish, same gateway as the phone OTP) per waitlist row, then stamps `notified_at`.

## Goal
A student who finds a course marked Coming Soon can ask to be told when it launches, in one or two clicks, and can see exactly where the message will go (email and phone). Nothing is charged and no enrollment is created.

## Placement
Shown only when `course.is_coming_soon` is true. It sits next to, never instead of, the existing amber "Coming Soon" badge.

1. Course cards (compact variant, `size="sm"`, full width of the card footer area)
   - `ExploreProgramsSection` program grid: full-width outline button at the bottom of the `Card`, after (outside) the card's `<Link>`.
   - `ExploreByGoal` grid: same, at the bottom of the card, outside the `<Link>`.
   - `MobileCourseSections` horizontal cards: under the price line, `h-7 text-[11px]` (the whole card is clickable).
   - The button prevents default and stops propagation, and its wrapper stops propagation too, so clicking it (or anything inside its dialog, rendered in a portal) never opens the course page.
2. Course detail page `ProgramDetail` (`/course/:slug/`)
   - Sticky mini header: small outline button beside the badge.
   - Hero CTA: default size, beside the badge.
   - Right-hand pricing card: full width (`w-full`, `size="lg"`) under the badge.
   - Bottom "Get started" section: `size="lg"` beside the badge.
3. Enroll page coming-soon fallback (`/enroll/:slug` for a Coming Soon course): primary button above "Browse All Programs".

## States
| State | Trigger | Button | Extra |
|---|---|---|---|
| Loading | auth or existing-row check pending | "Notify me" disabled, spinner icon | none |
| Idle | logged in, no row yet | `Bell` icon + "Notify me" (outline on cards, default on detail pages) | click opens confirm dialog |
| Logged out | no session | `Bell` + "Notify me" | click navigates to `/auth?tab=login&redirect=<current path + search>`; after login Auth returns the user to the same page, where they click again |
| Confirm | dialog open | n/a | shows email and phone (see below) |
| Saving | confirm pressed | "Saving..." disabled | none |
| Saved | insert succeeded | `BellRing` + "We'll notify you", disabled, green text | toast "You're on the list" |
| Already saved | row exists on load, or insert hit the unique (user, course) constraint | same as Saved | no toast on load; on conflict toast "You're already on the list" |
| Error | any other failure | returns to Idle | destructive toast "Couldn't save. Please try again." |

## Confirm dialog (contact confirmation)
- Title: "Get notified when {course name} launches"
- Body: "We'll send one email and one SMS when this course opens for enrollment. No spam."
- Rows (read-only):
  - Email: `{profile.email || user.email}`
  - Phone: `+91 {profile.phone_number}`
- If the profile has no phone number: a single `Input` (`type="tel"`, `inputMode="numeric"`, max 10 digits) labelled "Mobile number for SMS", helper "10-digit Indian mobile number. We'll save it to your profile." Validation: exactly 10 digits, else inline error "Enter a 10-digit mobile number." The number is saved once to `profiles.phone_number`. If that update fails (for example the number already belongs to another account, `profiles.phone_number` is unique), the waitlist row still stores the phone and the user is not blocked.
- If there is no email either: show "Email: not available" and continue with SMS only.
- Buttons: "Cancel" (ghost) and "Notify me" (primary).

## Copy
- Button: "Notify me" / "Saving..." / "We'll notify you"
- Toasts: "You're on the list" + "We'll email and text you when {course} launches."; "You're already on the list"; "Couldn't save. Please try again."
- Launch email subject: "{course} is now live on SimpleLecture"
- Launch SMS: "Hello {name}, {course} is now live on Simple Lecture. Enroll here: {url}" (needs its own DLT template, see go-live)

## Accessibility
- Button has `aria-live="polite"` text change on save.
- Dialog uses the shared shadcn `Dialog` (focus trap, Esc to close).
- Phone input has a visible label and `aria-invalid` when wrong.

## Out of scope
- Unsubscribing / removing yourself from the list.
- Admin UI button to trigger the launch function (call it from the admin panel or curl with an admin JWT).
