-- Keep published IDs stable so enrollments and completed chapters still resolve.
alter table public.study_course_overrides drop constraint study_course_overrides_id_check;
alter table public.study_course_overrides add constraint study_course_overrides_id_check
check (id ~ '^[A-Za-z0-9-]{1,100}$' or id in ('computer science-9', 'computer science-10'));

create table public.study_admin_audit (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null check (action in ('students.list', 'students.read', 'courses.save')),
  target text check (length(target) <= 100),
  created_at timestamptz not null default now()
);

create index study_admin_audit_created_at on public.study_admin_audit (created_at desc);
alter table public.study_admin_audit enable row level security;
revoke all on public.study_admin_audit from public, anon, authenticated, service_role;
grant insert on public.study_admin_audit to service_role;

create function public.study_log_catalog_change()
returns trigger language plpgsql set search_path = '' as $$
begin
  insert into public.study_admin_audit (actor_id, action, target)
  values (new.updated_by, 'courses.save', new.id);
  return new;
end;
$$;

revoke execute on function public.study_log_catalog_change() from public, anon, authenticated;
grant execute on function public.study_log_catalog_change() to service_role;
create trigger study_course_audit after insert or update on public.study_course_overrides
for each row execute function public.study_log_catalog_change();
