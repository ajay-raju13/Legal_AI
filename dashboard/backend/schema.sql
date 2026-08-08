create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  original_file_name text,
  stored_file_name text,
  storage_url text,
  document_type text not null,
  department text,
  language text default 'English',
  page_count integer,
  file_size bigint,
  status text not null default 'UPLOADED',
  version text default '1.0',
  upload_date timestamptz default now(),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  effective_date date,
  expiry_date date,
  review_date date,
  risk_score integer,
  compliance_score integer,
  summary text,
  metadata_json jsonb
);

create table if not exists public.clauses (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.documents(id) on delete cascade,
  clause_name text,
  category text,
  clause_text text not null,
  page_number integer,
  risk_level text,
  confidence_score numeric(5,2)
);

create table if not exists public.entities (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.documents(id) on delete cascade,
  entity_type text not null,
  entity_value text not null,
  page_number integer,
  confidence_score numeric(5,2)
);

create table if not exists public.risks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.documents(id) on delete cascade,
  risk_title text not null,
  severity text,
  description text,
  recommendation text,
  page_number integer
);

create table if not exists public.obligations (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.documents(id) on delete cascade,
  party text,
  action text not null,
  deadline text,
  priority text,
  status text default 'Pending',
  page_number integer
);

create table if not exists public.compliance_checks (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.documents(id) on delete cascade,
  rule_name text not null,
  status text not null,
  reason text,
  page_number integer
);

create table if not exists public.summaries (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.documents(id) on delete cascade,
  summary_type text not null,
  summary_text text not null
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.documents(id) on delete cascade,
  notification_type text not null,
  trigger_date text,
  status text default 'Scheduled'
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  document_id uuid references public.documents(id) on delete cascade,
  action text not null,
  timestamp timestamptz default now(),
  details jsonb
);
