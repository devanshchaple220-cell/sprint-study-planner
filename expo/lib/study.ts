// The study tracker's rules. Pure functions: no React Native imports, so `bun test` can run them.

export type Session = {
  id: string;
  /** Local calendar day, YYYY-MM-DD. */
  date: string;
  subject: string;
  minutes: number;
  /** 1 (shaky) to 5 (solid). */
  confidence: number;
  /** An example entry the app shipped with, not the person's own. */
  sample?: boolean;
  createdAt: number;
};

export type SessionDraft = { date: Date; subject: string; minutes: string; confidence: number };
export type SessionFields = Pick<Session, "date" | "subject" | "minutes" | "confidence">;
export type SessionErrors = Partial<Record<keyof SessionFields, string>>;

export const MAX_MINUTES = 24 * 60;
/** Days without a session before a subject is called out. */
export const NEGLECT_DAYS = 3;

const two = (n: number) => String(n).padStart(2, "0");

export function dayKey(date: Date): string {
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
}

/** Noon on that local day, so adding days never crosses a daylight-saving edge. */
export function parseDay(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1, 12);
}

export function addDays(key: string, days: number): string {
  const date = parseDay(key);
  date.setDate(date.getDate() + days);
  return dayKey(date);
}

/** Whole days from `from` to `to`; negative when `from` is later. */
export function daysBetween(from: string, to: string): number {
  return Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / 86_400_000);
}

export function cleanSubject(text: string): string {
  return text.trim().replace(/\s+/g, " ");
}

const subjectKey = (subject: string) => cleanSubject(subject).toLowerCase();

/** Reads what people type for minutes: "45", " 45 ", "45 min", "45m". Anything else is not a number. */
export function parseMinutes(text: string): number | null {
  const match = /^\s*(-?\d+(?:[.,]\d+)?)\s*(?:m|min|mins|minutes)?\s*$/i.exec(text);
  if (!match?.[1]) return null;
  return Number(match[1].replace(",", "."));
}

/** Checks a new or edited session. Blank fields, minutes that are not a positive whole number, and days that have not happened yet are refused. */
export function validateSession(
  draft: SessionDraft,
  today: string,
): { ok: true; value: SessionFields } | { ok: false; errors: SessionErrors } {
  const errors: SessionErrors = {};
  const subject = cleanSubject(draft.subject);
  if (!subject) errors.subject = "Add a subject.";
  else if (subject.length > 40) errors.subject = "Keep the subject under 40 letters.";

  const minutes = draft.minutes.trim() ? parseMinutes(draft.minutes) : null;
  if (!draft.minutes.trim()) errors.minutes = "Add how many minutes you studied.";
  else if (minutes === null) errors.minutes = "Minutes must be a number, like 45.";
  else if (minutes <= 0) errors.minutes = "Minutes must be more than zero.";
  else if (!Number.isInteger(minutes)) errors.minutes = "Use whole minutes, like 45.";
  else if (minutes > MAX_MINUTES) errors.minutes = "A day only has 1,440 minutes.";

  let date = "";
  if (Number.isNaN(draft.date.getTime())) errors.date = "Pick a real date.";
  else {
    date = dayKey(draft.date);
    if (daysBetween(date, today) < 0) errors.date = "This date hasn't happened yet.";
    else if (draft.date.getFullYear() < 2000) errors.date = "Pick a date after the year 2000.";
  }

  if (!Number.isInteger(draft.confidence) || draft.confidence < 1 || draft.confidence > 5) {
    errors.confidence = "Rate your confidence from 1 to 5.";
  }

  if (Object.keys(errors).length > 0 || minutes === null) return { ok: false, errors };
  return { ok: true, value: { date, subject, minutes, confidence: draft.confidence } };
}

/** "This week" is the last 7 days: today and the 6 days before it. */
export function inThisWeek(session: Session, today: string): boolean {
  const age = daysBetween(session.date, today);
  return age >= 0 && age <= 6;
}

export function weekMinutes(sessions: readonly Session[], today: string): number {
  return sessions.filter((s) => inThisWeek(s, today)).reduce((sum, s) => sum + s.minutes, 0);
}

/** Minutes per subject over this week, most studied first. */
export function minutesBySubject(sessions: readonly Session[], today: string): { subject: string; minutes: number }[] {
  const totals = new Map<string, { subject: string; minutes: number }>();
  for (const s of sessions) {
    if (!inThisWeek(s, today)) continue;
    const key = subjectKey(s.subject);
    const entry = totals.get(key) ?? { subject: cleanSubject(s.subject), minutes: 0 };
    entry.minutes += s.minutes;
    totals.set(key, entry);
  }
  return [...totals.values()].sort((a, b) => b.minutes - a.minutes || a.subject.localeCompare(b.subject));
}

/** Minutes for each of the 7 days of this week, oldest first. */
export function minutesByDay(sessions: readonly Session[], today: string): { date: string; minutes: number }[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    return { date, minutes: sessions.filter((s) => s.date === date).reduce((sum, s) => sum + s.minutes, 0) };
  });
}

/** Every subject ever logged, most recently studied first. */
export function subjects(sessions: readonly Session[]): string[] {
  const seen = new Map<string, { subject: string; last: string }>();
  for (const s of sessions) {
    const key = subjectKey(s.subject);
    const entry = seen.get(key);
    if (!entry || s.date > entry.last) seen.set(key, { subject: cleanSubject(s.subject), last: s.date });
  }
  return [...seen.values()].sort((a, b) => b.last.localeCompare(a.last) || a.subject.localeCompare(b.subject)).map((e) => e.subject);
}

