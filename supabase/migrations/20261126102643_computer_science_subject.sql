alter table public.study_notes drop constraint if exists study_notes_subject_check;
alter table public.study_notes add constraint study_notes_subject_check check (subject in ('Mathematics', 'English', 'Physics', 'Chemistry', 'Biology', 'Computer Science'));
alter table public.study_attempts drop constraint if exists study_attempts_subject_check;
alter table public.study_attempts add constraint study_attempts_subject_check check (subject in ('Mathematics', 'English', 'Physics', 'Chemistry', 'Biology', 'Computer Science'));
insert into public.subjects(name) values ('Computer Science') on conflict (name) do nothing;
