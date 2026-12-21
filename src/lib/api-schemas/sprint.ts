import { z } from "zod/v4";

// What the phone sends: the pasted topic or syllabus and how many days are left to study.
export const SprintInput = z.object({
  topic: z.string().trim().min(3, "Topic is too short").max(4000, "Topic is too long"),
  days: z.number().int().min(1).max(30),
});

export const SprintDay = z.object({
  day: z.number().int(),
  focus: z.string(),
  tasks: z.array(z.string()),
});

export const SprintQuestion = z.object({
  question: z.string(),
  options: z.array(z.string()),
  answerIndex: z.number().int(),
  explanation: z.string(),
});

export const Sprint = z.object({
  title: z.string(),
  days: z.array(SprintDay),
  questions: z.array(SprintQuestion),
});

export type SprintData = z.infer<typeof Sprint>;

export const QUESTION_COUNT = 5;
export const OPTION_COUNT = 4;

/** Whether a generated sprint has one entry per day and five four-option questions with a valid answer. */
export function isCompleteSprint(sprint: SprintData, days: number): boolean {
  if (sprint.days.length !== days) return false;
  if (sprint.questions.length !== QUESTION_COUNT) return false;
  return sprint.questions.every(
    (q) => q.options.length === OPTION_COUNT && q.answerIndex >= 0 && q.answerIndex < OPTION_COUNT,
  );
}
