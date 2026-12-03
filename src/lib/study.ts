import type { QuizFormat, QuizTarget } from "./quiz-builder";
import punjabOutline from "./punjab-outline.json";

export type Subject = (typeof subjects)[number];
export type Grade = "Class 9" | "Class 10";
export type Format = "MCQ" | "Short answer" | "Long answer" | "Fill in the blank" | "True or false" | "Revision notes";
export const subjects = ["Mathematics", "English", "Physics", "Chemistry", "Biology", "Computer Science"] as const;
export const grades: Grade[] = ["Class 9", "Class 10"];
export const courseConfidence = { new: "I’m new to this subject or need help with the basics", some: "I understand some of it but need more practice", confident: "I can use the basics and want more challenging examples" } as const;
export const courseGoals = { understand: "Understand the concepts", practice: "Get better at applying what I learn", exam: "Prepare for exams" } as const;
export type CourseStartingPoint = { confidence: keyof typeof courseConfidence; goal: keyof typeof courseGoals };
export const formats: Format[] = ["MCQ", "Short answer", "Long answer", "Fill in the blank", "True or false", "Revision notes"];

export type Chapter = { id: string; title: string; topic: string; objective: string; lesson: string; images?: string[]; topics?: string[]; subtopics?: Record<string, string[]>; suggestedTopics?: string[]; textbookPage?: string | null; textbookSource?: string };
export type Course = { id: string; subject: Subject; grade: Grade; description: string; status: "draft" | "published" | "archived"; chapters: Chapter[]; textbook?: string; curriculumTrack?: "Matric" | "Matric-Tech" };
export type Profile = { name: string; grade: Grade; language: string; goal: string; bio?: string; retainTutor: boolean; curriculumId?: string; boardId?: string; avatar?: string };
export type NotePage = { id: string; name: string; text: string; warning?: string };
export type StudyNote = { id: string; title: string; subject: Subject; pages: NotePage[]; status: "Queued" | "Processing" | "Review required" | "Completed" | "Failed"; processId?: string; revision?: number };
export type Question = { id: string; prompt: string; options?: string[]; answer: string; explanation: string; subjective?: boolean; page?: number; excerpt?: string };
export type StudySet = { id: string; title: string; noteId: string; subject: Subject; format: Format; count: number; difficulty: string; pages: number[]; questions: Question[] };
export type Quiz = { format?: QuizFormat; examYear?: number; selection?: QuizTarget[]; grade?: Grade; chapterId?: string; courseId?: string; id: string; title: string; subject: Subject; topic: string; difficulty: string; questions: Question[] };
export type Attempt = { id: string; quizId: string; title: string; topic: string; subject: Subject; correct: number; graded: number; correctQuestionIds?: string[]; date: string; quiz: Quiz; responses: Record<string, string> };
export type Message = { id: string; role: "student" | "tutor"; text: string };
export type TutorChat = { id: string; solution?: string; subject: Subject; grade: Grade; topic: string; chapterId?: string; courseId?: string; messages: Message[] };
export type PlanId = "free" | "mathematics" | "english" | "all";
export type Plan = { id: PlanId; title: string; monthlyPrice: number; description: string; tutor: number; uploads: number; generation: number };
export type Subscription = { plan: PlanId; status: "active" | "cancelled"; start: string; end?: string };
export type Workspace = {
  profile: Profile; enrollments: string[]; completed: Record<string, string>; courseStartingPoints?: Record<string, CourseStartingPoint>; notes: StudyNote[]; sets: StudySet[]; attempts: Attempt[];
  messages: Record<string, Message[]>; tutorChats?: TutorChat[]; subscription: Subscription; subscriptionHistory?: Subscription[]; usage: Record<string, number>; dismissed: string[];
  revisionSchedule?: Record<string, { dueAt: number; reviewedAt: number }>;
};
export const profileBioLimit = 280;

// The existing plan IDs keep saved demo selections and past usage compatible.
export const plans: Plan[] = [
  { id: "free", title: "Free", monthlyPrice: 0, description: "Explore all six subjects and try each study tool.", tutor: 30, uploads: 10, generation: 30 },
  { id: "mathematics", title: "Study", monthlyPrice: 5, description: "Room for regular tutoring, topic practice and notes revision.", tutor: 100, uploads: 25, generation: 60 },
  { id: "english", title: "Practice Plus", monthlyPrice: 9, description: "Build more quizzes and study sets across your subjects.", tutor: 200, uploads: 50, generation: 125 },
  { id: "all", title: "Exam Prep", monthlyPrice: 15, description: "The largest allowances for intensive review across all six subjects.", tutor: 350, uploads: 100, generation: 250 },
];

