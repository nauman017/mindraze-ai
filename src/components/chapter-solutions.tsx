import Link from "next/link";
import { chapterSolutions } from "@/lib/book-solutions";
import { isExcludedFromPunjabExam, isPunjabCrossUnitReview, isPunjabExerciseExcluded, punjabExamYear } from "@/lib/punjab-exams";
import type { SolutionDocument } from "@/lib/solution-documents";
import type { Chapter, Course } from "@/lib/study";
import { TutorMarkdown } from "./tutor-markdown";
import { TutorLink } from "./ui";

export function ChapterSolutions({ course, chapter, examFocus = false, sectionTitle, documents = [] }: { course: Course; chapter: Chapter; examFocus?: boolean; sectionTitle?: string; documents?: SolutionDocument[] }) {
  const hideChapter = examFocus && isExcludedFromPunjabExam(course, chapter);
  const sections = chapterSolutions(course.id, chapter.id).filter((section) =>
    (!sectionTitle || section.title === sectionTitle) && (section.worksheetNote || !documents.some(({ title }) => title === section.title)) &&
    (!hideChapter || isPunjabCrossUnitReview(course.id, chapter.id, section.title)),
  );
  if (hideChapter && !sections.length) return <section id="book-solutions" className="panel spaced">
    <h2>Book exercise solutions</h2>
    <p>PECTAA excludes this chapter from the {punjabExamYear} exam. Turn off the exam filter to study its textbook exercises.</p>
  </section>;
  const visibleDocuments = examFocus ? documents.filter(({ title }) => !isPunjabExerciseExcluded(course, title)) : documents;
  return <section id="book-solutions" className="panel spaced">
    <h2>Book exercise solutions</h2>
    {sections.length === 0 && documents.length === 0 && <p>Reviewed solutions for this chapter are pending.</p>}
    {visibleDocuments.length > 0 && <ul className="clean-list">
      {visibleDocuments.map(({ title, file }) => <li key={file}><Link className="text-link" href={"/solutions?" + new URLSearchParams({ grade: course.grade.slice(6), subject: course.subject, course: course.id, chapter: chapter.id, file, ...(examFocus ? { exam: "1" } : {}) })}>{title}</Link></li>)}
    </ul>}
    {visibleDocuments.length < documents.length && <p>Worksheets for fully excluded exercises are hidden.</p>}
    {sections.map((section) => examFocus && isPunjabExerciseExcluded(course, section.title) ? <div key={section.id}>
      <h3>{section.title}</h3>
      <p>PECTAA excludes this entire exercise from the {punjabExamYear} exam.</p>
    </div> : <div className="form-stack" key={section.id}>
      <h3>{section.title}</h3>
      <p>{section.sourceUrl ? <a className="text-link" href={section.sourceUrl} target="_blank" rel="noreferrer">{section.book}</a> : section.book}{section.chapterNumber !== undefined && !section.sourceUrl && <> · Chapter {section.chapterNumber}</>}{section.answerPage && <> · Printed answer key {section.answerEndPage ? `pp. ${section.answerPage}–${section.answerEndPage}` : `p. ${section.answerPage}`}</>}</p>
      <TutorMarkdown text={section.concept} />
      {examFocus && section.items.some((item) => item.excluded2027) && <p>Confirmed 2027 exclusions are hidden.</p>}
      <ul className="solution-questions">{section.items.filter((item) => !examFocus || !item.excluded2027).map((item) => <li key={item.number}>
        <details className="chapter-solution">
          <summary><strong>Question {item.number}</strong>{item.title && " · " + item.title}<small className="solution-page"> · {section.sourceUrl ? "PDF " : ""}p. {item.page}{item.excluded2027 && " · Excluded in 2027"}</small></summary>
          <div className="solution-worked">
            {item.exam2027 && <p className="meta-line">{item.exam2027.note}</p>}
            {item.hint && <details><summary>Show a hint</summary><TutorMarkdown text={item.hint} /></details>}
            {item.given && <div><h4>Given</h4><TutorMarkdown text={item.given} /></div>}
            {item.find && <div><h4>Find</h4><TutorMarkdown text={item.find} /></div>}
            {item.formula && <div><h4>Textbook formula or rule</h4><TutorMarkdown text={item.formula} /></div>}
            <div><h4>{item.formula ? "Step-by-step solution" : "Explanation"}</h4><TutorMarkdown text={examFocus && item.exam2027 ? item.exam2027.working : item.working} /></div>
            <div><h4>Final answer</h4><TutorMarkdown text={(examFocus ? item.exam2027?.answer : undefined) ?? item.answer} /></div>
            <TutorLink subject={course.subject} grade={course.grade} topic={chapter.topic} courseId={course.id} chapterId={chapter.id} exercise solution={section.id + ":" + item.number} examFocus={examFocus} />
          </div>
        </details>
      </li>)}</ul>
    </div>)}
  </section>;
}
