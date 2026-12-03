export type SolutionDocument = { file: string; title: string; courseId: "mathematics-9" | "mathematics-10"; chapterId: string; order: number };

export function solutionDocument(file: string): SolutionDocument | undefined {
  const class10 = /^Unit([1-9]\d?)-(?:Exercise\1\.([1-9]\d?)|Review\1)-M-Tayyab\.pdf$/.exec(file);
  if (class10 && Number(class10[1]) <= 12) {
    const [, chapter, exercise] = class10;
    return {
      file, courseId: "mathematics-10", chapterId: "punjab-" + chapter,
      title: exercise ? "Exercise " + chapter + "." + exercise : "Review Exercise " + chapter,
      order: exercise ? Number(exercise) : 100,
    };
  }
  const match = /^Chapter([1-9]\d?)_(Exercise\1\.([1-9]\d?)|ReviewExercise|MCQs?|Definitions)\.pdf$/.exec(file);
  if (!match || Number(match[1]) > 13) return;
  const [, chapter, kind, exercise] = match;
  const base = { file, courseId: "mathematics-9" as const, chapterId: "punjab-" + chapter };
  if (exercise) return { ...base, title: "Exercise " + chapter + "." + exercise, order: Number(exercise) };
  if (kind === "ReviewExercise") return { ...base, title: chapter === "8" ? "Exercise 8" : "Review Exercise " + chapter, order: 100 };
  if (kind === "Definitions") return { ...base, title: "Chapter " + chapter + " definitions", order: 102 };
  return { ...base, title: "Chapter " + chapter + " MCQs", order: 101 };
}

export function chapterSolutionDocuments(documents: SolutionDocument[], courseId: string, chapterId: string) {
  return documents.filter((document) => document.courseId === courseId && document.chapterId === chapterId).sort((a, b) => a.order - b.order);
}

export function solutionDocumentUrl(file: string) {
  return "/solutions/files/" + encodeURIComponent(file);
}