/** The subject with the lowest average recorded confidence. */
export function weakestSubject(sessions: readonly Session[]): { subject: string; confidence: number } | null {
  const totals = new Map<string, { subject: string; sum: number; count: number }>();
  for (const s of sessions) {
    const key = subjectKey(s.subject);
    const entry = totals.get(key) ?? { subject: cleanSubject(s.subject), sum: 0, count: 0 };
    entry.sum += s.confidence;
    entry.count += 1;
    totals.set(key, entry);
  }
  let weakest: { subject: string; confidence: number } | null = null;
  for (const { subject, sum, count } of totals.values()) {
    const confidence = sum / count;
    if (!weakest || confidence < weakest.confidence) weakest = { subject, confidence };
  }
  return weakest;
}

/** The subject left alone the longest, once that is at least 3 days. */
export function neglectedSubject(sessions: readonly Session[], today: string): { subject: string; days: number } | null {
  const last = new Map<string, { subject: string; date: string }>();
  for (const s of sessions) {
    if (daysBetween(s.date, today) < 0) continue;
    const key = subjectKey(s.subject);
    const entry = last.get(key);
    if (!entry || s.date > entry.date) last.set(key, { subject: cleanSubject(s.subject), date: s.date });
  }
  let neglected: { subject: string; days: number } | null = null;
  for (const { subject, date } of last.values()) {
    const days = daysBetween(date, today);
    if (days >= NEGLECT_DAYS && (!neglected || days > neglected.days)) neglected = { subject, days };
  }
  return neglected;
}

/** "5 h 35 m", "45 m", "7 h". */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} m`;
  return m === 0 ? `${h} h` : `${h} h ${m} m`;
}

/** "7 hours", "4 hours 25 minutes", "1 minute". */
export function formatDurationLong(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  const hours = h === 0 ? "" : `${h} ${h === 1 ? "hour" : "hours"}`;
  const mins = m === 0 ? "" : `${m} ${m === 1 ? "minute" : "minutes"}`;
  return [hours, mins].filter(Boolean).join(" ") || "0 minutes";
}

export type Alert = { id: "neglected" | "target" | "weakest"; symbol: "clock" | "flag" | "checkmark.circle" | "exclamationmark.triangle"; text: string };

/** The messages on the week screen. They are worked out from the sessions each time, so they change with the data. */
export function alerts(sessions: readonly Session[], goalHours: number, today: string): Alert[] {
  const list: Alert[] = [];
  const neglected = neglectedSubject(sessions, today);
  if (neglected) {
    list.push({
      id: "neglected",
      symbol: "clock",
      text: `You haven't studied ${neglected.subject} for ${neglected.days} days. Time to revise it!`,
    });
  }
  const done = weekMinutes(sessions, today);
  const short = Math.round(goalHours * 60) - done;
  list.push(
    short > 0
      ? { id: "target", symbol: "flag", text: `You're ${formatDurationLong(short)} short of this week's target.` }
      : { id: "target", symbol: "checkmark.circle", text: `Target reached: ${formatDuration(done)} of ${goalHours} h this week.` },
  );
  const weakest = weakestSubject(sessions);
  if (weakest) {
    list.push({
      id: "weakest",
      symbol: "exclamationmark.triangle",
      text: `${weakest.subject} is your weakest subject, at ${weakest.confidence.toFixed(1)} out of 5 confidence.`,
    });
  }
  return list;
}

export type SessionFilter = { query: string; subject: string | null; range: "all" | "7" | "30" };

export function sortNewest(sessions: readonly Session[]): Session[] {
  return [...sessions].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);
}

/** History for the log: newest first, narrowed by search text, subject and how far back to look. */
export function filterSessions(sessions: readonly Session[], filter: SessionFilter, today: string): Session[] {
  const query = filter.query.trim().toLowerCase();
  const maxAge = filter.range === "all" ? Infinity : Number(filter.range) - 1;
  return sortNewest(sessions).filter((s) => {
    if (filter.subject && subjectKey(s.subject) !== subjectKey(filter.subject)) return false;
    const age = daysBetween(s.date, today);
    if (age > maxAge) return false;
    if (!query) return true;
    return s.subject.toLowerCase().includes(query) || s.date.includes(query) || formatDay(s.date).toLowerCase().includes(query);
  });
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const WEEKDAYS_LONG = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

export function weekdayShort(key: string): string {
  return WEEKDAYS[parseDay(key).getDay()] ?? "";
}

export function weekdayLong(key: string): string {
  return WEEKDAYS_LONG[parseDay(key).getDay()] ?? "";
}

/** "Mon 21 Dec". */
export function formatDay(key: string): string {
  const date = parseDay(key);
  return `${weekdayShort(key)} ${date.getDate()} ${MONTHS[date.getMonth()] ?? ""}`;
}

/** "15 – 21 Dec" or "28 Nov – 4 Dec". */
export function formatWeekRange(today: string): string {
  const start = parseDay(addDays(today, -6));
  const end = parseDay(today);
  const endText = `${end.getDate()} ${MONTHS[end.getMonth()] ?? ""}`;
  if (start.getMonth() === end.getMonth()) return `${start.getDate()} – ${endText}`;
  return `${start.getDate()} ${MONTHS[start.getMonth()] ?? ""} – ${endText}`;
}
