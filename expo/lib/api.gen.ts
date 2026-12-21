// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

export interface CreateSprintInput {
  topic: string;
  days: number;
}
export interface CreateSprintOutput {
  title: string;
  days: {
    day: number;
    focus: string;
    tasks: string[];
  }[];
  questions: {
    question: string;
    options: string[];
    answerIndex: number;
    explanation: string;
  }[];
}
/** Day-by-day revision plan and five practice questions for a topic */
export function createSprint(input: CreateSprintInput): Promise<CreateSprintOutput> {
  return api.post<CreateSprintOutput>(`/api/public/sprint`, input);
}

export interface DeleteAccountOutput {
  deleted: boolean;
}
/** Delete the signed-in user's account */
export function deleteAccount(): Promise<DeleteAccountOutput> {
  return api.delete<DeleteAccountOutput>(`/api/public/account`);
}
