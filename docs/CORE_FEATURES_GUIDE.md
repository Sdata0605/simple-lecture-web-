# SimpleLecture: Core Features Guide

**Document purpose:** This guide explains every core feature of the SimpleLecture website in depth. For each feature it covers what it is, where it lives, how a student uses it step by step, what happens behind the scenes, and how it helps the student learn.

**How this was written:** The descriptions were checked against the website source code (the React pages and components, and the Supabase edge functions and database migrations). Where a feature is only partly built, or depends on the mobile app, this is stated.

**Contents**

- Part 1: The Learning page and its tabs (Classes, Notes, Important Notes, AI, AI Teacher, Questions, Solutions, Assignments, DPP, Results, Doubts, PYQ's)
- Part 2: Other core pages (Dashboard menu, My Courses, My Tests, My Notes, Forum, Rewards, Live, Support)
- Part 3: The Time Table
- Part 4: Reminders
- Part 5: What a student gets when they log in
- Part 6: Summary and open items

---

## Part 1: The Learning page (`/learning/:courseId/:subjectId`)

### 1.1 How the page is laid out

After enrolling, the student opens a course and goes to **Learning**. The page has three parts:

1. **Subject bar:** the subjects of the course. Switching subject clears the selected chapter and topic.
2. **Chapter and topic sidebar:** the chapters of the subject, and each chapter's topics. Choosing a topic opens the tabs for that topic.
3. **Tab bar and content:** the tabs listed below. On a phone, the tabs are shown in the mobile layout. The sidebar closes automatically when the student picks a topic.

A student can also open the Learning page from the Time Table (Play button) or the dashboard study plan. In those cases the subject, chapter, and topic are already selected, and the lecture starts automatically.

### 1.2 The tabs at a glance

A student who has chosen a topic sees these tabs (on desktop, in one row of 12):

| Tab on screen | Internal name | What it contains |
|---|---|---|
| Classes | `videos` | Recorded AI lectures and marketing videos for the topic |
| Notes | `notes` | Structured topic notes |
| Important Notes | `important-notes` | Key points for quick revision |
| AI | `ai-assistant` | Chat with an AI about this lesson |
| AI Teacher | `ai-teacher` | Teacher-led AI session for this lesson |
| Questions | `all-questions` | Practice questions for the topic |
| Solutions | `solutions` | Worked solutions, some with animated presentations |
| Assignments | `assignments` | Subject assignments with submission and grading |
| DPP | `dpp` | Daily Practice Problems (5 questions per session) |
| Results | `my-results` | Every test and practice result |
| Doubts | `doubts` | Question-and-answer thread for doubts |
| PYQ's | `pyqs` | Previous year question papers |

When a student is a **checker** (a reviewer account), only **Classes** and **Questions** are shown.

When a student picks a **chapter** instead of a topic, the same tabs appear, but they cover the whole chapter.

---

### 1.3 Classes (recorded lectures)

**What it is.** The main teaching content. Each topic can have one or more lecture videos. Lectures come in two kinds:

- **AI lecture cards:** AI-generated lectures built from a presentation script. Each card shows a lecture that is published for the topic. A lecture can be offered in more than one language.
- **Recorded videos:** video files attached to the topic (for example, a recorded class or a marketing video).

**How the student uses it.**
1. Open the Classes tab. If the topic has no lecture, the message "No Videos Available" appears.
2. Choose a lecture card and press play.
3. The lecture plays in the lecture player. Its parts (sections) are: an intro, the main content, a summary, a recap, a memory tip, and a quiz. A section picker lets the student jump between sections.
4. If the chosen language is not included in the student's plan, a **Unlock Your Language** prompt appears. It offers a language top-up purchase.

**Which player runs.** The first chapter of each subject uses the newer player (V4). Every other chapter uses the older player (V3). Both support the same sections and languages. A student does not need to choose.

**Behind the scenes.** The lecture is a pre-generated presentation. Slides, narration audio, and the avatar are stored in cloud storage. Lectures that have no avatar video show a **Continue without avatar** option. The lecture then plays as slides with narration only.

**How it helps.** The student can:
- Watch the same lesson as many times as needed.
- Change the playback speed and pause to think.
- Learn in their own language, with the same content.
- Test understanding with the quiz section at the end of each part.

---

### 1.4 Notes and Important Notes

**Notes.** Structured notes for the topic. They are built from the topic's note sections and questions, and each section can be opened on its own. A **book-style reader** is being tested for some subjects. It turns the notes into pages the student can flip through.

**Important Notes.** A shorter list of the key points of the topic, for last-minute revision.

**How the student uses them.** Read the notes before or after a lecture. Use Important Notes the night before a test.

**How it helps.** Notes give a written version of the lesson. Students who prefer reading can learn without watching. Important Notes make revision faster.

---

### 1.5 AI (Ask AI)

**What it is.** A chat with an AI teacher about the lesson on screen. The AI is given the topic's material, so answers stay on the lesson.

**How the student uses it.**
1. Open the AI tab. The chat opens for the current topic.
2. Type a question, or press the microphone and speak it. Speech recognition turns the voice into text.
3. The answer appears in the chat and is read aloud by the AI voice. Voice is produced with Google text-to-speech or Sarvam. If the answer has slides, the slides play with the voice.
4. A question can also come in from elsewhere in the app. For example, a doubt that was typed in the Doubts tab can be sent here as a preloaded question.

**Limits.** Free previews have a usage limit. When the limit is reached, a prompt appears to buy the course or add more usage.

**How it helps.** A student who gets stuck can ask at once and hear the answer, without leaving the lesson. The answer is about this topic, so it does not wander.

---

### 1.6 AI Teacher

**Important update.** The AI Teacher is no longer a separate page. The old address `/aiteacher` now sends the student to the home page. Every **AI Teacher** button in the app now opens the **Ask AI overlay**. This is the same tool described in section 1.7. The dashboard menu still shows an "AI Teacher" link, and it opens the same overlay.

**How the student uses it.** Tap an AI Teacher button. Pick a subject from the subject picker (the screen asks "What do you want to study?"). The teacher then starts the session.

**How it helps.** The teacher leads the lesson rather than waiting for questions. It explains a point, checks understanding, and offers practice questions.

---

### 1.7 Ask AI overlay (voice teacher)

This is the full-screen voice tutor. It is opened from the AI Teacher buttons, the sparkle button on lecture players, and the AI tab.

**What the student sees.**
- A subject picker to choose the subject.
- A talking orb. Its ripples move with the teacher's voice.
- A lesson board that shows the topic and slides.

**How it talks.** The teacher speaks in an Indian-accented English voice, at a slightly slower pace. It can mix in simple Hindi words where that helps. When the student is done, the teacher offers practice questions instead of asking them to start.

**How it helps.** A student can talk to the teacher hands-free. The slower pace suits students who are still learning a concept. The teacher stays on the current lesson.

---

### 1.8 Questions (practice bank)

**What it is.** Practice questions for the topic, or for the whole chapter. Question types include multiple choice, true/false, integer or numerical answers, and subjective (written) answers.

**How the student uses it.**
1. Open the Questions tab. The questions appear either **One at a time** or **View all**. Switch with the button at the top.
2. For objective questions, pick an option and submit.
3. For subjective questions, type the answer, or upload a photo of a handwritten answer. The photo is read by an AI that extracts the text. The student then reviews the extracted answer and submits.
4. After submission, the screen shows the **correct answer** and an **explanation**.

**Grading.** Objective answers are checked immediately against the answer key. Subjective answers are sent to an AI grader. It compares the answer with the expected answer and gives feedback.

**How it helps.** Practice turns reading into skill. Written answers get feedback on what is missing, which a book alone cannot give. Handwritten answers can be checked without retyping.

---

### 1.9 Solutions

**What it is.** Step-by-step, presentation-ready solutions for important questions.

**How the student uses it.**
1. Open the Solutions tab. Each solution is listed with its question.
2. Open a solution to read the steps and the explanation.
3. Some solutions have a **Watch Presentation** option. This plays the solution as an animated walkthrough. Each solution is marked ready when its presentation is complete.

**How it helps.** A student who got a question wrong can see exactly which step went wrong. The animated version suits visual learners.

---

### 1.10 Assignments

**What it is.** Written or practical tasks set for the subject by the teacher or admin. Each assignment has its own list of questions.

**The states of an assignment.** Each assignment has one state:
- **Pending:** not yet submitted. The student can open and answer it.
- **Graded:** submitted and marked. The student can view the results.

Once an assignment has been submitted, opening it shows the results view, not the answer form.

**How the student uses it.**
1. Open the Assignments tab. Pending assignments appear first.
2. Open one, and answer each question. Answers can be typed, or an image of a handwritten answer can be uploaded. The image is read by an AI, and the text is checked against the question.
3. Submit the assignment.
4. The app grades each question. Correct and incorrect answers are shown, with the score. Results are saved to the student's record.

**How it helps.** Assignments build a habit of finishing work on time. Immediate grading lets the student fix mistakes at once, while the topic is fresh.

---

### 1.11 DPP (Daily Practice Problems)

**What it is.** A short practice set of **5 questions**, chosen at random from the topic's question bank each time.

**How the student uses it.**
1. Open the DPP tab. A landing screen shows the topic and a **Start** button. Past attempts are listed below.
2. Answer the 5 questions. Question types can be multiple choice, true/false, or integer. For integer answers, a numerical box is shown.
3. Press submit. The app grades the set and shows the score.
4. The **Question Review** screen lists each question, the student's answer, and the correct answer.
5. The result is saved, so it appears in Results and in the dashboard DPP counts.

**How it helps.** Five questions a day is a manageable habit. Random selection means the student does not see the same five every time. The DPP streak on the dashboard rewards daily practice.

---

### 1.12 Results

**What it is.** The record of every test and practice result for the subject, including DPP, self tests, and chapter tests.

**How the student uses it.**
1. Open the Results tab. Each entry shows the date, score (for example "3/5 correct"), and the percentage.
2. Entries show one of three states: **graded**, **AI graded** (the AI has marked the subjective part), or **pending** (waiting for grading). A pending entry is marked as waiting and updates when grading is done.
3. Open an entry to review each question, the student's answer, and the correct answer.

**How it helps.** Reviewing wrong answers on the same day is where most learning happens. The results history shows whether the student is improving over time.

---

### 1.13 Doubts

**What it is.** A doubt-clearing chat. The student types a question they do not understand. An AI gives an answer based on the course material.

**How the student uses it.**
1. Open the Doubts tab. Past doubts are listed in a sidebar. Press **New doubt** to start a fresh conversation.
2. Type the doubt, or use the microphone to speak it (where the browser supports speech).
3. The AI answers. Follow-up questions continue the same thread.
4. Use the suggestion chips for common follow-up questions.

**Where the conversations are stored.** Doubt threads are kept in the student's own browser, one set per subject. They are not saved on the server. This means a student who uses a different browser or device will not see the same doubt history.

**How it helps.** A student can clear a small doubt in minutes instead of waiting for a teacher. Keeping a thread per subject means earlier explanations are easy to find.

**What is not in this tab.** There is no automatic handover to a human teacher from this tab. For general questions in the Forum, the Forum says an AI will answer if nobody replies within 10 minutes (see Part 2.5).

---

### 1.14 PYQ's (Previous Year Questions)

**What it is.** Past board and competitive exam questions for the subject, grouped by chapter. The list is paged, so long papers load in parts.

**How the student uses it.**
1. Open the PYQ's tab.
2. Filter by chapter or paper, and scroll through the questions.
3. Images in questions are loaded automatically.

**How it helps.** The student sees what exams actually ask, and which topics appear most often.

---

## Part 2: Other core pages

### 2.1 Dashboard menu

The side menu shows these links to the student: Dashboard, Browse Courses, My Courses, Live Classes, Time Table, My Tests, My Notes, My Rewards, Forum, Blog, Support, Profile, and AI Teacher.

**How it helps.** Every main part of the site is one tap away from any page.

### 2.2 My Courses (`/my-courses`)

**What it is.** A list of every course the student is enrolled in, with progress.

**How the student uses it.** Open a course to go to its Learning page. Progress bars show how much of each course is done.

**How it helps.** The student sees all active courses in one place.

### 2.3 My Tests (`/my-tests`)

**What it is.** Two kinds of tests:
- **Self tests:** tests the student schedules, including Schedule Exam from the Time Table.
- **Auto chapter tests:** tests generated when a chapter is ready. A banner at the top announces them.

**How the student uses it.**
1. Open My Tests. Upcoming tests are listed with their time. A test shows "Not started yet" until it opens.
2. Open a test at its time to take it (the test runs in its own page).
3. After submitting, open the result to see the score and review answers.

**How it helps.** Regular testing reveals weak areas. Tests scheduled in the Time Table appear here at the right time.

### 2.4 My Notes (`/my-notes`)

**What it is.** A folder view of every note in the student's courses.

**How the student uses it.** Go from course, to subject, to chapter, and read the notes for each chapter.

**How it helps.** All notes can be found without opening each lesson.

### 2.5 Forum (`/forum`)

**What it is.** A community space for questions and discussion.

**How it works** (as shown on the Forum page):
- Post a question in the right category (a subject, or General).
- For general questions, if nobody answers within **10 minutes**, the AI answers.
- Upvote helpful answers, and mark an accepted answer.
- Join or create **discussion groups** to talk with peers about a topic. Groups have a chat, and admins can moderate.

**How it helps.** Students learn from each other. Quick replies are common, and the AI fallback means a question is not left unanswered for long.

### 2.6 My Rewards (`/my-rewards`)

**What it is.** The student's badges and achievements. There are five badge levels, each awarded automatically:

| Badge | How it is earned |
|---|---|
| Bronze (Topic) | Completing a topic |
| Silver (Chapter) | Completing every topic in a chapter (each topic has its Bronze badge) |
| Gold | Earning Silver in three or more chapters of a subject |
| Master | Earning Silver in every chapter of a subject |
| Course Complete | Earning Master in every subject of the course |

**How the student uses it.** Open My Rewards to see earned badges, the next badge to aim for, and the certificate for a completed course.

**How it helps.** Badges turn steady progress into visible goals. The course-complete certificate gives the student a record of finishing.

### 2.7 Live Classes (`/live`)

**What it is.** The timetable of live classes for the student's enrolled courses. Live classes are run through BigBlueButton, an online classroom.

**How the student uses it.**
1. Open Live. Today's classes are listed first. Switch to the week view to see the rest of the week.
2. When the class time comes, press **Join** to enter the room.

If there are no classes, the page says "No Classes Today" or "No Classes This Week".

**How it helps.** The student does not miss a live session, and can join from one place.

### 2.8 Support (`/support`)

**What it is.** Help for students. It starts with help articles, and the student can say whether an article helped. If the article does not solve the problem, the student can chat with the Support AI assistant.

**How the student uses it.** Search or browse articles first. If stuck, use **Chat with our AI Assistant**. Login is needed for personal help.

**How it helps.** Most questions are solved from the articles, so the student does not need to wait for a reply.

---

## Part 3: The Time Table (`/timetable`)

### 3.1 What it is

The Time Table is a personal study planner. It turns the course content into dated study sessions, such as "Physics, Kinematics, Mon 6:00 PM, 45 minutes". Each session is tied to a real lecture, so pressing Play starts the right lesson.

### 3.2 Opening the page

Open **Time Table** from the dashboard menu. Choose the course in the **Pick a course** dropdown. Only enrolled courses appear. If the student is not enrolled in any course, the page says so.

### 3.3 The main buttons

- **Create Time Table:** opens the planner wizard and builds a schedule automatically.
- **Schedule Exam:** adds a fixed test to the calendar.

### 3.4 Creating a time table (the wizard)

The wizard has six steps: **Scope, Timeline, Weekdays, Weekend, Check, Review.**

1. **Scope.** Choose what to study:
   - the whole course,
   - one subject,
   - one chapter, or
   - one topic.

   Only topics that have a published lecture are included. So every session has a lecture to play, and chapters with no published topics are skipped.

2. **Timeline.** Choose a start date and a deadline. The deadline defaults to 30 days after today. It must be at least one day after the start. The date is saved as a calendar date, so a date chosen in India is not shifted to the previous day by time zones.

3. **Weekdays.** Set the study windows for Monday to Friday. A window is a start time and end time. Windows can be in the morning, afternoon, or night. Several windows can be added to one day.

4. **Weekend.** Set separate windows for Saturday and Sunday. Leave a day empty for a rest day.

5. **Check.** The planner adds up the lecture time in scope and compares it with the study hours available before the deadline. If the content does not fit, the wizard says so. The student can then extend the deadline or add study hours.

6. **Review.** The student reads the plan summary and confirms it. The plan is then created, and its sessions appear on the page.

**How it helps.** The student does not need to plan by hand. The plan matches the real lectures and the student's free time. Early warning about a tight deadline gives time to adjust.

### 3.5 Study patterns (how sessions are arranged)

Once a plan exists, its order can be changed with three patterns:

- **One subject:** finish one subject before starting the next. Good for deep focus.
- **2 / day:** alternate two subjects each day. Good for variety without too much switching.
- **Mixed:** spread every subject across each study day. Good for long revision.

Changing the pattern rebuilds the upcoming sessions. Before this happens, a confirmation appears, because the current upcoming sessions are replaced.

### 3.6 Plans

Each plan is shown as a card in a strip at the top. The card has:
- a **scope badge** (Course, Subject, Chapter, Topic, or Manual),
- the deadline (for example "From 1 Dec → By 31 Dec 2026"),
- the number of sessions.

Tap a card to show only that plan's sessions. A single plan can be deleted, or all sessions can be cleared with the danger-zone button.

### 3.7 Sessions and the day view

- Sessions are grouped by time (for example, today and upcoming).
- Each session shows its subject, chapter, topic, start time, and duration.
- **Play.** A session linked to a chapter or topic opens that lesson in Learning, with the subject, chapter, and topic already selected and autoplay on.
- **Edit.** Change the title, subject, chapter, topic, date, time, or duration. Several sessions on the same day can be edited together.
- **Status.** Mark a session done or skipped. Done sessions count toward the student's progress.

### 3.8 Scheduling an exam (Schedule Exam)

1. Pick a subject. Optionally pick chapters or topics. If nothing is picked, the test covers the whole subject.
2. Pick the date and start time. Past times are not allowed.
3. Pick the duration (for example 1h, 2h, or 3h), or type one.
4. Confirm. The test appears on the calendar. It opens for the student at the scheduled time, and its reminders are sent (see Part 4).

The system picks the questions. The student does not choose them.

### 3.9 Manual sessions

The student can add sessions by hand, with any title, date, and time. These go into a separate "manual" plan. Manual sessions are not linked to a lecture, so Play is not available for them.

### 3.10 Behind the scenes

- The plan is generated by a server function that uses the course's lecture durations, the deadline, and the study windows.
- Sessions are stored per student. Each student sees only their own plan.
- The planner uses the AI model configured in the admin settings only when AI generation is needed. Otherwise it uses the built-in scheduling rules.

### 3.11 How it helps students

- **No planning effort:** the plan is built from the real lectures and the student's free time.
- **Deadline-aware:** a tight schedule is flagged early.
- **One tap to study:** Play goes straight to the right lecture.
- **Stays up to date:** edit, change the pattern, or rebuild when life changes.
- **Tests in the same place:** mock exams sit next to study sessions.

### 3.12 Tips shown to students

- Study at the same time every day.
- Take a 10-minute break after every 50 minutes of study.
- Keep one day per week for revision only.
- Schedule one mock test every week.
- Review wrong answers on the same day.

> **Note for the team:** the in-app guide ("How to use Time Table") says reminders are sent 1 day and 30 minutes before a test. The server sends test emails 24 hours and 1 hour before, and session emails 15 minutes before. The guide should be updated to match.

---

## Part 4: Reminders

Reminders tell the student when a study session or test is about to start. The website and the mobile app do this differently.

### 4.1 Reminders on the website

| Reminder | What it says | When it is sent | How |
|---|---|---|---|
| Session reminder | "Study reminder: [session] starts in 15 minutes", with a link to the Time Table | 15 minutes before a session that has no reminder channel set | Email |
| Channel reminder | "Time to study [topic]", with an Open button to the lecture | At the session's start time. Sent only if no more than 10 minutes late | Email (only when the feature setting is on) |
| Test reminder | A reminder for a scheduled exam | 24 hours before and 1 hour before the test | Email |
| Class reminder | A reminder for a class in the course timetable | 15 to 17 minutes before the class starts | In-app notice. Push delivery is not connected yet |

### 4.2 How the checks run

These run automatically on the server:

- **Every minute:** the session reminder job finds sessions due now and sends the email.
- **Every 5 minutes:** the test reminder job checks scheduled tests and sends the 24-hour and 1-hour reminders in their time windows.
- **Every minute:** the class reminder job checks for classes starting in about 15 minutes.

Each reminder is marked as sent when it goes out. This means the student does not receive the same reminder twice, even if a check runs again.

### 4.3 Reminders in the mobile app (phone calls and notifications)

The **mobile app** gives reminders as **in-app phone calls and notifications**. For each study session, the student picks how to be reminded:

- **Phone call:** the phone rings like an incoming call with a spoken reminder. The student can answer or decline.
- **Notification:** a normal app notification with the reminder text. Tapping it opens the right lecture.
- **Message:** a notification shaped like a text message.
- **Email:** an email with an Open button, sent by the server.
- **None:** no reminder for that session.

The website itself does not place phone calls. Its reminders are emails and in-app notices. The email option on the server is turned off by a setting (`TIMETABLE_REMINDERS_ENABLED`).

### 4.4 The voice for call reminders

For call reminders, the server prepares the spoken audio **the night before**, for the next day's calls only. It does not make audio for a whole month, because plans change and that would waste effort. The voice is an Indian-English teacher voice. If one voice provider fails, a second provider is used. Identical sentences reuse the same audio file, which keeps the cost low.

### 4.5 What the student sees

- The reminder names the task: "Hey, it's time to study [topic]. Tap to open the app."
- Tapping it opens the right lecture, not just the home page.
- Email reminders have an **Open** button that goes to the same lecture.

### 4.6 How reminders help students

- **Never miss a session:** a 15-minute warning gives time to get ready.
- **Test readiness:** a 24-hour warning gives time to prepare, and a 1-hour warning brings the student back on time.
- **One tap to start:** the link goes straight to the lesson.
- **Control:** the student can turn reminders off for one session.

---

## Part 5: What a student gets when they log in

After login, the student lands on the **Student Dashboard**. It shows a summary of learning so far and the next step to take.

### 5.1 Header and menu

- A header with the student's name and photo.
- The side menu described in Part 2.1.

### 5.2 Overview

Four summary cards:

- **Test Score:** the average score across tests.
- **Overall Progress:** how far through the course the student is.
- **Solved DPPs:** how many daily practice sets were finished.
- **Daily Attendance and DPP Streak:** consecutive days of study or practice.

Below these is **Recent Activity**, the latest classes and actions. If nothing has happened yet, it says so.

### 5.3 Study Plan (three-day strip)

Shows yesterday, today, and tomorrow from the Time Table. Tap a day or session to go straight into the lecture. If nothing is planned, the strip says "No plan scheduled".

### 5.4 Upcoming classes

The next live or scheduled classes, with the date, time, and duration. The student can join from here.

### 5.5 Progress

A breakdown by component: Chapters, Videos, MCQs, Exams, Assignments, and Attendance. There is also a subject-wise progress table. Together they show where the student is strong and where to focus.

### 5.6 Tests

Total tests taken, average score, total questions answered, performance by test type, distribution of tests, and recent tests with a **Review** button for each.

### 5.7 AI Learning

Live classes attended, live class time, live class attendance rate, and AI lecture time. It shows how much real study time the student has put in.

### 5.8 Courses

Each enrolled course with its subjects and chapters. Counts for lectures, DPPs, tests, PYQ, and proficiency are shown for each course.

### 5.9 Attendance calendar and rewards

- A calendar of days studied (present or absent). A streak of consecutive days is counted.
- Badges and achievements in My Rewards, with a certificate when a course is completed.

### 5.10 Notice board

Announcements from the institute or admin. If there are none, "No notices available" is shown.

### 5.11 How logging in adds value

1. **Knows where to start.** The study plan and upcoming classes show today's task on the first screen.
2. **Shows progress honestly.** Scores, streaks, and subject-wise progress make improvement visible.
3. **Keeps the student on track.** Reminders, streaks, and the attendance calendar build a daily habit.
4. **Brings the right help close.** Ask AI and the AI Teacher are one tap away on every lecture.
5. **Rewards effort.** Badges, streaks, and certificates encourage the student to continue.
6. **One place for the whole course.** Lectures, notes, tests, assignments, and live classes are together.

---

## Part 6: Summary and open items

### 6.1 Summary

| Area | Main purpose | Student benefit |
|---|---|---|
| Learning tabs (Classes, Notes, AI, AI Teacher, Questions, Solutions, Assignments, DPP, Results, Doubts, PYQ's) | Learn and practise each topic | A full learning cycle in one place |
| Time Table | Plan dated study sessions to a deadline | A clear daily plan and one-tap study |
| Reminders | Warn before sessions and tests | Never miss a session or test |
| Rewards | Recognise progress | Visible goals and a course certificate |
| Dashboard after login | Show progress and today's task | Knows what to do next and stays motivated |

### 6.2 Open items and things to know

- **AI Teacher page removed.** `/aiteacher` now redirects home. All AI Teacher entry points open the Ask AI overlay.
- **Doubts are stored in the browser.** Threads are not synced to the server, so they do not follow the student to another device.
- **Doubts have no human handover** in this tab.
- **Phone-call and notification reminders are a mobile-app feature.** The website does not place calls.
- **Email reminders are gated.** The channel reminder path only sends when the `TIMETABLE_REMINDERS_ENABLED` setting is on.
- **Class reminder push is not connected.** Class reminders appear as in-app notices only.
- **Time Table guide text is out of date.** It describes test reminders at 1 day and 30 minutes before. The server uses 24 hours and 1 hour.
