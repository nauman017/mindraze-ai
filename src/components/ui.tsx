import Link from "next/link";
import type { ReactNode } from "react";
import { Atom, BookOpen, Calculator, Code2, FlaskConical, Languages, Leaf } from "lucide-react";
import type { Grade, Subject } from "@/lib/study";

export function PageHeading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{action}</div>;
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="empty"><span className="feature-icon"><BookOpen size={21} /></span><h3>{title}</h3><p>{children}</p>{action}</div>;
}

export function SubjectIcon({ subject }: { subject: Subject }) {
  const Icon = { Mathematics: Calculator, English: Languages, Physics: Atom, Chemistry: FlaskConical, Biology: Leaf, "Computer Science": Code2 }[subject];
  return <span className={"feature-icon " + (subject === "English" ? "blue" : "")}><Icon size={22} aria-hidden /></span>;
}

export function TutorLink({ subject, topic, grade, chapterId, courseId, exercise }: { exercise?: boolean; subject: Subject; topic?: string; grade?: Grade; chapterId?: string; courseId?: string }) {
  const params = new URLSearchParams({ subject });
  if (topic) params.set("topic", topic);
  if (chapterId) params.set("chapter", chapterId);
  if (courseId) params.set("course", courseId);
  if (grade) params.set("grade", grade.slice(6));
  if (exercise) params.set("mode", "exercise");
  return <Link className="button secondary" href={"/tutor?" + params.toString()}>{exercise ? "Get help with a book exercise" : "Ask the tutor"}</Link>;
}
