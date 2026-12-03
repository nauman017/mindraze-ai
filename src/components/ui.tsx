import Link from "next/link";
import type { ReactNode } from "react";
import { Atom, Calculator, Code2, FlaskConical, Languages, Leaf } from "lucide-react";
import type { Grade, Subject } from "@/lib/study";

export function PageHeading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="empty"><h3>{title}</h3><p>{children}</p>{action}</div>;
}

export function ProcessingStatus({ children }: { children: ReactNode }) {
  return <p className="processing-status" role="status"><span className="processing-spinner" aria-hidden="true" />{children}</p>;
}

export function WorkspaceLoading() {
  return <main className="center-screen"><div className="workspace-loading">
    <div className="workspace-skeleton" aria-hidden="true"><span /><span /><span /></div>
    <p role="status">Loading workspace…</p>
  </div></main>;
}

export function SubjectIcon({ subject }: { subject: Subject }) {
  const Icon = { Mathematics: Calculator, English: Languages, Physics: Atom, Chemistry: FlaskConical, Biology: Leaf, "Computer Science": Code2 }[subject];
  return <span className="feature-icon subject-icon" data-subject={subject}><Icon size={18} strokeWidth={1.5} aria-hidden /></span>;
}

export function TutorLink({ subject, topic, grade, chapterId, courseId, exercise, solution, examFocus }: { solution?: string; exercise?: boolean; subject: Subject; topic?: string; grade?: Grade; chapterId?: string; courseId?: string; examFocus?: boolean }) {
  const params = new URLSearchParams({ subject });
  if (topic) params.set("topic", topic);
  if (chapterId) params.set("chapter", chapterId);
  if (courseId) params.set("course", courseId);
  if (grade) params.set("grade", grade.slice(6));
  if (exercise) params.set("mode", "exercise");
  if (solution) params.set("solution", solution);
  if (examFocus) params.set("exam", "1");
  return <Link className="button secondary" href={"/tutor?" + params.toString()}>{solution ? "Explain this question" : exercise ? "Get help with a book exercise" : "Ask the tutor"}</Link>;
}
