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

## Project rules
- Keep the public home at `/` and the owner form at `/owner` under the managed `_authenticated` layout; a named child prevents the empty pathless layout from colliding with the home route.
- Mount the single AuthProvider inside the root QueryClientProvider so sign-in state hydrates and redirects can complete.
- Listings live as static data in `src/data/houses.ts`; filtering logic (`filterHouses`) is pure and covered by `src/data/houses.test.ts` — keeps listings editable without a database.
- Booking requests: rules live in `src/data/booking.ts` (shared by form and server, tested), the `submitBookingRequest` server fn re-checks them and inserts into `booking_requests` via the publishable client under an insert-only anon policy — visitors can never read requests back.
- Optional weekend rates flow through listing data; date-based pricing and its breakdown live in `src/data/booking.ts` and are shared by the UI and server to prevent mismatched totals.
- Catalog filters are stored in URL search params parsed by `src/data/catalog-search.ts`, so filtered views are shareable links.
- Maps use Google Maps JS via the Lovable-managed connector, loaded once by `src/lib/google-maps.ts` and rendered only inside `<ClientOnly>`.
- Vite `optimizeDeps.include` lists the UI packages the app imports (radix, lucide, cva); add new ones there so mid-session re-optimization never serves a duplicate React.
- AI house matching (`/podbor`): the `matchHouses` server fn calls Lovable AI Gateway (Responses API, streamed, structured output) from `src/lib/ai/house-match.server.ts`, loaded inside the handler; the model only sees the static catalog, and `normalizeMatches` in `src/data/house-match.ts` (tested) drops any house id not in the catalog — so guests are never shown invented houses.
