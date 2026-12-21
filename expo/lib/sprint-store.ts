import AsyncStorage from "@react-native-async-storage/async-storage";
import { useSyncExternalStore } from "react";

import type { CreateSprintOutput } from "./api.gen";

// The last plan and where the quiz stands, kept on the phone so leaving the screen loses nothing.
const KEY = "studysprint.sprint.v1";

export type SprintState = {
  loaded: boolean;
  topic: string;
  days: number;
  sprint: CreateSprintOutput | null;
  /** The option picked for each question, by question index. */
  answers: Record<number, number>;
};

let state: SprintState = { loaded: false, topic: "", days: 7, sprint: null, answers: {} };
const listeners = new Set<() => void>();

function set(next: Partial<SprintState>, persist = true) {
  state = { ...state, ...next };
  for (const listener of listeners) listener();
  if (persist) {
    const { loaded: _loaded, ...saved } = state;
    AsyncStorage.setItem(KEY, JSON.stringify(saved)).catch(() => {});
  }
}

let loading: Promise<void> | null = null;

function load(): Promise<void> {
  loading ??= AsyncStorage.getItem(KEY)
    .then((raw) => {
      const saved = raw ? (JSON.parse(raw) as Partial<SprintState>) : {};
      set({ ...saved, loaded: true }, false);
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

export function useSprint(): SprintState {
  return useSyncExternalStore(subscribe, snapshot, snapshot);
}

export const setSprintTopic = (topic: string) => set({ topic });
export const setSprintDays = (days: number) => set({ days });
export const saveSprint = (sprint: CreateSprintOutput) => set({ sprint, answers: {} });
export const answerQuestion = (question: number, option: number) => set({ answers: { ...state.answers, [question]: option } });
export const clearSprint = () => set({ sprint: null, answers: {}, topic: "" });
