# StudySprint — Smart Study Planner

StudySprint is a study planner for students, built for the **IAIB 2026 "StudySprint — Smart Study Planner"** problem statement. It logs study sessions, shows which subjects are weak or neglected, tracks progress towards a weekly study-hours target, and can turn any topic or syllabus into a day-by-day revision plan with five practice questions.

It is built as a phone app for iPhone and Android (Expo / React Native), with a small server that only handles the AI plan.

## Links

- Live app: _add the link here_
- Explanation video (2–3 minutes): _add the link here_

## What the problem asks for

Students lose track of how much they study and which subjects they are avoiding. The app must record study sessions, compare them with a weekly goal, and point out what needs attention, with no login and with the data kept on the student's own device.

A study session has four fields: **date**, **subject**, **minutes studied** and **confidence (1 to 5)**. The goal is **study hours per week**. "This week" always means the **last 7 days, including today**.

## The six required features

| # | Feature | How StudySprint does it |
| --- | --- | --- |
| F1 | Add an entry with validation | The **+** button opens the session form. Blank fields, zero or negative minutes, more than 24 hours in a day, impossible dates, future dates and a confidence outside 1–5 are rejected with a message under the field. |
| F2 | Saved history | The **Log** tab lists every session, newest first. Sessions are stored on the device and are still there after closing and reopening the app. No account and no server are involved. |
| F3 | Edit and delete | Tap a session to change or delete it (with Undo). Totals, charts, the progress bar and the alerts update straight away. |
| F4 | Filter or search | The Log has a search box, subject chips and a date range (all time, last 7 days, last 30 days). |
| F5 | Goal and dashboard | The **Week** tab shows total time in the last 7 days against the weekly target, a progress bar, time per subject, a day-by-day bar chart and the weakest subject. The target is set in Settings. |
| F6 | Smart alerts | Messages that change with the data, for example "You haven't studied Science for 3 days. Time to revise it!" (uses dates, disappears once Science is studied again) and "You're 7 hours short of this week's target." (worked out from this week's total). A third alert names the subject with the lowest confidence. |

## Extra: AI revision plan and quiz

On the **Sprint** tab a student pastes a topic or syllabus, chooses how many days they have (1 to 30) and gets:

- a day-by-day revision plan,
- five multiple-choice practice questions,
- an instant explanation after each answer, and a score out of 5.

The study time from a plan can be logged as a session in one tap.

The tracker never asks for a login. Only the AI plan asks for a quick sign-in, so that strangers cannot use up the project's AI allowance.

## How results are calculated

- **This week** — today and the 6 days before it.
- **Weekly total** — the sum of minutes in those 7 days.
- **Progress** — weekly total divided by the weekly target.
- **Weakest subject** — the subject with the lowest average confidence.
- **Neglected subject** — a subject not studied for 3 or more days.
- **Remaining time** — the weekly target minus the weekly total.

These rules live in one file, `expo/lib/study.ts`, and are covered by automated tests in `expo/lib/study.test.ts`.

## Data and privacy

- Study sessions and the weekly target are stored only on the device.
- The app opens with fictional example sessions, which can be cleared in one tap.
- No passwords or secret keys are stored in this repository.

## AI tools used

| Tool | What it was used for |
| --- | --- |
| [Lovable](https://lovable.dev) | AI app builder used to design, write and test the code of this project |
| Lovable AI Gateway (OpenAI model `openai/gpt-6-astra`) | Generates the revision plan, the practice questions and the explanations inside the app |
| Lovable image generation | Created the app icon |

## Built with

- Expo and React Native with Expo Router (phone app)
- NativeWind (Tailwind CSS for React Native) for styling
- React Native Skia for the charts
- AsyncStorage for on-device storage
- TanStack Start and TypeScript for the server
- Lovable Cloud for sign-in and the AI plan

## Project structure

```text
expo/                    The phone app
  app/(tabs)/index.tsx   Week: dashboard, progress, alerts, charts
  app/(tabs)/log.tsx     Log: history, search and filters
  app/(tabs)/sprint.tsx  Sprint: AI revision plan and quiz
  app/session.tsx        Add, edit and delete a session
  app/settings.tsx       Weekly target and account
  lib/study.ts           The tracker's rules (validation, totals, alerts, filters)
  lib/study.test.ts      Tests for those rules
  lib/store.ts           On-device storage
src/                     The server (used only for the AI plan and account)
  routes/api/public/     The operations the phone app calls
  lib/sprint.server.ts   Builds the plan and questions with the AI model
```

## Running it locally

You need [Bun](https://bun.sh).

```sh
git clone <this-repository-url>
cd <repository-name>

# Server
bun install
bun run dev

# Phone app, in a second terminal
cd expo
bun install
bun run dev
```

Run the tests for the tracker's rules:

```sh
cd expo
bun test
```

The AI plan needs the project's Lovable Cloud settings, which are not part of this repository. The tracker works without them.
