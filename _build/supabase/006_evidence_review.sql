-- AIYO v032 (14 Nov 2026): evidence provenance and defensible review labels.
-- STAGED ONLY. Run against a test Supabase project first; back up production and
-- deploy this migration BEFORE deploying the corresponding functions.
-- Existing complaints are deliberately NOT reclassified as corroborated.
alter table public.complaints
  add column if not exists evidence_basis text not null default 'not_assessed',
  add column if not exists evidence_absence_reason text,
  add column if not exists evidence_absence_detail text,
  add column if not exists review_assessment text not null default 'unreviewed',
  add column if not exists review_source_note text;

alter table public.complaints drop constraint if exists complaints_evidence_basis_check;
alter table public.complaints add constraint complaints_evidence_basis_check
  check (evidence_basis in ('not_assessed', 'pending_file_review', 'attachment_submitted', 'statement_only'));

alter table public.complaints drop constraint if exists complaints_absence_reason_check;
alter table public.complaints add constraint complaints_absence_reason_check
  check (evidence_absence_reason is null or evidence_absence_reason in
    ('event_passed','unsafe_or_prohibited','verbal_only','not_photographable',
     'lost_document','identity_concern','other'));

alter table public.complaints drop constraint if exists complaints_absence_detail_check;
alter table public.complaints add constraint complaints_absence_detail_check
  check (evidence_absence_detail is null or char_length(evidence_absence_detail) <= 400);

alter table public.complaints drop constraint if exists complaints_review_assessment_check;
alter table public.complaints add constraint complaints_review_assessment_check
  check (review_assessment in ('unreviewed', 'needs_information', 'limited_support',
    'corroborated', 'contradicted', 'unsafe_to_publish'));

alter table public.complaints drop constraint if exists complaints_review_source_note_check;
alter table public.complaints add constraint complaints_review_source_note_check
  check (review_source_note is null or char_length(review_source_note) <= 2000);

create index if not exists complaints_evidence_triage_idx
  on public.complaints (status, evidence_basis, created_at desc);

-- Service-role-only access; do not expose provenance or raw review material to anon users.
alter table public.complaints enable row level security;
revoke all on public.complaints from anon, authenticated;
notify pgrst, 'reload schema';
