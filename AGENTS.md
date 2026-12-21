<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- The product is the phone app in `expo/`; the web app at the root is only its backend and gets no pages of its own. Why: the editor previews the phone app only while the web app has no pages.
- The study tracker (sessions, weekly target) is stored on the phone only, in `expo/lib/store.ts` over AsyncStorage, with no server tables. Why: the tracker must work with no account and no server.
- Tracker rules (validation, totals, alerts, filters) are pure functions in `expo/lib/study.ts`, tested with `bun test` from `expo/`. Why: screens stay thin and the rules stay checkable.
- The phone reaches the server only through operations declared under `src/routes/api/public/` and called from the generated `expo/lib/api.gen.ts`; run `bun run gen:api` after changing one. Why: installed builds depend on that contract.
- Any operation that spends AI usage requires a signed-in caller (never `public: true`). Why: the route's address ships in every app build.
- Model calls go through `@lovable.dev/ai-gateway` in a `*.server.ts` module, streamed to the end on the server. Why: keys stay server-side and long generations do not time out.
