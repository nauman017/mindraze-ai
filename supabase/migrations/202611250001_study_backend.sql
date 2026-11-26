create table public.study_profiles (
  student_id uuid primary key references auth.users(id) on delete cascade,
  profile jsonb not null,
  updated_at timestamptz not null default now()
);

create table public.study_enrollments (
  student_id uuid not null references auth.users(id) on delete cascade,
  course_id text not null,
  enrolled_at timestamptz not null default now(),
  primary key (student_id, course_id)
);
create table public.study_completions (
  student_id uuid not null,
  course_id text not null,
  chapter_id text not null,
  completed_at timestamptz not null default now(),
  primary key (student_id, course_id, chapter_id),
  foreign key (student_id, course_id) references public.study_enrollments(student_id, course_id) on delete cascade
);

create table public.study_notes (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  subject text not null check (subject in ('Mathematics', 'English', 'Physics', 'Chemistry', 'Biology')),
  pages jsonb not null check (jsonb_array_length(pages) between 1 and 8),
  reviewed boolean not null default false,
  revision integer not null default 0,
  created_at timestamptz not null default now(),
  unique (student_id, id)
);

-- This table keeps originals private and separate from OCR and listing responses.
create table public.study_note_images (
  student_id uuid not null,
  note_id uuid not null,
  page_number smallint not null check (page_number between 1 and 8),
  mime_type text not null check (mime_type in ('image/jpeg', 'image/png')),
  bytes bytea not null check (octet_length(bytes) <= 3670016),
  primary key (note_id, page_number),
  foreign key (student_id, note_id) references public.study_notes(student_id, id) on delete cascade
);

create table public.study_sets (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null,
  note_id uuid not null,
  note_revision integer not null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  foreign key (student_id, note_id) references public.study_notes(student_id, id) on delete cascade
);

create table public.study_attempts (
  student_id uuid not null references auth.users(id) on delete cascade,
  submission_id uuid not null,
  quiz_id text not null,
  grade text not null check (grade in ('Class 9', 'Class 10')),
  subject text not null check (subject in ('Mathematics', 'English', 'Physics', 'Chemistry', 'Biology')),
  topic text not null,
  correct smallint not null check (correct >= 0),
  graded smallint not null check (graded > 0 and correct <= graded),
  responses jsonb not null,
  created_at timestamptz not null default now(),
  primary key (student_id, submission_id)
);
create index study_attempts_topic_recent on public.study_attempts (student_id, grade, subject, topic, created_at desc);
create index study_notes_owner_recent on public.study_notes (student_id, created_at desc);
create index study_sets_note on public.study_sets (note_id);

alter table public.study_sets add unique (student_id, id);
create table public.study_note_attempts (
  student_id uuid not null,
  submission_id uuid not null,
  set_id uuid not null,
  attempt jsonb not null,
  created_at timestamptz not null default now(),
  primary key (student_id, submission_id),
  foreign key (student_id, set_id) references public.study_sets(student_id, id) on delete cascade
);
create index study_note_attempts_set on public.study_note_attempts (set_id);

create table public.study_usage (
  student_id uuid not null references auth.users(id) on delete cascade,
  feature text not null check (feature in ('tutor', 'uploads', 'generation')),
  period date not null,
  used integer not null check (used >= 0),
  primary key (student_id, feature, period)
);

alter table public.study_profiles enable row level security;
alter table public.study_enrollments enable row level security;
alter table public.study_completions enable row level security;
alter table public.study_notes enable row level security;
alter table public.study_note_images enable row level security;
alter table public.study_sets enable row level security;
alter table public.study_attempts enable row level security;
alter table public.study_usage enable row level security;
alter table public.study_note_attempts enable row level security;

-- Access to this schema goes through the authenticated application API.
revoke all on public.study_profiles, public.study_enrollments, public.study_completions, public.study_notes, public.study_note_images, public.study_sets,
  public.study_attempts, public.study_usage, public.study_note_attempts from public, anon, authenticated;
grant select, insert, update, delete on public.study_profiles, public.study_enrollments, public.study_completions, public.study_notes, public.study_note_images,
  public.study_sets, public.study_attempts, public.study_usage, public.study_note_attempts to service_role;

create function public.study_reserve_usage(p_student uuid, p_feature text, p_limit integer)
returns boolean language plpgsql set search_path = '' as $$
begin
  if p_limit < 1 then return false; end if;
  insert into public.study_usage as usage (student_id, feature, period, used)
  values (p_student, p_feature, date_trunc('month', now() at time zone 'UTC')::date, 1)
  on conflict (student_id, feature, period) do update set used = usage.used + 1
  where usage.used < p_limit;
  return found;
end;
$$;

create function public.study_save_note(p_student uuid, p_title text, p_subject text, p_pages jsonb, p_images jsonb)
returns uuid language plpgsql set search_path = '' as $$
declare note_id uuid;
begin
  if jsonb_array_length(p_pages) <> jsonb_array_length(p_images) then raise exception 'page count mismatch'; end if;
  insert into public.study_notes (student_id, title, subject, pages) values (p_student, p_title, p_subject, p_pages)
  returning id into note_id;
  insert into public.study_note_images (student_id, note_id, page_number, mime_type, bytes)
  select p_student, note_id, image.position, image.value->>'mime', decode(image.value->>'base64', 'base64')
  from jsonb_array_elements(p_images) with ordinality as image(value, position);
  return note_id;
end;
$$;

create function public.study_review_note(p_student uuid, p_note uuid, p_revision integer, p_pages jsonb)
returns boolean language plpgsql set search_path = '' as $$
begin
  update public.study_notes set pages = p_pages, reviewed = true, revision = revision + 1
  where id = p_note and student_id = p_student and revision = p_revision;
  if not found then return false; end if;
  delete from public.study_sets where student_id = p_student and note_id = p_note;
  return true;
end;
$$;

create function public.study_save_set(p_student uuid, p_note uuid, p_revision integer, p_id uuid, p_payload jsonb)
returns boolean language plpgsql set search_path = '' as $$
begin
  perform 1 from public.study_notes where id = p_note and student_id = p_student and reviewed and revision = p_revision for update;
  if not found then return false; end if;
  insert into public.study_sets(id, student_id, note_id, note_revision, payload)
  values (p_id, p_student, p_note, p_revision, p_payload);
  return true;
end;
$$;

revoke execute on function public.study_reserve_usage(uuid, text, integer), public.study_save_note(uuid, text, text, jsonb, jsonb),
  public.study_review_note(uuid, uuid, integer, jsonb), public.study_save_set(uuid, uuid, integer, uuid, jsonb) from public, anon, authenticated;
grant execute on function public.study_reserve_usage(uuid, text, integer), public.study_save_note(uuid, text, text, jsonb, jsonb),
  public.study_review_note(uuid, uuid, integer, jsonb), public.study_save_set(uuid, uuid, integer, uuid, jsonb) to service_role;
