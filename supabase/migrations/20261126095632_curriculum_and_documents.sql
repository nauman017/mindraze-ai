create table public.study_note_documents (
  student_id uuid not null,
  note_id uuid primary key,
  mime_type text not null check (mime_type in ('application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')),
  bytes bytea not null check (octet_length(bytes) <= 3670016),
  foreign key (student_id, note_id) references public.study_notes(student_id, id) on delete cascade
);
alter table public.study_note_documents enable row level security;
revoke all on public.study_note_documents from public, anon, authenticated;
grant select, insert, update, delete on public.study_note_documents to service_role;

create function public.study_save_document(p_student uuid, p_title text, p_subject text, p_pages jsonb, p_mime text, p_data text)
returns uuid language plpgsql set search_path = '' as $$
declare note_id uuid;
begin
  insert into public.study_notes(student_id,title,subject,pages) values (p_student,p_title,p_subject,p_pages) returning id into note_id;
  insert into public.study_note_documents(student_id,note_id,mime_type,bytes) values (p_student,note_id,p_mime,decode(p_data,'base64'));
  return note_id;
end;
$$;
revoke execute on function public.study_save_document(uuid,text,text,jsonb,text,text) from public, anon, authenticated;
grant execute on function public.study_save_document(uuid,text,text,jsonb,text,text) to service_role;

create table public.countries (id uuid primary key default gen_random_uuid(), name text not null unique, code text unique);
create table public.education_boards (id uuid primary key default gen_random_uuid(), country_id uuid references public.countries(id), name text not null, jurisdiction text, unique(country_id,name));
create table public.education_levels (id uuid primary key default gen_random_uuid(), name text not null unique);
create table public.grades (id uuid primary key default gen_random_uuid(), level_id uuid not null references public.education_levels(id), name text not null, unique(level_id,name));
create table public.subjects (id uuid primary key default gen_random_uuid(), name text not null unique);
create table public.curriculum_sources (id uuid primary key default gen_random_uuid(), title text not null, url text not null, publisher text, published_on date, rights text);
create table public.curriculum_versions (
  id uuid primary key default gen_random_uuid(), board_id uuid not null references public.education_boards(id),
  grade_id uuid not null references public.grades(id), subject_id uuid not null references public.subjects(id),
  academic_year text not null, version text not null, language text not null default 'English',
  source_id uuid references public.curriculum_sources(id), status text not null default 'draft' check(status in ('draft','published','archived')),
  unique(board_id,grade_id,subject_id,academic_year,version,language)
);
create table public.chapters (id uuid primary key default gen_random_uuid(), curriculum_id uuid not null references public.curriculum_versions(id) on delete cascade, title text not null, position integer not null, unique(curriculum_id,position));
create table public.topics (id uuid primary key default gen_random_uuid(), chapter_id uuid not null references public.chapters(id) on delete cascade, title text not null, position integer not null, unique(chapter_id,position));
create table public.subtopics (id uuid primary key default gen_random_uuid(), topic_id uuid not null references public.topics(id) on delete cascade, title text not null, position integer not null, unique(topic_id,position));
create table public.learning_objectives (id uuid primary key default gen_random_uuid(), topic_id uuid not null references public.topics(id) on delete cascade, subtopic_id uuid references public.subtopics(id) on delete cascade, description text not null, source_id uuid references public.curriculum_sources(id));
create index curriculum_versions_lookup on public.curriculum_versions(board_id,grade_id,subject_id,academic_year,status);
create index curriculum_chapter_lookup on public.chapters(curriculum_id,position);
create index curriculum_topic_lookup on public.topics(chapter_id,position);
create index curriculum_subtopic_lookup on public.subtopics(topic_id,position);
create index curriculum_objective_lookup on public.learning_objectives(topic_id);
alter table public.countries enable row level security;
alter table public.education_boards enable row level security;
alter table public.education_levels enable row level security;
alter table public.grades enable row level security;
alter table public.subjects enable row level security;
alter table public.curriculum_sources enable row level security;
alter table public.curriculum_versions enable row level security;
alter table public.chapters enable row level security;
alter table public.topics enable row level security;
alter table public.subtopics enable row level security;
alter table public.learning_objectives enable row level security;
revoke all on public.countries,public.education_boards,public.education_levels,public.grades,public.subjects,public.curriculum_sources,public.curriculum_versions,public.chapters,public.topics,public.subtopics,public.learning_objectives from public,anon,authenticated;
grant select,insert,update,delete on public.countries,public.education_boards,public.education_levels,public.grades,public.subjects,public.curriculum_sources,public.curriculum_versions,public.chapters,public.topics,public.subtopics,public.learning_objectives to service_role;