const lessons: Record<Subject, Record<Grade, [string, string, string][]>> = {
  Mathematics: {
    "Class 9": [
      ["Number systems", "Real numbers", "Rational numbers can be expressed as a fraction of integers with a nonzero denominator. For example, 0.75 = 3/4. A number such as √2 is irrational because it cannot be written as such a fraction."],
      ["Algebra", "Like terms", "Combine terms only when their variables have the same powers. For example, 3x + 2x = 5x, while 3x + 2x² cannot be combined."],
      ["Linear equations", "Equations", "Keep an equation balanced by applying the same operation to both sides. In 3x + 4 = 19, subtract 4 to get 3x = 15. Divide both sides by 3 to get x = 5."],
      ["Geometry", "Triangles", "The interior angles of a triangle add to 180°. If two angles measure 55° and 65°, the third measures 180° − 120° = 60°."],
    ],
    "Class 10": [
      ["Quadratic equations", "Equations", "A quadratic equation has the form ax² + bx + c = 0 with a ≠ 0. To solve x² − 5x + 6 = 0, factor it as (x − 2)(x − 3) = 0. The solutions are x = 2 and x = 3."],
      ["Sequences", "Arithmetic sequences", "An arithmetic sequence has a constant difference. The nth term is a₁ + (n − 1)d. For 3, 7, 11, … the sixth term is 3 + 5 × 4 = 23."],
      ["Trigonometry", "Right triangles", "For a right triangle and an acute angle θ, sin θ is the opposite side divided by the hypotenuse. Label the sides relative to θ before choosing a ratio."],
      ["Statistics", "Mean and median", "Find the mean by dividing the sum by the number of values. Find the median by sorting the values and locating the middle. For 2, 3, 10, the mean is 5 and the median is 3."],
    ],
  },
  English: {
    "Class 9": [
      ["Grammar essentials", "Grammar", "A noun names a person, place, thing, or idea. A verb shows an action or state. In “The teacher explains,” teacher is a noun and explains is the verb."],
      ["Vocabulary in context", "Vocabulary", "Use clues in a sentence to infer unfamiliar meanings. In “The path was narrow, so we walked in single file,” the action suggests the path was not very wide."],
      ["Reading for meaning", "Reading", "The main idea is what the writer wants you to understand about the topic. Look for repeated ideas, then check which idea the details support."],
      ["Paragraph writing", "Writing", "Open with a topic sentence. Develop that idea with evidence or examples. Use a final sentence to connect the details back to the main idea."],
    ],
    "Class 10": [
      ["Tenses and agreement", "Grammar", "Match the verb to its subject. In “The list of books is long,” list is singular, so the verb is is. The phrase of books does not change the subject."],
      ["Word choice and tone", "Vocabulary", "Tone reflects a writer’s attitude. Compare “The rain ruined the afternoon” with “The rain cooled the afternoon.” Each verb frames the same event differently."],
      ["Reading and inference", "Reading", "An inference combines clues from a text with careful reasoning. Support your inference by citing a detail and explaining how that detail points to your conclusion."],
      ["Guided essay writing", "Writing", "An essay makes a central claim in its thesis. Each body paragraph develops one reason, supports it with an example, and connects the example to the claim."],
    ],
  },

  Physics: {
    "Class 9": [["Motion", "Motion", "Average speed is distance divided by elapsed time. For example, 60 m in 12 s gives 5 m/s."]],
    "Class 10": [["Electric circuits", "Electric circuits", "Ohm’s law relates potential difference, current, and resistance: V = IR. A 6 V potential difference across a 3 Ω resistor gives a current of 2 A."]],
  },
  Chemistry: {
    "Class 9": [["Atomic structure", "Atomic structure", "The atomic number equals the number of protons. Isotopes of an element differ in their neutron counts."]],
    "Class 10": [["Acids and bases", "Acids and bases", "At room temperature, acidic aqueous solutions have pH below 7, neutral solutions have pH 7, and basic solutions have pH above 7."]],
  },
  Biology: {
    "Class 9": [["Cell structure", "Cell structure", "The cell membrane controls movement into and out of the cell. In plant cells, the cell wall provides structural support."]],
    "Class 10": [["Inheritance", "Inheritance", "An allele is a version of a gene. A heterozygous organism carries two different alleles at a particular locus."]],
  },
  "Computer Science": {
    "Class 9": [["Algorithms", "Algorithms", "An algorithm is an ordered sequence of unambiguous steps for solving a problem. For example, find the larger of two values by comparing them and returning the greater value."]],
    "Class 10": [["Programming fundamentals", "Programming fundamentals", "A variable stores a value that a program can use or update. A condition chooses which instructions run based on whether an expression is true."]],
  },
};

