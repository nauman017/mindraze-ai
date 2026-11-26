"use client";

import { useState, type FormEvent } from "react";
import { PageHeading } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { nativeBackend, studyRequest } from "@/lib/services";
import { grades, type Profile } from "@/lib/study";

export default function ProfilePage() {
  const { user, workspace, update, token } = useWorkspace();
  const [changes, setDraft] = useState<Partial<Profile>>({});
  const draft = { ...workspace.profile, ...changes };
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  function edit<K extends keyof Profile>(key: K, value: Profile[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setNotice("");
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.name.trim()) { setNotice("Enter a display name."); return; }
    setSaving(true);
    try {
      const profile = nativeBackend && token ? (await studyRequest<{ profile: Profile }>("profile/save", draft, token)).profile : { ...draft, name: draft.name.trim(), goal: draft.goal.trim() };
      update((current) => ({ ...current, profile, messages: profile.retainTutor ? current.messages : {} }));
      setDraft({});
      setNotice("Profile saved.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not save profile."); }
    finally { setSaving(false); }
  }
  return <><PageHeading title="My profile" description="Keep your class and study preferences up to date." />
    <section className="panel form-panel"><form className="form-stack" onSubmit={save}>
      <label>Display name<input value={draft.name} maxLength={60} required onChange={(event) => edit("name", event.target.value)} /></label>
      {user?.email && <label>Account email<input type="email" value={user.email} readOnly /></label>}
      <div className="grid two"><label>Class<select value={draft.grade} onChange={(event) => edit("grade", event.target.value as Profile["grade"])}>{grades.map((grade) => <option key={grade}>{grade}</option>)}</select></label>
      <label>Preferred language<select value={draft.language} onChange={(event) => edit("language", event.target.value)}><option>English</option><option>Urdu</option></select></label></div>
      <label>Learning goal<textarea rows={3} value={draft.goal} maxLength={250} onChange={(event) => edit("goal", event.target.value)} /></label>
      <label className="check"><input type="checkbox" checked={draft.retainTutor} onChange={(event) => edit("retainTutor", event.target.checked)} />Save tutor history on this browser</label>
      {notice && <p className="notice" role="status">{notice}</p>}<div><button className="button primary" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button></div>
    </form></section>
  </>;
}
