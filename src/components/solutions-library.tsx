"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ChapterSolutions } from "@/components/chapter-solutions";
import { Empty, TutorLink } from "@/components/ui";
import { TutorMarkdown } from "@/components/tutor-markdown";
import { useWorkspace } from "@/components/workspace";
import { chapterSolutions } from "@/lib/book-solutions";
import { isExcludedFromPunjabExam, isPunjabCrossUnitReview, isPunjabExerciseExcluded, punjabExamYear, punjabWorksheetExcludedQuestions } from "@/lib/punjab-exams";
import { chapterSolutionDocuments, solutionDocumentUrl, type SolutionDocument } from "@/lib/solution-documents";
import { coursePath, grades, initialCourses, subjects, type Grade, type Subject } from "@/lib/study";

export function SolutionsRoute({ documents: suppliedDocuments }: { documents: SolutionDocument[] }) {
  const params = useSearchParams();
  const { workspace, catalog } = useWorkspace();
  const gradeParam = params.get("grade");
  const grade = gradeParam === "9" ? "Class 9" : gradeParam === "10" ? "Class 10" : workspace.profile.grade;
  const subject = subjects.find((value) => value === params.get("subject")) ?? "Mathematics";
  const chapterId = params.get("chapter") ?? "";
  const file = params.get("file") ?? "";
  const examFocus = params.get("exam") === "1";
  const edition = initialCourses.find((item) => item.grade === grade && item.subject === subject && item.status === "published");
  const courseId = params.get("course") || edition?.id;
  const course = catalog.find((item) => item.id === courseId && item.grade === grade && item.subject === subject && item.status === "published");
  const chapter = course?.chapters.find((item) => item.id === chapterId) ?? course?.chapters[0];
  const matchesBook = course?.id === edition?.id && Boolean(chapter && edition?.chapters.some((item) => item.id === chapter.id && item.title === chapter.title && item.textbookSource === chapter.textbookSource));
  const documents = course && chapter && matchesBook ? chapterSolutionDocuments(suppliedDocuments, course.id, chapter.id) : [];
  const sections = course && chapter && matchesBook ? chapterSolutions(course.id, chapter.id).filter((item) => item.worksheetNote || !documents.some((document) => document.title === item.title)) : [];
  const reviewedWorksheets = new Map(sections.filter((item) => item.worksheetNote).map((item) => [item.title, item]));
  const choices = [
    ...documents.map(({ file, title, order }) => ({ id: file, title, label: reviewedWorksheets.has(title) ? title + " · PDF worksheet" : title, order })),
    ...sections.map(({ id, title, worksheetNote }) => {
      const letter = /^Section ([A-E]) ·/.exec(title)?.[1];
      const order = letter ? letter.charCodeAt(0) - 64 : Number(/^Exercise \d+\.(\d+)$/.exec(title)?.[1] ?? 100);
      return { id, title, label: worksheetNote ? title + " · Reviewed steps" : title, order: worksheetNote ? order - 0.5 : order };
    }),
  ].sort((a, b) => a.order - b.order);
  const chapterExcluded = Boolean(course && chapter && isExcludedFromPunjabExam(course, chapter));
  const visibleChoices = examFocus && chapterExcluded && course && chapter
    ? choices.filter(({ title }) => isPunjabCrossUnitReview(course.id, chapter.id, title)) : choices;
  const selected = visibleChoices.find(({ id }) => id === file) ?? visibleChoices[0];
  const document = documents.find(({ file }) => file === selected?.id);
  const section = sections.find(({ id }) => id === selected?.id);
  const hideChapter = examFocus && chapterExcluded && !selected;
  const hideWorksheet = Boolean(examFocus && course && document && isPunjabExerciseExcluded(course, document.title));
  const worksheetExclusions = course && document ? punjabWorksheetExcludedQuestions(course, document.title) : [];
  const hasExclusions = chapterExcluded || Boolean(course && choices.some(({ title }) => isPunjabExerciseExcluded(course, title) || punjabWorksheetExcludedQuestions(course, title).length)) ||
    sections.some(({ items }) => items.some((item) => item.excluded2027 || item.exam2027));

  function updateFilters(changes: Record<string, string>) {
    const next = new URLSearchParams(window.location.search);
    next.set("grade", grade.slice(6));
    next.set("subject", subject);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    window.history.replaceState(null, "", "?" + next.toString());
  }

  function changeBook(nextGrade: Grade, nextSubject: Subject) {
    updateFilters({ grade: nextGrade.slice(6), subject: nextSubject, course: "", chapter: "", file: "" });
  }

  return <>
    <div className="filter-bar">
      <label>Class<select value={grade} onChange={(event) => changeBook(event.target.value as Grade, subject)}>{grades.map((item) => <option key={item}>{item}</option>)}</select></label>
      <label>Subject<select value={subject} onChange={(event) => changeBook(grade, event.target.value as Subject)}>{subjects.map((item) => <option key={item}>{item}</option>)}</select></label>
      {course && chapter && <label>Chapter<select value={chapter.id} onChange={(event) => updateFilters({ chapter: event.target.value, file: "" })}>
        {course.chapters.map((item) => {
          const number = /^punjab-(\d+)$/.exec(item.id)?.[1];
          return <option value={item.id} key={item.id}>{number ? number + ". " : ""}{item.title}</option>;
        })}
      </select></label>}
      {selected && visibleChoices.length > 1 && <label>Exercise or resource<select value={selected.id} onChange={(event) => updateFilters({ file: event.target.value })}>
        {visibleChoices.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
      </select></label>}
      {(hasExclusions || examFocus) && <label className="check"><input type="checkbox" checked={examFocus} onChange={(event) => updateFilters({ exam: event.target.checked ? "1" : "" })} />Hide confirmed {punjabExamYear} exclusions</label>}
    </div>
    {course && chapter ? <>
      <section className="panel spaced">
        <h2>{chapter.title}</h2>
        {!hideChapter && !selected && <p>Numbered solutions for this chapter are pending. You can paste the question into the tutor for help.</p>}
        <div className="actions">
          <Link className="button secondary" href={coursePath(course)}>Open course</Link>
          {!(examFocus && chapterExcluded) && <TutorLink exercise subject={subject} grade={grade} topic={chapter.topic} chapterId={chapter.id} courseId={course.id} examFocus={examFocus} />}
        </div>
      </section>
      {!hideChapter && hideWorksheet && <section className="panel spaced">
        <h2>{document?.title}</h2>
        <p>PECTAA excludes this entire exercise from the {punjabExamYear} exam. Turn off the exam filter to open the worksheet.</p>
      </section>}
      {!hideChapter && !hideWorksheet && document && <section className="panel form-stack">
        <div className="section-heading"><h2>{document.title}</h2>{(!examFocus || !worksheetExclusions.length) && <a className="text-link" href={solutionDocumentUrl(document.file)} target="_blank" rel="noreferrer">Open PDF in a new tab</a>}</div>
        {reviewedWorksheets.has(document.title) && <TutorMarkdown text={reviewedWorksheets.get(document.title)?.worksheetNote ?? ""} />}
        {worksheetExclusions.length > 0 && <p className="meta-line">PECTAA’s {punjabExamYear} notice excludes {worksheetExclusions.length === 1 ? "question " : "questions "}{worksheetExclusions.join(", ")} from this exercise.</p>}
        {examFocus && worksheetExclusions.length > 0 ? <details><summary>Show the complete worksheet, including excluded questions</summary>
          <iframe key={document.file} className="solution-document" src={solutionDocumentUrl(document.file)} title={chapter.title + " · " + document.title} loading="lazy" />
        </details> : <>
          {examFocus && <p className="meta-line">PDF previews show the supplied worksheet in full.</p>}
          <iframe key={document.file} className="solution-document" src={solutionDocumentUrl(document.file)} title={chapter.title + " · " + document.title} loading="lazy" />
        </>}
      </section>}
      {hideChapter ? <ChapterSolutions course={course} chapter={chapter} examFocus /> : section && <ChapterSolutions key={section.id} course={course} chapter={chapter} sectionTitle={section.title} examFocus={examFocus} />}
    </> : <Empty title="No textbook available">Choose another class or subject.</Empty>}
  </>;
}
