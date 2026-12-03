"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, BookOpen } from "lucide-react";
import { Empty, PageHeading, SubjectIcon } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { coursePath, grades, type Grade } from "@/lib/study";

export default function CoursesPage() {
  const { catalog, workspace } = useWorkspace();
  const [grade, setGrade] = useState<Grade>(workspace.profile.grade);
  const courses = catalog.filter((course) => course.grade === grade && course.status === "published");

  return <><PageHeading title="My courses" description="Browse Punjab courses by class and textbook track." />
    <div className="filter-bar"><label>Class<select value={grade} onChange={(event) => setGrade(event.target.value as Grade)}>{grades.map((value) => <option key={value}>{value}</option>)}</select></label></div>
    {courses.length ? <div className="grid two course-catalog">{courses.map((course) => {
      const enrolled = workspace.enrollments.includes(course.id);
      const completed = course.chapters.filter((chapter) => workspace.completed[course.id + "/" + chapter.id]).length;
      return <article className="panel catalog-card" key={course.id}>
        <div className="catalog-course-heading"><SubjectIcon subject={course.subject} /><div><h2>{course.subject}</h2><p className="meta-line"><BookOpen size={15} aria-hidden />{course.chapters.length} chapters</p></div><span className={"status-pill" + (enrolled ? " good" : "")}>{enrolled ? "Enrolled" : "Free access"}</span></div>
        <p>{course.description}</p>
        {enrolled && <div className="catalog-completion"><progress max={course.chapters.length || 1} value={completed} aria-label={course.subject + " completion"} /><small>{completed} completed</small></div>}
        <Link className={"button " + (enrolled ? "primary" : "secondary")} href={coursePath(course)}>{enrolled ? "Continue course" : "View course"}<ArrowRight size={16} aria-hidden /></Link>
      </article>;
    })}</div> : <Empty title="No courses published">Try another class or check back after new lessons are published.</Empty>}
  </>;
}