export const legacyCourses: Course[] = grades.flatMap((grade) => subjects.map((subject) => ({
  id: subject.toLowerCase() + "-" + grade.slice(6), subject, grade, status: "published",
  description: "Explore " + subject.toLowerCase() + " through examples and practice.",
  chapters: lessons[subject][grade].map(([title, topic, lesson], index) => ({
    id: String(index + 1), title, topic, objective: "Explain and apply " + topic.toLowerCase() + " in an example.", lesson,
  })),
})));

type BookOutline = { subject: string; grade: string; track?: string; edition?: string; source: string; chapters: { number: string; title: string; page: string | null; topics: string[]; source?: string }[] };
const textbookOutlines: BookOutline[] = punjabOutline;

export const initialCourses: Course[] = legacyCourses.flatMap((course) => {
  const outlines = textbookOutlines.filter((item) => item.subject === course.subject && item.grade === course.grade);
  if (!outlines.length) return [course];
  return outlines.map((outline) => ({
    ...course,
    id: outline.edition ? course.id.replaceAll(" ", "-") + "-" + outline.edition : outline.track === "Matric" ? course.id + "-matric" : course.id,
    status: !outline.edition && outlines.some((book) => book.edition || (outline.track !== "Matric" && book.track === "Matric")) ? "archived" : "published",
    ...(outline.track === "Matric" ? { curriculumTrack: "Matric" as const } : {}),
    description: "Punjab Board, Pakistan",
    textbook: outline.source,
    chapters: outline.chapters.map((chapter) => ({
      id: "punjab-" + chapter.number,
      title: chapter.title,
      topic: chapter.title,
      topics: [...new Set(chapter.topics)],
      textbookPage: chapter.page,
      textbookSource: chapter.source ?? outline.source,
      objective: "Study the chapter or choose a topic below.",
      lesson: "",
    })),
  }));
});

export function emptyWorkspace(name = "Student", start = ""): Workspace {
  return {
    profile: { name, grade: "Class 9", language: "English", goal: "", retainTutor: true },
    enrollments: [], completed: {}, notes: [], sets: [], attempts: [], messages: {},
    subscription: { plan: "free", status: "active", start }, usage: {}, dismissed: [],
  };
}

export function coursePath(course: Course) {
  return "/courses/" + course.subject.toLowerCase().replaceAll(" ", "-") + "?grade=" + course.grade.slice(6) + "&course=" + encodeURIComponent(course.id);
}

export function courseForQuiz(catalog: Course[], quiz: Quiz, fallbackGrade: Grade) {
  const matches = catalog.filter((course) => course.status === "published" && course.textbook
    && course.subject === quiz.subject && course.grade === (quiz.grade ?? fallbackGrade));
  if (quiz.courseId) return matches.find((course) => course.id === quiz.courseId);
  const withChapter = quiz.chapterId ? matches.filter((course) => course.chapters.some((chapter) => chapter.id === quiz.chapterId)) : matches;
  return withChapter.length === 1 ? withChapter[0] : undefined;
}

export function percent(correct: number, total: number) {
  return total ? Math.round(correct / total * 100) : 0;
}

export function dateLabel(date: string) {
  return new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric" }).format(new Date(date));
}

export function recommendations(workspace: Workspace) {
  const results = new Map<string, { subject: Subject; topic: string; sessions: number; correct: number; graded: number }>();
  for (const attempt of workspace.attempts) {
    if (!attempt.graded) continue;
    const key = attempt.subject + "/" + attempt.topic;
    const result = results.get(key) ?? { subject: attempt.subject, topic: attempt.topic, sessions: 0, correct: 0, graded: 0 };
    if (result.sessions >= 3) continue;
    result.sessions++;
    result.correct += attempt.correct;
    result.graded += attempt.graded;
    results.set(key, result);
  }
  return [...results.values()].filter((result) => result.sessions >= 2 && result.graded >= 4 && percent(result.correct, result.graded) < 60);
}

export type UsageFeature = "tutor" | "uploads" | "generation";

export function usageAllowance(workspace: Workspace, available: Plan[], feature: UsageFeature, subject: Subject) {
  const subjectId = subject.toLowerCase();
  const plan = available.find((item) => item.id === workspace.subscription.plan) ?? plans[0];
  const prefix = new Date().toISOString().slice(0, 7) + "/" + feature;
  const key = prefix + "/" + subjectId;
  const used = Object.entries(workspace.usage).filter(([entry]) => entry.startsWith(prefix + "/")).reduce((total, [, value]) => total + value, 0);
  return { used, key, limit: plan[feature] };
}

export function incrementUsage(workspace: Workspace, key: string): Workspace {
  return { ...workspace, usage: { ...workspace.usage, [key]: (workspace.usage[key] ?? 0) + 1 } };
}
