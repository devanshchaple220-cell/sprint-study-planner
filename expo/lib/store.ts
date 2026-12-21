import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import { addDays, dayKey, type Session, type SessionFields } from "./study";

// Everything the tracker keeps lives on this phone, under one key.
const KEY = "studysprint.tracker.v1";

type State = { loaded: boolean; sessions: Session[]; goalHours: number };

export const DEFAULT_GOAL_HOURS = 10;

let state: State = { loaded: false, sessions: [], goalHours: DEFAULT_GOAL_HOURS };
const listeners = new Set<() => void>();

function set(next: Partial<State>, persist = true) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
  if (persist) {
    AsyncStorage.setItem(KEY, JSON.stringify({ sessions: state.sessions, goalHours: state.goalHours })).catch(() => {});
  }
}

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

// Example sessions for a first launch: three weeks with gaps, Science left alone for 3 days.
const SAMPLE: [daysAgo: number, subject: string, minutes: number, confidence: number][] = [
  [0, "Maths", 45, 3],
  [1, "English", 30, 4],
  [1, "Maths", 60, 4],
  [2, "History", 40, 3],
  [3, "Science", 50, 2],
  [4, "Maths", 35, 3],
  [6, "English", 45, 4],
  [6, "Science", 30, 2],
  [8, "History", 55, 4],
  [9, "Maths", 40, 3],
  [10, "Science", 45, 3],
  [12, "English", 25, 5],
  [13, "Maths", 70, 2],
  [15, "History", 30, 3],
  [16, "Science", 60, 2],
  [17, "Maths", 45, 3],
  [19, "English", 35, 4],
  [20, "Maths", 50, 3],
];

function sampleSessions(): Session[] {
  const today = dayKey(new Date());
  const now = Date.now();
  return SAMPLE.map(([daysAgo, subject, minutes, confidence], i) => ({
    id: `sample-${i}`,
    date: addDays(today, -daysAgo),
    subject,
    minutes,
    confidence,
    sample: true,
    createdAt: now - i,
  }));
}

let loading: Promise<void> | null = null;

function load(): Promise<void> {
  loading ??= AsyncStorage.getItem(KEY)
    .then((raw) => {
      if (!raw) {
        set({ loaded: true, sessions: sampleSessions() });
        return;
      }
      const saved = JSON.parse(raw) as { sessions?: Session[]; goalHours?: number };
      set(
        {
          loaded: true,
          sessions: Array.isArray(saved.sessions) ? saved.sessions : [],
          goalHours: typeof saved.goalHours === "number" ? saved.goalHours : DEFAULT_GOAL_HOURS,
        },
        false,
      );
    })
    .catch(() => set({ loaded: true }, false));
  return loading;
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  void load();
  return () => {
    listeners.delete(listener);
  };
}

const snapshot = () => state;

/** The tracker's saved sessions and weekly goal; re-renders when either changes. */
export function useTracker(): State {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

export function addSession(fields: SessionFields): Session {
  const session: Session = { ...fields, id: newId(), createdAt: Date.now() };
  set({ sessions: [session, ...state.sessions] });
  return session;
}

export function updateSession(id: string, fields: SessionFields) {
  set({ sessions: state.sessions.map((s) => (s.id === id ? { ...s, ...fields } : s)) });
}

export function removeSession(id: string): Session | undefined {
  const removed = state.sessions.find((s) => s.id === id);
  set({ sessions: state.sessions.filter((s) => s.id !== id) });
  return removed;
}

export function restoreSession(session: Session) {
  if (state.sessions.some((s) => s.id === session.id)) return;
  set({ sessions: [session, ...state.sessions] });
}

export function setGoalHours(goalHours: number) {
  set({ goalHours });
}

/** Removes the example sessions and returns them, so the removal can be undone. */
export function clearSamples(): Session[] {
  const removed = state.sessions.filter((s) => s.sample);
  set({ sessions: state.sessions.filter((s) => !s.sample) });
  return removed;
}

export function restoreSessions(sessions: Session[]) {
  const have = new Set(state.sessions.map((s) => s.id));
  set({ sessions: [...sessions.filter((s) => !have.has(s.id)), ...state.sessions] });
}
