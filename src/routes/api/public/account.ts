import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiDelete, apiHandlers } from "@/lib/api-route";

export const Route = createFileRoute("/api/public/account")({
  server: {
    handlers: apiHandlers(
      // Deletes the caller's own account, and only that one: the id comes from the verified token.
      apiDelete({
        name: "deleteAccount",
        summary: "Delete the signed-in user's account",
        output: z.object({ deleted: z.boolean() }),
        handler: async ({ userId }) => {
          const { getIdentity } = await import("@/lib/identity.server");
          await getIdentity().deleteUser(userId);
          return { deleted: true };
        },
      }),
    ),
  },
});
