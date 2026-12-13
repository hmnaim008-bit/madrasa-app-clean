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
- Auth gate lives in src/components/app/AppShell.tsx; staff pages wrap themselves in AppShell and fetch client-side with React Query because data needs the browser session. Public policy pages do not use AppShell so visitors can open them without signing in.
- All tables allow full access to any signed-in user (staff-only app); no roles yet. Anonymous users may only read the single madrasa_settings identity row directly, so public pages can display current contact details without exposing staff/student records.
- General and Zakat/Lillah funds are separated by transactions.fund_category; a DB trigger rejects expenses that overdraw a fund.
- UI copy is Bengali; label maps and number formatting live in src/lib/madrasa.ts.
- Madrasa name/address/phone/logo live in the single-row madrasa_settings table (id=1); logo is a resized PNG data URL in logo_url to avoid storage permission issues.
- Exam subjects are configured per class in class_subjects; marks entry is a student × subject grid saved with one upsert into exam_results.
- Teacher salary payment goes through the pay_teacher_salary RPC so the general_fund expense and the paid salary row are written atomically.
- Guardian portal has no Supabase account: guardian_portal(phone, admission_no) SECURITY DEFINER RPC returns only that child's data; creds kept in sessionStorage. Tables stay authenticated-only.
- Monthly fee payments set transactions.fee_month/fee_year; due list (dueStudents in src/lib/madrasa.ts) treats a student as paid by those, or by the payment date's month for older rows without them.
