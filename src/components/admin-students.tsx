"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { AdminSubjectScore } from "@/lib/admin-overview";
import { studyRequest } from "@/lib/services";
import { dateLabel, percent, type Course } from "@/lib/study";
import { SubjectAccuracy } from "./admin-overview";
import { QuizScoreChart } from "./study-charts";

type Student = { id: string; name: string; grade: string; email: string; verified: boolean; joined?: string };
type Scores = { subject: string; correct: number; graded: number };
type StudentDetails = { student: Student; progress: { enrollments: string[]; completed: Record<string, string> }; scores: AdminSubjectScore[]; recent: (Scores & { created_at: string })[] };
type Directory = { students: Student[]; hasMore: boolean };

export function AdminStudents({ token, courses }: { token: string; courses: Course[] }) {
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [directoryResponse, setDirectoryResponse] = useState<{ page: number; revision: number; data?: Directory; error?: string } | null>(null);
  const [query, setQuery] = useState("");
  const [selection, setSelection] = useState<{ id: string } | null>(null);
  const report = useRef<HTMLElement>(null);
  const [studentResponse, setStudentResponse] = useState<{ selection: { id: string }; data?: StudentDetails; error?: string } | null>(null);
  const currentDirectory = directoryResponse?.page === page && directoryResponse.revision === revision ? directoryResponse : null;
  const directory = currentDirectory?.data;
  const currentStudent = studentResponse?.selection === selection ? studentResponse : null;
  const details = currentStudent?.data;

  useEffect(() => {
    let active = true;
    void studyRequest<Directory>("admin/students", { page }, token).then(
      (data) => { if (active) setDirectoryResponse({ page, revision, data }); },
      (error: unknown) => { if (active) setDirectoryResponse({ page, revision, error: error instanceof Error ? error.message : "Could not load students." }); },
    );
    return () => { active = false; };
  }, [page, revision, token]);

  useEffect(() => {
    if (!selection) return;
    let active = true;
    void studyRequest<StudentDetails>("admin/student", selection, token).then(
      (data) => { if (active) setStudentResponse({ selection, data }); },
      (error: unknown) => { if (active) setStudentResponse({ selection, error: error instanceof Error ? error.message : "Could not load student progress." }); },
    );
    return () => { active = false; };
  }, [selection, token]);

  const shown = directory?.students.filter((student) => [student.name, student.email, student.grade].join(" ").toLowerCase().includes(query.trim().toLowerCase())) ?? [];

  return <div className="admin-work-columns">
    <section className="panel admin-directory" aria-busy={!currentDirectory}>
      <h2>Student directory</h2>
      <label className="admin-search">Filter this page<input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Name, email or class" /></label>
      {!currentDirectory && <p role="status">Loading student records…</p>}
      {currentDirectory?.error && <><p className="notice error" role="alert">{currentDirectory.error}</p><button type="button" className="button secondary" onClick={() => setRevision(revision + 1)}>Retry</button></>}
      {directory && !shown.length && <p>{query.trim() ? "No students match this filter on this page." : "No student accounts on this page."}</p>}
      {shown.map((student) => <button type="button" className="document-button" key={student.id}
        aria-pressed={selection?.id === student.id} onClick={() => { setSelection({ id: student.id }); report.current?.focus(); }}>
        <span><strong>{student.name}</strong><small>{student.grade} · {student.email}</small></span>
      </button>)}
      <div className="admin-pagination">
        <button type="button" className="icon-button" aria-label="Previous student page" disabled={!currentDirectory || page === 1} onClick={() => setPage(page - 1)}><ChevronLeft size={18} aria-hidden /></button>
        <span>Page {page}</span>
        <button type="button" className="icon-button" aria-label="Next student page" disabled={!directory?.hasMore} onClick={() => setPage(page + 1)}><ChevronRight size={18} aria-hidden /></button>
      </div>
    </section>
    <section ref={report} tabIndex={-1} aria-label="Student progress report" className="panel admin-report admin-student-report" aria-busy={!!selection && !currentStudent}>
      {selection && !currentStudent && <p role="status">Loading student progress…</p>}
      {currentStudent?.error && <><p className="notice error" role="alert">{currentStudent.error}</p><button type="button" className="button secondary" onClick={() => selection && setSelection({ id: selection.id })}>Retry</button></>}
      {details ? <>
        <div className="admin-section-heading"><div><h2>{details.student.name}</h2><p>{details.student.grade} · {details.student.email}</p>{details.student.joined && <p>Joined {dateLabel(details.student.joined)}</p>}</div>
          <span className="status-pill">{details.student.verified ? "Email verified" : "Email pending"}</span></div>
        <section><h3>Course progress</h3>
          {details.progress.enrollments.length ? <ul className="admin-bars">{details.progress.enrollments.map((id) => {
            const course = courses.find((item) => item.id === id);
            const completed = course
              ? course.chapters.filter((chapter) => Object.hasOwn(details.progress.completed, id + "/" + chapter.id)).length
              : Object.keys(details.progress.completed).filter((key) => key.startsWith(id + "/")).length;
            const label = course ? course.subject + " · " + course.grade : "Archived course";
            return <li key={id}><div><strong>{label}</strong><span>{completed}{course ? " / " + course.chapters.length : ""} chapters complete</span></div>
              {!!course?.chapters.length && <><progress max={course.chapters.length} value={completed} aria-label={label + " completion"} /><strong>{percent(completed, course.chapters.length)}%</strong></>}
            </li>;
          })}</ul> : <p className="admin-no-data">No course enrollments yet.</p>}
        </section>
        <section><h3>Recent quiz results</h3><QuizScoreChart key={details.student.id} staff loading={false} attempts={details.recent.map((attempt, index) => ({
          id: String(index), title: attempt.subject, date: attempt.created_at, correct: attempt.correct, graded: attempt.graded,
        }))} /></section>
        <section><h3>Accuracy by subject</h3><p>Based on up to 100 recent graded curriculum quizzes.</p><SubjectAccuracy scores={details.scores} /></section>
      </> : !selection && <><h2>Student progress</h2><p>Choose a student to see their course completion and quiz results.</p></>}
    </section>
  </div>;
}
