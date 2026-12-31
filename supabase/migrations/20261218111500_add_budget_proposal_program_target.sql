alter table public.budget_proposals
  add column if not exists sasaran_program text;
