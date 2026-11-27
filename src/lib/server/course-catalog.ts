import { grades, initialCourses, subjects, type Chapter, type Course } from "@/lib/study";
import { ApiError, db, validText } from "./database";

export async function loadCourses(allowBundledCatalog = false) {
  const rows = await db<{ course: Course }[]>("study_course_overrides", { query: { select: "course", order: "id.asc", limit: "300" }, ...(allowBundledCatalog ? { onMissingTable: [] } : {}) });
  const courses = new Map(initialCourses.map((course) => [course.id, course]));
  for (const { course } of rows) {
    const superseded = course.id === "computer science-9" && courses.get(course.id)?.status === "archived";
    courses.set(course.id, superseded ? { ...course, status: "archived" } : course);
  }
  return [...courses.values()];
}

export async function publishedCourses() {
  return (await loadCourses(true)).filter((course) => course.status === "published");
}

function identifier(value: unknown, label: string) {
  if (typeof value !== "string" || !/^[a-z0-9-]{1,100}$/i.test(value)) throw new ApiError(400, "Invalid " + label + ".");
  return value;
}

function object(value: unknown, label: string) {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ApiError(400, "Invalid " + label + ".");
  return value as Record<string, unknown>;
}

function headings(value: unknown, limit: number, label: string) {
  if (value === undefined) return [];
  if (!Array.isArray(value) || value.length > limit) throw new ApiError(400, "Invalid " + label + ".");
  return [...new Set(value.map((item) => validText(item, 180, label)))];
}

function readChapter(value: unknown, original?: Chapter): Chapter {
  const chapter = object(value, "chapter");
  const topics = headings(chapter.topics, 100, "topic");
  const subtopicValues = object(chapter.subtopics ?? {}, "subtopics");
  return {
    ...original,
    id: identifier(chapter.id, "chapter ID"),
    title: validText(chapter.title, 180, "chapter title"),
    topic: validText(chapter.topic, 180, "chapter topic"),
    objective: validText(chapter.objective, 650, "learning objective", true),
    lesson: validText(chapter.lesson, 20000, "lesson", true),
    topics,
    subtopics: Object.fromEntries(topics.map((topic) => [topic, headings(Object.hasOwn(subtopicValues, topic) ? subtopicValues[topic] : undefined, 40, "subtopic")])),
  };
}

export async function saveCourse(admin: string, input: Record<string, unknown>) {
  const record = object(input.course, "course");
  const builtIn = initialCourses.find((course) => course.id === record.id);
  const id = builtIn?.id ?? identifier(record.id, "course ID");
  const subject = subjects.find((item) => item === record.subject);
  const grade = grades.find((item) => item === record.grade);
  const status = record.status;
  if (!subject || !grade || (status !== "published" && status !== "archived" && status !== "draft")) throw new ApiError(400, "Choose a valid class, subject, and course status.");
  if (!Array.isArray(record.chapters) || record.chapters.length > 100) throw new ApiError(400, "A course supports up to 100 chapters.");
  const courses = await loadCourses();
  const previous = courses.find((item) => item.id === id);
  if (!previous && courses.length >= 290) throw new ApiError(409, "The course catalog has reached its current limit.");
  if (previous && (previous.grade !== grade || previous.subject !== subject)) throw new ApiError(400, "Create a new draft to use a different class or subject.");
  const chapters = record.chapters.map((item) => readChapter(item, previous?.chapters.find((chapter) => chapter.id === object(item, "chapter").id)));
  if (new Set(chapters.map((chapter) => chapter.id)).size !== chapters.length) throw new ApiError(400, "Chapter IDs must be unique.");
  if (status === "published") {
    if (!chapters.length || chapters.some((chapter) => !chapter.topics?.length)) throw new ApiError(400, "Add chapters and at least one topic per chapter before publishing.");
    if (courses.some((course) => course.id !== id && course.subject === subject && course.grade === grade && course.status === "published")) {
      throw new ApiError(409, "Archive the existing published course for this class and subject first.");
    }
  }
  const course: Course = { ...previous, id, subject, grade, status, description: validText(record.description, 1500, "course description"), chapters };
  await db("study_course_overrides", { method: "POST", query: { on_conflict: "id" }, prefer: "resolution=merge-duplicates",
    data: { id, course, updated_by: admin, updated_at: new Date().toISOString() } });
  return { courses: await loadCourses() };
}
