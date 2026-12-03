"use client";

import Link from "next/link";
import { BookOpen, ChartNoAxesCombined, Users, Wallet } from "lucide-react";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { AdminMfa } from "@/components/admin-mfa";
import { hasMfaClaim } from "@/lib/auth-assurance";
import { AdminStudents } from "@/components/admin-students";
import { AdminOverview } from "@/components/admin-overview";
import { Empty, PageHeading } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { serviceConfigured, studyRequest } from "@/lib/services";
import { grades, subjects, type Chapter, type Course, type Plan } from "@/lib/study";

type SupportUser = { id: string; name: string; role: string; status: string };
type AdminData = { courses: Course[]; plans: Plan[]; users: SupportUser[] };
const emptyChapter = { title: "", topic: "", objective: "", lesson: "" };
const makeCourse = (): Course => ({ id: crypto.randomUUID(), subject: "Mathematics", grade: "Class 9", status: "draft", description: "", chapters: [] });
const sections = [
  { id: "overview", label: "Overview", icon: ChartNoAxesCombined },
  { id: "users", label: "Students", icon: Users },
  { id: "courses", label: "Courses", icon: BookOpen },
  { id: "plans", label: "Plans", icon: Wallet },
] as const;

function outlineTopics(text: string) {
  const topics: string[] = [];
  const subtopics: Record<string, string[]> = Object.create(null);
  for (const line of text.split(/\r?\n/)) {
    const title = line.trim().replace(/^[-*•]\s+/, "");
    if (!title) continue;
    const current = topics.at(-1);
    if (/^\s/.test(line) && current) subtopics[current].push(title);
    else if (!Object.hasOwn(subtopics, title)) {
      topics.push(title);
      subtopics[title] = [];
    }
  }
  return { topics, subtopics };
}

export default function AdminPage() {
  const { user, token } = useWorkspace();
  if (user?.demo) return <AdminWorkspace key="demo" />;
  if (!user?.admin || !user.emailVerified || !token) return <Empty title="Administrator access required" action={<Link className="button primary" href="/dashboard">Back to dashboard</Link>}>Sign in with a verified administrator account.</Empty>;
  if (!hasMfaClaim(token, user.id)) return <AdminMfa key={user.id} token={token} userId={user.id} />;
  return <AdminWorkspace key={user.id} />;
}

