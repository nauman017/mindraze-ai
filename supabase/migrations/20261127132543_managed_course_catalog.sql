create table public.study_course_overrides (
  id text primary key check (id ~ '^[A-Za-z0-9-]{1,100}$'),
  course jsonb not null check (
    jsonb_typeof(course) = 'object'
    and course ?& array['id', 'grade', 'subject', 'status', 'chapters']
    and course->>'id' = id
    and course->>'grade' in ('Class 9', 'Class 10')
    and course->>'status' in ('draft', 'published', 'archived')
    and jsonb_typeof(course->'chapters') = 'array'
  ),
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);

create unique index study_course_overrides_published_subject_grade
on public.study_course_overrides ((course->>'subject'), (course->>'grade'))
where course->>'status' = 'published';

alter table public.study_course_overrides enable row level security;
revoke all on public.study_course_overrides from public, anon, authenticated;
grant select, insert, update on public.study_course_overrides to service_role;
