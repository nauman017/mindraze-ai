"use client";

import { useState } from "react";
import { studyRequest } from "@/lib/services";
import { dateLabel, percent, type Course } from "@/lib/study";

type Student = { id: string; name: string; grade: string; email: string; verified: boolean; joined?: string };
type Scores = { subject: string; correct: number; graded: number };
type StudentDetails = { student: Student; progress: { enrollments: string[]; completed: Record<string, string> }; scores: Scores[]; recent: (Scores & { created_at: string })[] };

export function AdminStudents({ token, courses }: { token: string; courses: Course[] }) {
  const [directory, setDirectory] = useState<{ students: Student[]; hasMore: boolean } | null>(null);
  const [page, setPage] = useState(1);
  const [details, setDetails] = useState<StudentDetails | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function load(pageNumber: number) {
    setPending(true);
    setError("");
    setDetails(null);
    try {
      setDirectory(await studyRequest("admin/students", { page: pageNumber }, token));
      setPage(pageNumber);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not load students.");
    } finally { setPending(false); }
  }

  async function open(id: string) {
    setPending(true);
    setDetails(null);
    setError("");
    try {
      setDetails(await studyRequest("admin/student", { id }, token));
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not load student progress.");
    } finally { setPending(false); }
  }

  return <div className="notes-layout">
    <section className="panel">
      <h2>Students</h2>
      {error && <p className="notice error" role="alert">{error}</p>}
      {!directory ? <button className="button primary" disabled={pending} onClick={() => void load(1)}>Load students</button> : <>
        {directory.students.length === 0 && <p>No student accounts on this page.</p>}
        {directory.students.map((student) => <button className="document-button" key={student.id} disabled={pending}
          aria-pressed={details?.student.id === student.id} onClick={() => void open(student.id)}>
          <span><strong>{student.name}</strong><small>{student.grade} · {student.email}</small></span>
        </button>)}
        <div className="actions"><button className="button secondary" disabled={pending || page === 1} onClick={() => void load(page - 1)}>Previous</button>
          <span>Page {page}</span><button className="button secondary" disabled={pending || !directory.hasMore} onClick={() => void load(page + 1)}>Next</button></div>
      </>}
      {pending && <p role="status">Loading student records…</p>}
    </section>
    <section className="panel">
      {details ? <>
        <h2>{details.student.name}</h2>
        <p>{details.student.grade} · {details.student.email} · {details.student.verified ? "Email verified" : "Email pending"}</p>
        {details.student.joined && <p>Joined {dateLabel(details.student.joined)}</p>}
        <h3>Course progress</h3>
        {details.progress.enrollments.length ? <ul className="history-list">{details.progress.enrollments.map((id) => {
          const course = courses.find((item) => item.id === id);
          const completed = Object.keys(details.progress.completed).filter((key) => key.startsWith(id + "/")).length;
          return <li key={id}><strong>{course ? course.subject + " · " + course.grade : "Archived course"}</strong>
            <span>{completed}{course ? " / " + course.chapters.length : ""} chapters complete</span></li>;
        })}</ul> : <p>No course enrollments.</p>}
        <h3>Accuracy by subject</h3>
        {details.scores.length ? <><p>Based on the latest 100 graded curriculum quiz attempts.</p>
          <ul className="history-list">{details.scores.map(({ subject, correct, graded }) => <li key={subject}>
            <label>{subject} · {percent(correct, graded)}% <progress max={100} value={percent(correct, graded)} /></label>
          </li>)}</ul></> : <p>No graded curriculum quizzes yet.</p>}
        {!!details.recent.length && <><h3>Recent quiz results</h3><ul className="history-list">{details.recent.map((attempt, i) =>
          <li key={attempt.created_at + i}><strong>{attempt.subject}</strong><span>{dateLabel(attempt.created_at)} · {attempt.correct}/{attempt.graded} correct</span></li>)}</ul></>}
      </> : <><h2>Student progress</h2><p>Choose a student to view account details, enrollments, and quiz performance.</p></>}
    </section>
  </div>;
}
