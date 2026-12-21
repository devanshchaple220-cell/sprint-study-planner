import { describe, expect, test } from "bun:test";

import {
  alerts,
  filterSessions,
  minutesBySubject,
  neglectedSubject,
  validateSession,
  weakestSubject,
  weekMinutes,
  type Session,
} from "./study";

const TODAY = "2026-12-21";
let n = 0;
const s = (date: string, subject: string, minutes: number, confidence = 3): Session => ({
  id: `s${n++}`,
  date,
  subject,
  minutes,
  confidence,
  createdAt: n,
});
const day = (y: number, m: number, d: number) => new Date(y, m - 1, d, 12);

describe("adding a session", () => {
  const draft = { date: day(2026, 12, 21), subject: "Maths", minutes: "45", confidence: 3 };

  test("a complete entry is accepted", () => {
    expect(validateSession(draft, TODAY)).toEqual({
      ok: true,
      value: { date: "2026-12-21", subject: "Maths", minutes: 45, confidence: 3 },
    });
  });

  test("blank fields are rejected", () => {
    const result = validateSession({ ...draft, subject: "   ", minutes: "" }, TODAY);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(Object.keys(result.errors).sort()).toEqual(["minutes", "subject"]);
  });

  test("negative, zero and non-numeric minutes are rejected", () => {
    for (const minutes of ["-10", "0", "abc", "12.5"]) {
      expect(validateSession({ ...draft, minutes }, TODAY).ok).toBe(false);
    }
  });

  test("impossible dates are rejected", () => {
    expect(validateSession({ ...draft, date: day(2026, 12, 22) }, TODAY).ok).toBe(false);
    expect(validateSession({ ...draft, date: new Date("not a date") }, TODAY).ok).toBe(false);
  });

  test("confidence must be 1 to 5", () => {
    expect(validateSession({ ...draft, confidence: 0 }, TODAY).ok).toBe(false);
    expect(validateSession({ ...draft, confidence: 6 }, TODAY).ok).toBe(false);
  });
});

describe("this week", () => {
  test("is the last 7 days: today and the 6 days before it", () => {
    const sessions = [s("2026-12-21", "Maths", 30), s("2026-12-15", "Maths", 60), s("2026-12-14", "Maths", 500)];
    expect(weekMinutes(sessions, TODAY)).toBe(90);
  });

  test("study time is totalled per subject", () => {
    const sessions = [s("2026-12-21", "Maths", 30), s("2026-12-20", "maths", 15), s("2026-12-19", "Science", 40)];
    expect(minutesBySubject(sessions, TODAY)).toEqual([
      { subject: "Maths", minutes: 45 },
      { subject: "Science", minutes: 40 },
    ]);
  });
});

test("the weakest subject has the lowest recorded confidence", () => {
  const sessions = [s("2026-12-21", "Maths", 30, 4), s("2026-12-20", "Science", 30, 2), s("2026-12-19", "Science", 30, 3)];
  expect(weakestSubject(sessions)).toEqual({ subject: "Science", confidence: 2.5 });
});

describe("alerts", () => {
  test("a subject not studied for 3 days is called out, and a recent session clears it", () => {
    const sessions = [s("2026-12-21", "Maths", 30), s("2026-12-18", "Science", 30)];
    expect(neglectedSubject(sessions, TODAY)).toEqual({ subject: "Science", days: 3 });
    expect(alerts(sessions, 10, TODAY)[0]?.text).toBe("You haven't studied Science for 3 days. Time to revise it!");
    expect(neglectedSubject([...sessions, s("2026-12-21", "Science", 20)], TODAY)).toBeNull();
  });

  test("the shortfall is the weekly target minus this week's total", () => {
    const sessions = [s("2026-12-21", "Maths", 180)];
    const target = alerts(sessions, 10, TODAY).find((a) => a.id === "target");
    expect(target?.text).toBe("You're 7 hours short of this week's target.");
  });

  test("the shortfall message goes once the target is met", () => {
    const target = alerts([s("2026-12-21", "Maths", 600)], 10, TODAY).find((a) => a.id === "target");
    expect(target?.text).toBe("Target reached: 10 h of 10 h this week.");
  });
});

test("history is newest first and filters by subject, date range and search", () => {
  const sessions = [s("2026-12-10", "Maths", 30), s("2026-12-21", "Science", 20), s("2026-12-19", "Maths", 45)];
  const all = filterSessions(sessions, { query: "", subject: null, range: "all" }, TODAY);
  expect(all.map((x) => x.date)).toEqual(["2026-12-21", "2026-12-19", "2026-12-10"]);
  expect(filterSessions(sessions, { query: "", subject: "Maths", range: "7" }, TODAY).map((x) => x.date)).toEqual(["2026-12-19"]);
  expect(filterSessions(sessions, { query: "sci", subject: null, range: "all" }, TODAY).map((x) => x.subject)).toEqual(["Science"]);
});
