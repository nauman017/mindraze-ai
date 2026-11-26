"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Empty, PageHeading } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { serviceConfigured, studyRequest } from "@/lib/services";
import { grades, subjects, type Chapter, type Course, type Plan } from "@/lib/study";

type SupportUser = { id: string; name: string; role: string; status: string };
type AdminData = { courses: Course[]; plans: Plan[]; users: SupportUser[] };
const emptyChapter = { title: "", topic: "", objective: "", lesson: "" };
const makeCourse = (): Course => ({ id: crypto.randomUUID(), subject: "Mathematics", grade: "Class 9", status: "draft", description: "", chapters: [] });

export default function AdminPage() {
  const { user, token, catalog, saveCatalog, planOptions, savePlans } = useWorkspace();
  const [remote, setRemote] = useState<AdminData | null>(null);
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(false);
  const [tab, setTab] = useState<"courses" | "plans" | "users">("courses");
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
    void studyRequest<AdminData>("admin/overview", {}, token).then((data) => { if (active) setRemote(data); }).catch((error) => { if (active) setNotice(error.message); });
    return () => { active = false; };
  }, [canConnect, token]);

  if (!user?.admin || user.demo) return <Empty title="Administrator access required" action={<Link className="button primary" href="/dashboard">Back to dashboard</Link>}>Administration is available to authorized accounts.</Empty>;

  async function persist(path: "courses" | "plans", values: Course[] | Plan[]) {
    setNotice("");
    if (user?.demo) {
      if (path === "courses") saveCatalog(values as Course[]);
      else savePlans(values as Plan[]);
    } else {
      setPending(true);
      try {
        setRemote(await studyRequest<AdminData>("admin/" + path, { [path]: values }, token));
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
    if (!draft || Object.entries(chapterDraft).some(([key, value]) => key !== "id" && !value.trim())) { setNotice("Complete the chapter fields."); return; }
    const existed = !!chapterDraft.id;
    setDraft({ ...draft, chapters: existed ? draft.chapters.map((item) => item.id === chapterDraft.id ? chapterDraft : item) : [...draft.chapters, { ...chapterDraft, id: crypto.randomUUID() }] });
    setChapterDraft({ ...emptyChapter, id: "" });
    setNotice("Chapter added to the editor. Save the course to publish your changes.");
  }

  return <><PageHeading title="Administration" description="Manage courses, chapters, plans, and limited user support records." action={user.demo && <span className="status-pill">Demo administration</span>} />
    {notice && <p className="notice" role="status">{notice}</p>}
    {!user.demo && !canConnect ? <p className="notice warning">The administration service is unavailable in this environment.</p> : <>
      <div className="actions admin-tabs" role="group" aria-label="Administration sections">{(["courses", "plans", "users"] as const).map((item) => <button key={item} className="button secondary" aria-pressed={tab === item} onClick={() => { setTab(item); setNotice(""); }}>{item[0].toUpperCase() + item.slice(1)}</button>)}</div>
      {tab === "courses" && <div className="notes-layout"><section className="panel"><div className="section-heading"><h2>Catalog</h2><button className="button secondary" disabled={pending} onClick={() => { setDraft(makeCourse()); setChapterDraft({ ...emptyChapter, id: "" }); }}>New course</button></div>
        {courses.map((course) => <button key={course.id} className="document-button" aria-pressed={draft?.id === course.id} disabled={pending} onClick={() => { setDraft(course); setChapterDraft({ ...emptyChapter, id: "" }); }}><span><strong>{course.subject} · {course.grade}</strong><small>{course.status} · {course.chapters.length} chapters</small></span></button>)}
      </section><div className="dashboard-main">{draft ? <><section className="panel"><h2>Course details</h2><form className="form-stack" onSubmit={storeCourse}>
        <div className="grid two"><label>Subject<select value={draft.subject} onChange={(event) => setDraft({ ...draft, subject: event.target.value as Course["subject"] })}>{subjects.map((value) => <option key={value}>{value}</option>)}</select></label><label>Class<select value={draft.grade} onChange={(event) => setDraft({ ...draft, grade: event.target.value as Course["grade"] })}>{grades.map((value) => <option key={value}>{value}</option>)}</select></label></div>
        <label>Description<textarea rows={3} required value={draft.description} onChange={(event) => setDraft({ ...draft, description: event.target.value })} /></label>
        <label>Publication status<select value={draft.status} onChange={(event) => setDraft({ ...draft, status: event.target.value as Course["status"] })}><option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option></select></label>
        <div><button className="button primary" disabled={pending}>Save course</button></div></form></section>
        <section className="panel"><h2>Chapters and topics</h2>{draft.chapters.map((chapter) => <div className="section-heading admin-chapter" key={chapter.id}><span>{chapter.title} · {chapter.topic}</span><button className="text-link" onClick={() => setChapterDraft(chapter)}>Edit</button></div>)}
          <form className="form-stack" onSubmit={storeChapter}><div className="grid two"><label>Chapter title<input required value={chapterDraft.title} onChange={(event) => setChapterDraft({ ...chapterDraft, title: event.target.value })} /></label><label>Topic<input required value={chapterDraft.topic} onChange={(event) => setChapterDraft({ ...chapterDraft, topic: event.target.value })} /></label></div>
            <label>Learning objective<input required value={chapterDraft.objective} onChange={(event) => setChapterDraft({ ...chapterDraft, objective: event.target.value })} /></label>
            <label>Lesson text<textarea required rows={4} value={chapterDraft.lesson} onChange={(event) => setChapterDraft({ ...chapterDraft, lesson: event.target.value })} /></label>
            <div className="actions"><button className="button secondary">{chapterDraft.id ? "Update chapter" : "Add chapter"}</button>{chapterDraft.id && <button type="button" className="text-link" onClick={() => setChapterDraft({ ...emptyChapter, id: "" })}>Cancel edit</button>}</div>
          </form>
        </section></> : <Empty title="Select a course">Open an existing course to edit it, or create a draft course.</Empty>}</div></div>}
      {tab === "plans" && <section className="panel form-panel"><h2>Plan limits</h2>
        <label>Plan<select value={selectedPlan} onChange={(event) => setSelectedPlan(event.target.value)}>{plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.title}</option>)}</select></label>
        {(editedPlans ?? plans).filter((plan) => plan.id === selectedPlan).map((plan) => <form className="form-stack" key={plan.id} onSubmit={(event) => { event.preventDefault(); if (!plan.title.trim()) { setNotice("Enter a plan name."); return; } void persist("plans", editedPlans ?? plans); }}>
          <label>Plan name<input required maxLength={60} value={plan.title} onChange={(event) => setEditedPlans((current) => (current ?? plans).map((item) => item.id === plan.id ? { ...item, title: event.target.value } : item))} /></label>
          {(["tutor", "uploads", "generation"] as const).map((key) => <label key={key}>{key === "tutor" ? "Tutor replies" : key === "uploads" ? "Document uploads" : "Study sets"} per month<input type="number" min={0} max={10000} required value={plan[key]} onChange={(event) => setEditedPlans((current) => (current ?? plans).map((item) => item.id === plan.id ? { ...item, [key]: Number(event.target.value) } : item))} /></label>)}
          <div><button className="button primary" disabled={pending}>Save plan limits</button></div></form>)}
      </section>}
      {tab === "users" && <section className="panel"><h2>User support</h2><p>Account summaries for support and administration.</p>{users.length ? <ul className="history-list">{users.map((item) => <li key={item.id}><strong>{item.name}</strong><span>{item.role} · {item.status}</span></li>)}</ul> : <p>No support records available.</p>}</section>}
    </>}
  </>;
}
