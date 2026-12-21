import { createFileRoute } from "@tanstack/react-router";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { Sprint, SprintInput } from "@/lib/api-schemas/sprint";

export const Route = createFileRoute("/api/public/sprint")({
  server: {
    handlers: apiHandlers(
      // Signed-in callers only: each call spends AI usage.
      apiPost({
        name: "createSprint",
        summary: "Day-by-day revision plan and five practice questions for a topic",
        input: SprintInput,
        output: Sprint,
        handler: async ({ input }) => {
          const { buildSprint } = await import("@/lib/sprint.server");
          return buildSprint(input.topic, input.days);
        },
      }),
    ),
  },
});
