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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Application architecture
- Keep shared air/account/session state in the root ClearAir provider; route changes must not discard session-only threads.
- Use route-derived conversation IDs and in-memory UIMessage parts only; chat messages never enter browser storage or database tables.
- Use authenticated Gateway streaming for assistant replies and authenticated server functions for routine generation; model requests and secrets stay server-side.
- Treat Open-Meteo CAMS as modelled data and its PM-based Indian index as indicative, not official station AQI; preserve clearly labeled deterministic demo fallback on provider failures.
- Persist account preferences, household categories, routines and sustainable actions in owner-scoped RLS tables; community content excludes household information.
- Community records default to private; the share action explicitly opts into public visibility, and public column grants exclude account identifiers.
- Exclude generated SDK declarations and integration-managed modules from lint; regenerate rather than hand-format managed source.