function AdminWorkspace() {
  const { user, token, catalog, saveCatalog, planOptions, savePlans } = useWorkspace();
  const [remote, setRemote] = useState<AdminData | null>(null);
  const [catalogError, setCatalogError] = useState("");
  const [catalogRevision, setCatalogRevision] = useState(0);
  const [outline, setOutline] = useState("");
  const [topicOutline, setTopicOutline] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [section, setSection] = useState<(typeof sections)[number]["id"] | null>(null);
  const tab = section ?? (user?.demo ? "courses" : "overview");
  const [courseQuery, setCourseQuery] = useState("");
  const [draft, setDraft] = useState<Course | null>(null);
  const [chapterDraft, setChapterDraft] = useState<Chapter>({ ...emptyChapter, id: "" });
  const [editedPlans, setEditedPlans] = useState<Plan[] | null>(null);
  const [selectedPlan, setSelectedPlan] = useState("free");
  const canConnect = Boolean(user?.admin && token && serviceConfigured);
  const courses = user?.demo ? catalog : remote?.courses ?? [];
  const plans = user?.demo ? planOptions : remote?.plans ?? [];
  const users = user?.demo ? [{ id: "demo", name: "Demo student", role: "Student", status: "Demo only" }] : remote?.users ?? [];

  useEffect(() => {
    if (!canConnect) return;
    let active = true;
    void studyRequest<AdminData>("admin/overview", {}, token).then((data) => { if (active) setRemote(data); }).catch((error: unknown) => {
      if (active) setCatalogError(error instanceof Error ? error.message : "The course catalog could not load.");
    });
    return () => { active = false; };
  }, [canConnect, catalogRevision, token]);

  if (!user?.admin && !user?.demo) return <Empty title="Administrator access required" action={<Link className="button primary" href="/dashboard">Back to dashboard</Link>}>Administration is available to authorized accounts.</Empty>;

  async function persist(path: "courses" | "plans", values: Course[] | Plan[]) {
    setNotice("");
    if (user?.demo) {
      if (path === "courses") saveCatalog(values as Course[]);
      else savePlans(values as Plan[]);
    } else if (path === "courses") {
      setPending(true);
      try {
        const { courses } = await studyRequest<{ courses: Course[] }>("admin/courses", { course: draft }, token);
        setRemote({ courses, plans: [], users: [] });
      } catch (error) {
        setNotice(error instanceof Error ? error.message : "Could not save changes.");
        return;
      } finally { setPending(false); }
    }
    setNotice(path === "courses" ? "Course catalog saved." : "Plans saved.");
  }

  function storeCourse(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !draft.description.trim()) { setNotice("Enter a course description."); return; }
    if (draft.status === "published" && !draft.chapters.length) { setNotice("Add a chapter before publishing this course."); return; }
    if (draft.status === "published" && courses.some((course) => course.id !== draft.id && course.subject === draft.subject && course.grade === draft.grade && course.status === "published")) {
      setNotice("Archive the existing published course for this subject and class first."); return;
    }
    void persist("courses", courses.some((course) => course.id === draft.id) ? courses.map((course) => course.id === draft.id ? draft : course) : [...courses, draft]);
  }

  function storeChapter(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !chapterDraft.title.trim() || !chapterDraft.topic.trim()) { setNotice("Complete the chapter fields."); return; }
    const edited = { ...chapterDraft, ...outlineTopics(topicOutline) };
    const existed = !!chapterDraft.id;
    setDraft({ ...draft, chapters: existed ? draft.chapters.map((item) => item.id === chapterDraft.id ? edited : item) : [...draft.chapters, { ...edited, id: crypto.randomUUID() }] });
    setTopicOutline("");
    setChapterDraft({ ...emptyChapter, id: "" });
    setNotice("Chapter added to the editor. Save the course to publish your changes.");
  }

  async function importCourse(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text()) as { subject?: unknown; grade?: unknown; description?: unknown; chapters?: unknown };
      const subject = subjects.includes(parsed.subject as Course["subject"]) ? (parsed.subject as Course["subject"]) : subjects[0];
      const grade = grades.includes(parsed.grade as Course["grade"]) ? (parsed.grade as Course["grade"]) : grades[0];
      const chapters = Array.isArray(parsed.chapters) ? parsed.chapters.map((item) => {
        const record = (item && typeof item === "object" ? item : {}) as Record<string, unknown>;
        const title = String(record.title ?? "").trim() || "Untitled chapter";
        return { id: crypto.randomUUID(), title, topic: String(record.topic ?? "").trim() || subject, objective: String(record.objective ?? "").trim() || "Explain and apply " + title.toLowerCase() + ".", lesson: String(record.lesson ?? "").trim() || "Draft lesson — replace this with an explanation, examples, and practice for this chapter." };
      }) : [];
      setDraft({ id: crypto.randomUUID(), subject, grade, status: "draft", description: String(parsed.description ?? "").trim() || "Draft course imported from curriculum material.", chapters });
      setChapterDraft({ ...emptyChapter, id: "" });
      setNotice("Imported " + chapters.length + " chapters. Review the draft, then save the course.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not import this course file.");
    } finally {
      event.target.value = "";
    }
  }

  async function importImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file || !token || pending) return;
    const data = new FormData();
    data.set("image", file);
    setPending(true);
    setNotice("");
    try {
      const { text } = await studyRequest<{ text: string }>("admin/extract-outline", data, token);
      setOutline(text);
      setNotice("Check the extracted text against the image and format it before adding chapters.");
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "The outline image could not be read.");
    } finally { setPending(false); }
  }

  function addOutline() {
    if (!draft || !outline.trim()) return;
    const chapters = outline.trim().split(/\r?\n[ \t]*\r?\n+/).map((block) => {
      const [heading, ...lines] = block.split(/\r?\n/);
      const title = heading.trim();
      return { ...emptyChapter, id: crypto.randomUUID(), title, topic: title, ...outlineTopics(lines.join("\n")) };
    });
    setDraft({ ...draft, chapters: [...draft.chapters, ...chapters] });
    setOutline("");
    setNotice("Chapters added to the editor. Review the headings before saving.");
  }

  function openSection(id: (typeof sections)[number]["id"]) {
    setSection(id);
    setNotice("");
  }

  const visibleCourses = courses.filter((course) => [course.subject, course.grade, course.status].join(" ").toLowerCase().includes(courseQuery.trim().toLowerCase()));
  return <><PageHeading title="Administration" description="Track student learning and manage the course catalog." action={user.demo && <span className="status-pill">Demo administration</span>} />
    {notice && <p className="notice" role="status">{notice}</p>}
    {!user.demo && !canConnect ? <p className="notice warning">The administration service is unavailable in this environment.</p> : <>
      <div className="admin-tabs" role="group" aria-label="Administration sections">{sections.filter(({ id }) => user.demo ? id !== "overview" : id !== "plans").map(({ id, label, icon: Icon }) => <button key={id} id={"admin-section-" + id} type="button" className="button" aria-pressed={tab === id} onClick={() => openSection(id)}><Icon size={17} aria-hidden />{label}</button>)}</div>
      {tab === "overview" && <AdminOverview token={token} courses={remote?.courses ?? null} openStudents={() => { openSection("users"); document.getElementById("admin-section-users")?.focus(); }} openCourses={() => { openSection("courses"); document.getElementById("admin-section-courses")?.focus(); }} />}
      {tab === "courses" && <div className="admin-work-columns"><section className="panel admin-directory"><h2>Course catalog</h2><div className="actions"><button className="button secondary" disabled={pending} onClick={() => { setDraft(makeCourse()); setChapterDraft({ ...emptyChapter, id: "" }); setOutline(""); setTopicOutline(""); }}>New course</button><label className="button secondary admin-file-action">Import JSON<input type="file" accept="application/json" className="sr-only" onChange={(event) => void importCourse(event)} /></label></div>
        <label className="admin-search">Filter courses<input type="search" value={courseQuery} onChange={(event) => setCourseQuery(event.target.value)} placeholder="Subject, class or status" /></label>
        {!user.demo && !remote && (catalogError
          ? <><p className="notice error" role="alert">{catalogError}</p><button type="button" className="button secondary" onClick={() => { setCatalogError(""); setCatalogRevision(catalogRevision + 1); }}>Retry catalog</button></>
          : <p role="status">Loading the course catalog…</p>)}
        {(user.demo || remote) && !visibleCourses.length && <p>No courses match this filter.</p>}
        {visibleCourses.map((course) => <button key={course.id} className="document-button" aria-pressed={draft?.id === course.id} disabled={pending} onClick={() => { setDraft(course); setChapterDraft({ ...emptyChapter, id: "" }); setOutline(""); setTopicOutline(""); }}><span><strong>{course.subject} · {course.grade}</strong><small>{course.status} · {course.chapters.length} chapters</small></span></button>)}
      </section><div className="dashboard-main">{draft ? <><section className="panel"><h2>Course details</h2><form className="form-stack" onSubmit={storeCourse}>
        <div className="grid two"><label>Subject<select value={draft.subject} onChange={(event) => setDraft({ ...draft, subject: event.target.value as Course["subject"] })}>{subjects.map((value) => <option key={value}>{value}</option>)}</select></label><label>Class<select value={draft.grade} onChange={(event) => setDraft({ ...draft, grade: event.target.value as Course["grade"] })}>{grades.map((value) => <option key={value}>{value}</option>)}</select></label></div>
        <label>Description<textarea rows={3} required value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
        <label>Publication status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as Course["status"] })}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
        <div><button className="button primary" disabled={pending}>Save course</button></div></form></section>
        <section className="panel"><h2>Add a course outline</h2><p>Start each chapter with a title. Put each topic on its own line, indent subtopics, and leave a blank line between chapters.</p>
          <div className="form-stack"><label>Outline text<textarea rows={7} value={outline} onChange={(event) => setOutline(event.target.value)} /></label>
          {!user.demo && <label>Read an outline image<input type="file" accept="image/jpeg,image/png" disabled={pending} onChange={(event) => void importImage(event)} /></label>}
          <div><button className="button secondary" disabled={pending || !outline.trim()} onClick={addOutline}>Add chapters to editor</button></div></div></section>
        <section className="panel"><h2>Chapters and topics</h2>{draft.chapters.map((chapter) => <div className="section-heading admin-chapter" key={chapter.id}><span>{chapter.title} · {chapter.topic}</span><button className="text-link" onClick={() => { setChapterDraft(chapter); setTopicOutline((chapter.topics ?? []).map((topic) => [topic, ...(chapter.subtopics?.[topic] ?? []).map((subtopic) => "  " + subtopic)].join("\n")).join("\n")); }}>Edit</button></div>)}
          <form className="form-stack" onSubmit={storeChapter}><div className="grid two"><label>Chapter title<input required value={chapterDraft.title} onChange={(event) => setChapterDraft({ ...chapterDraft, title: event.target.value })} /></label><label>Topic<input required value={chapterDraft.topic} onChange={(event) => setChapterDraft({ ...chapterDraft, topic: event.target.value })} /></label></div>
            <label>Topics and subtopics<textarea rows={5} value={topicOutline} onChange={(event) => setTopicOutline(event.target.value)} placeholder={"One topic per line\n  Indent subtopics with spaces"} /></label>
            <label>Learning objective<input value={chapterDraft.objective} onChange={(event) => setChapterDraft({ ...chapterDraft, objective: event.target.value })} /></label>
            <label>Lesson text<textarea rows={4} value={chapterDraft.lesson} onChange={(event) => setChapterDraft({ ...chapterDraft, lesson: event.target.value })} /></label>
            <div className="actions"><button className="button secondary">{chapterDraft.id ? "Update chapter" : "Add chapter"}</button>{chapterDraft.id && <button type="button" className="text-link" onClick={() => { setChapterDraft({ ...emptyChapter, id: "" }); setTopicOutline(""); }}>Cancel edit</button>}</div>
          </form>
        </section></> : <Empty title="Select a course">Open an existing course to edit it, or create a draft course.</Empty>}</div></div>}
      {tab === "plans" && <section className="panel form-panel"><h2>Plan limits</h2>
        <label>Plan<select value={selectedPlan} onChange={(event) => setSelectedPlan(event.target.value)}>{plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.title}</option>)}</select></label>
        {(editedPlans ?? plans).filter((plan) => plan.id === selectedPlan).map((plan) => <form className="form-stack" key={plan.id} onSubmit={(event) => { event.preventDefault(); if (!plan.title.trim()) { setNotice("Enter a plan name."); return; } void persist("plans", editedPlans ?? plans); }}>
          <label>Plan name<input required maxLength={60} value={plan.title} onChange={(event) => setEditedPlans((current) => (current ?? plans).map((item) => item.id === plan.id ? { ...item, title: event.target.value } : item))} /></label>
          {(["tutor", "uploads", "generation"] as const).map((key) => <label key={key}>{key === "tutor" ? "Tutor replies" : key === "uploads" ? "Document uploads" : "Study sets"} per month<input type="number" min={0} max={10000} required value={plan[key]} onChange={(event) => setEditedPlans((current) => (current ?? plans).map((item) => item.id === plan.id ? { ...item, [key]: Number(event.target.value) } : item))} /></label>)}
          <div><button className="button primary" disabled={pending}>Save plan limits</button></div></form>)}
      </section>}
      {tab === "users" && !user.demo && <AdminStudents token={token} courses={courses} />}
      {tab === "users" && user.demo && <section className="panel"><h2>User support</h2><p>Account summaries for support and administration.</p>{users.length ? <ul className="history-list">{users.map((item) => <li key={item.id}><strong>{item.name}</strong><span>{item.role} · {item.status}</span></li>)}</ul> : <p>No support records available.</p>}</section>}
    </>}
  </>;
}
