"use client";

import { useEffect, useState, type FormEvent } from "react";
import { PageHeading } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { authRequest, nativeBackend, studyRequest } from "@/lib/services";
import { grades, profileBioLimit, type Profile } from "@/lib/study";

type CurriculumOption = {
  id: string; academic_year: string; version: string; language: string;
  education_boards: { name: string; countries: { name: string } | null };
  grades: { name: string; education_levels: { name: string } };
  subjects: { name: string };
};

export default function ProfilePage() {
  const { user, workspace, update, token } = useWorkspace();
  const [changes, setDraft] = useState<Partial<Profile>>({});
  const draft = { ...workspace.profile, ...changes };
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);
  const [curricula, setCurricula] = useState<CurriculumOption[]>([]);
  const [boards, setBoards] = useState<{ id: string; name: string; jurisdiction: string | null }[]>([]);
  const [catalogError, setCatalogError] = useState("");
  useEffect(() => {
    if (!nativeBackend || !token) return;
    let active = true;
    void studyRequest<{ versions: CurriculumOption[]; boards: typeof boards }>("curricula/list", {}, token)
      .then((result) => { if (active) { setCurricula(result.versions); setBoards(result.boards); } })
      .catch(() => { if (active) setCatalogError("Curriculum choices are unavailable. Check that the latest database migration has been applied."); });
    return () => { active = false; };
  }, [token]);
  function edit<K extends keyof Profile>(key: K, value: Profile[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setNotice("");
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.name.trim()) { setNotice("Enter a display name."); return; }
    setSaving(true);
    try {
      const profile = nativeBackend && token ? (await studyRequest<{ profile: Profile }>("profile/save", draft, token)).profile : { ...draft, name: draft.name.trim(), goal: draft.goal.trim(), bio: draft.bio?.trim() || undefined };
      update((current) => ({ ...current, profile, messages: {}, tutorChats: profile.retainTutor ? current.tutorChats : [] }));
      setDraft({});
      setNotice("Profile saved.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not save profile."); }
    finally { setSaving(false); }
  }
  async function selectPicture(file?: File) {
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) { setNotice('Choose a JPEG, PNG, or WebP image under 5 MB.'); return; }
    try {
      const bitmap = await createImageBitmap(file);
      const canvas = document.createElement('canvas');
      canvas.width = 128; canvas.height = 128;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Image processing unavailable.');
      const size = Math.min(bitmap.width, bitmap.height);
      context.drawImage(bitmap, (bitmap.width - size) / 2, (bitmap.height - size) / 2, size, size, 0, 0, 128, 128);
      bitmap.close();
      edit('avatar', canvas.toDataURL('image/jpeg', 0.8));
    } catch { setNotice('Could not read this image. Please choose another.'); }
  }
  return <><PageHeading title="My profile" description="Keep your class and study preferences up to date." />
    <section className="panel form-panel profile-editor"><form className="form-stack" onSubmit={save}>
      <h2>Personal details</h2>
      <label>Profile picture{draft.avatar && <img src={draft.avatar} alt="Profile preview" width={96} height={96} style={{ borderRadius: '50%', objectFit: 'cover' }} />}<input type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void selectPicture(event.target.files?.[0])} /></label>
      {draft.avatar && <div><button type="button" className="button secondary" onClick={() => edit('avatar', '')}>Remove picture</button></div>}
      <label>Display name<input value={draft.name} maxLength={60} required onChange={(event) => edit("name", event.target.value)} /></label>
      {user?.email && <label>Account email<input type="email" value={user.email} readOnly /></label>}
      {user?.email && <p className="notice">{user.emailVerified ? "Email verified" : <>Email verification pending. <button type="button" className="text-link" onClick={async () => {
        try {
          await authRequest("resend?redirect_to=" + encodeURIComponent(window.location.origin + "/login"), "POST", { type: "signup", email: user.email });
          setNotice("If your account needs verification, check your inbox.");
        } catch (error) { setNotice(error instanceof Error ? error.message : "Could not send verification email."); }
      }}>Resend verification</button></>}</p>}
      <h2>Study preferences</h2>
      <div className="grid two"><label>Class<select value={draft.grade} onChange={(event) => edit("grade", event.target.value as Profile["grade"])}>{grades.map((grade) => <option key={grade}>{grade}</option>)}</select></label>
      <label>Preferred language<select value={draft.language} onChange={(event) => edit("language", event.target.value)}><option>English</option><option>Urdu</option></select></label></div>
      {nativeBackend && token && <label>Education board<select value={draft.boardId ?? ""} onChange={(event) => edit("boardId", event.target.value)}>
        <option value="">Select your board</option>
        {boards.map((board) => <option key={board.id} value={board.id}>{board.jurisdiction ? board.jurisdiction + " · " : ""}{board.name}</option>)}
      </select></label>}
      {nativeBackend && token && <label>Curriculum<select value={draft.curriculumId ?? ""} onChange={(event) => edit("curriculumId", event.target.value)}>
        <option value="">Select a published curriculum</option>
        {curricula.map((item) => <option key={item.id} value={item.id}>{[item.education_boards?.countries?.name, item.education_boards?.name, item.grades?.name, item.subjects?.name, item.academic_year, item.version].filter(Boolean).join(" · ")}</option>)}
      </select></label>}
      {catalogError && <p className="notice warning" role="status">{catalogError}</p>}
      <label>About me (optional)<textarea rows={3} value={draft.bio ?? ""} maxLength={profileBioLimit} onChange={(event) => edit("bio", event.target.value)} />
      <small>Share your interests or how you like to study. Leave out contact details. {(draft.bio ?? "").length}/{profileBioLimit}</small></label>
      <label>Learning goal<textarea rows={3} value={draft.goal} maxLength={250} onChange={(event) => edit("goal", event.target.value)} /></label>
      <label className="check"><input type="checkbox" checked={draft.retainTutor} onChange={(event) => edit("retainTutor", event.target.checked)} />Save tutor history on this browser</label>
      {notice && <p className="notice" role="status">{notice}</p>}<div><button className="button primary" disabled={saving}>{saving ? "Saving…" : "Save profile"}</button></div>
    </form></section>
  </>;
}
