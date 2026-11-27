"use client";

import Link from "next/link";
import { useState } from "react";
import { BookOpen, CheckCircle2 } from "lucide-react";
import { Empty, PageHeading, SubjectIcon } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { punjabExamResources } from "@/lib/punjab-exams";
import { coursePath, grades, type Grade } from "@/lib/study";

export default function CoursesPage() {
  const { catalog, workspace } = useWorkspace();
  const [grade, setGrade] = useState<Grade>(workspace.profile.grade);
  const courses = catalog.filter((course) => course.grade === grade && course.status === "published");

  return <><PageHeading title="My courses" description="Browse Punjab courses by class and textbook track." />
    <div className="filter-bar"><label>Class<select value={grade} onChange={(event) => setGrade(event.target.value as Grade)}>{grades.map((value) => <option key={value}>{value}</option>)}</select></label></div>
    {courses.length ? <div className="grid two">{courses.map((course) => {
      const exam = punjabExamResources(course);
      const enrolled = workspace.enrollments.includes(course.id);
      const completed = course.chapters.filter((chapter) => workspace.completed[course.id + "/" + chapter.id]).length;
      return <article className="panel catalog-card" key={course.id}>
        <div className="section-heading"><SubjectIcon subject={course.subject} /><span className="status-pill">{enrolled ? "Enrolled" : "Free access"}</span></div>
        <h2>{course.subject}</h2><p>{course.description}</p>
        <p className="meta-line"><BookOpen size={16} /> {course.grade} · {course.chapters.length} chapters</p>
        {enrolled && <p className="meta-line"><CheckCircle2 size={16} /> {completed} completed</p>}
        <Link className="button primary" href={coursePath(course)}>{enrolled ? "Continue course" : "View course"}</Link>
      </article>;
    })}</div> : <Empty title="No courses published">Try another class or check back after new lessons are published.</Empty>}
  </>;
}
