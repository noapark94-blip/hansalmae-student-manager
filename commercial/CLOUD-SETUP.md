# Commercial cloud foundation — 2026-12-28

New project: academy-commercial (`nlxfeeglqbxjwizsnacf`), Seoul, organization `cfevonamxvrtijucqlln` (7gunz7). Creation quote: USD 0/month. No paid upgrade.

Applied the two existing commercial migrations, tenant_permissions and academy_workspace. Ten commercial tables plus private staff_invitations enforce RLS. This is the initial tenant foundation, not the complete legacy app schema.

Validation: 39 local tests passed; 16 hosted PostgreSQL permission checks passed using authenticated/anon roles and Supabase auth.uid(). Hosted fixtures were transactionally rolled back, including synthetic auth users. No emails sent. Security advisor reports only INFO rls_enabled_no_policy on private staff_invitations: intentional deny-all direct access, accessed through checked invitation functions. https://supabase.com/docs/guides/database/database-linter?lint=0008_rls_enabled_no_policy

No operations were performed on either existing production project; no existing frontend deployment or environment changed.

Remaining: configure commercial Data API exposure (never commercial_private); verify real Auth/PostgREST onboarding; connect full original UI; migrate tuition, timetable, makeup, messaging and storage features with tenant scoping; create platform operator hub with audited support access; backup/restore and end-to-end validation. No claim of commercial launch readiness.

Hosted isolation smoke SQL is a destructive-test-free transaction ending in ROLLBACK. Run only on this dedicated empty development project, never production.
