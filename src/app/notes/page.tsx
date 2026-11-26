"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { FileImage, FileText, Plus, Upload } from "lucide-react";
import { Empty, PageHeading } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { deleteImages, generateQuestions, getImage, maxNotePages, sourceLines, unavailable, validImage, saveImages } from "@/lib/notes";
import { nativeBackend, serviceConfigured, studyRequest } from "@/lib/services";
import { formats, incrementUsage, subjects, usageAllowance, type Format, type NotePage, type StudyNote, type StudySet, type Subject } from "@/lib/study";

function NoteImage({ owner, page, remote }: { owner: string; page: NotePage; remote?: { token: string; noteId: string; pageNumber: number } }) {
  const [url, setUrl] = useState("");
  const token = remote?.token;
  const noteId = remote?.noteId;
  const pageNumber = remote?.pageNumber;
  useEffect(() => {
    let active = true;
    let objectUrl = "";
    const source = token && noteId ? studyRequest<{ mime: string; base64: string }>("notes/image", { noteId, page: pageNumber }, token).then(({ mime, base64 }) =>
      new Blob([Uint8Array.from(atob(base64), (character) => character.charCodeAt(0))], { type: mime })) : getImage(owner, page.id);
    void source.then((image) => {
      if (active && image) { objectUrl = URL.createObjectURL(image); setUrl(objectUrl); }
    }).catch(() => {});
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [owner, page.id, token, noteId, pageNumber]);
  // These URLs are generated from browser-local files.
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <a href={url} target="_blank" rel="noreferrer" className="note-image"><img src={url} alt={"Open " + page.name} /></a> : <span className="note-image image-unavailable"><FileImage size={24}/></span>;
}

export default function NotesPage() {
  const { user, token, workspace, update, planOptions, syncing } = useWorkspace();
  const owner = user!.id;
  const connected = nativeBackend && !!token;
  const input = useRef<HTMLInputElement>(null);
  const operation = useRef(false);
  const [files, setFiles] = useState<File[]>([]);
  const [subject, setSubject] = useState<Subject>("Mathematics");
  const [selectedId, setSelectedId] = useState("");
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [deleteId, setDeleteId] = useState("");
  const [setId, setSetId] = useState("");
  const selected = workspace.notes.find((item) => item.id === selectedId);
  const currentSet = workspace.sets.find((item) => item.id === setId);

  function saveNote(note: StudyNote) {
    update((previous) => ({ ...previous, notes: previous.notes.map((item) => item.id === note.id ? note : item) }));
  }

  async function processNote(note: StudyNote, pages: File[]) {
    if (!serviceConfigured || !token) {
      saveNote({ ...note, status: "Review required", pages: note.pages.map((page) => ({ ...page, warning: "Automatic extraction is unavailable. Type or paste this page’s text." })) });
      return;
    }
    const processId = crypto.randomUUID();
    saveNote({ ...note, status: "Processing", processId });
    function finish(status: StudyNote["status"], extracted?: NotePage[]) {
      update((previous) => ({
        ...previous,
        notes: previous.notes.map((item) => item.id === note.id && item.processId === processId
          ? { ...item, status, processId: undefined, pages: extracted ?? item.pages }
          : item),
      }));
    }
    try {
      const body = new FormData();
      pages.forEach((page) => body.append("pages", page));
      const result = await studyRequest<{ pages: { text: string; confidence?: number; warning?: string }[] }>("notes/extract", body, token);
      if (!Array.isArray(result.pages) || result.pages.length !== note.pages.length || result.pages.some((page) => typeof page.text !== "string")) throw new Error("Extraction returned an unexpected page count or format.");
      finish("Review required", note.pages.map((page, index) => ({
        ...page, text: result.pages[index].text,
        warning: result.pages[index].warning || (!result.pages[index].text.trim() || (result.pages[index].confidence ?? 1) < 0.7 ? "Low confidence. Compare this text with the image." : undefined),
      })));
    } catch (error) {
      finish("Failed");
      setNotice(error instanceof Error ? error.message : "Extraction failed. Retry or review the pages manually.");
    }
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (operation.current) return;
    const values = new FormData(event.currentTarget);
    const title = String(values.get("title") ?? "").trim();
    if (!title || !files.length) { setNotice("Enter a document name and choose at least one page."); return; }
    if (files.length > maxNotePages) { setNotice("Choose up to " + maxNotePages + " pages."); return; }
    const usage = usageAllowance(workspace, planOptions, "uploads", subject);
    if (!connected && usage.used >= usage.limit) { setNotice("This subject has reached its monthly upload allowance."); return; }
    operation.current = true;
    setBusy(true);
    setNotice("");
    try {
      if (!(await Promise.all(files.map(validImage))).every(Boolean)) { setNotice("Choose JPEG or PNG images up to 5 MB each."); return; }
      if (connected) {
        const body = new FormData();
        body.append("title", title);
        body.append("subject", subject);
        files.forEach((file) => body.append("pages", file));
        const { note } = await studyRequest<{ note: StudyNote }>("notes/extract", body, token);
        update((previous) => ({ ...previous, notes: [note, ...previous.notes] }));
        setSelectedId(note.id);
        setFiles([]);
        setUploading(false);
        setSetId("");
        return;
      }
      const note: StudyNote = {
        id: crypto.randomUUID(), subject, title, status: "Queued",
        pages: files.map((file) => ({ id: crypto.randomUUID(), name: file.name, text: "" })),
      };
      await saveImages(owner, note.pages.map((page, index) => ({ id: page.id, file: files[index] })));
      update((previous) => ({ ...incrementUsage(previous, usage.key), notes: [note, ...previous.notes] }));
      setSelectedId(note.id);
      setFiles([]);
      setUploading(false);
      setSetId("");
      await processNote(note, files);
    } catch (error) { setNotice(connected && error instanceof Error ? error.message : "The browser could not save these images. Check available storage and retry."); }
    finally { operation.current = false; setBusy(false); }
  }

  async function retry(note: StudyNote) {
    if (operation.current) return;
    operation.current = true;
    setNotice("");
    setBusy(true);
    try {
      if (connected && note.revision !== undefined) {
        const { note: updated } = await studyRequest<{ note: StudyNote }>("notes/retry", { noteId: note.id, revision: note.revision }, token);
        saveNote(updated);
        setNotice("Transcription completed. Please review the extracted text.");
        return;
      }
      const pages = await Promise.all(note.pages.map((page) => getImage(owner, page.id)));
      if (pages.some((page) => !page)) throw new Error("Some source images are no longer available.");
      await processNote(note, pages as File[]);
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not retry extraction."); }
    finally { operation.current = false; setBusy(false); }
  }

  async function remove(note: StudyNote) {
    if (operation.current) return;
    operation.current = true;
    setBusy(true);
    try {
      if (connected && note.revision !== undefined) await studyRequest("notes/delete", { noteId: note.id }, token);
      else await deleteImages(owner, note.pages.map((page) => page.id));
      update((previous) => {
        const linked = new Set(previous.sets.filter((set) => set.noteId === note.id).map((set) => "notes-" + set.id));
        return { ...previous, notes: previous.notes.filter((item) => item.id !== note.id), sets: previous.sets.filter((set) => set.noteId !== note.id), attempts: previous.attempts.filter((attempt) => !linked.has(attempt.quizId)) };
      });
      for (const set of workspace.sets.filter((item) => item.noteId === note.id)) sessionStorage.removeItem("mindraze.quiz." + owner + ".notes-" + set.id);
      setDeleteId("");
      setNotice("Document and linked study material deleted.");
    } catch { setNotice("The document could not be deleted. Please retry."); }
    finally { operation.current = false; setBusy(false); }
  }

  return <><PageHeading title="Notes studio" description="Turn reviewed pages into revision material and source-linked practice." action={<button className="button primary" onClick={() => { setUploading(!uploading); setNotice(""); }}><Plus size={19}/> {uploading ? "Close upload" : "Upload notes"}</button>} />
    {notice && <p className="notice" role="status">{notice}</p>}
    {uploading && <section className="panel spaced"><h2>New study document</h2><form className="form-stack" onSubmit={upload}>
      <div className="grid two"><label>Document name<input name="title" required maxLength={90} /></label><label>Subject<select value={subject} onChange={(event) => setSubject(event.target.value as Subject)}>{subjects.map((item) => <option key={item}>{item}</option>)}</select></label></div>
      <div className="upload-zone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); setFiles(Array.from(event.dataTransfer.files)); }}>
        <Upload size={24}/><strong>Choose or drop page images in order</strong><p>JPEG or PNG · up to {maxNotePages} pages · {connected ? "3.5 MiB total" : "5 MB each"}</p><input ref={input} type="file" accept="image/png,image/jpeg" multiple className="sr-only" tabIndex={-1} aria-label="Page images" onChange={(event) => setFiles(Array.from(event.target.files ?? []))} />
        <button className="button secondary" type="button" onClick={() => input.current?.click()}>Choose images</button>
      </div>
      {files.length > 0 && <ol className="clean-list">{files.map((file, index) => <li key={index}>{index + 1}. {file.name}</li>)}</ol>}
      <div><button className="button primary" disabled={busy || !files.length}>{busy ? "Saving…" : "Save and review pages"}</button></div>
    </form></section>}
    <div className="notes-layout">
      <section className="panel document-list"><h2>My documents</h2>
        {workspace.notes.length ? workspace.notes.map((note) => <button key={note.id} className="document-button" aria-pressed={note.id === selectedId} onClick={() => { setSelectedId(note.id); setSetId(""); setNotice(""); setDeleteId(""); }}><span className="feature-icon"><FileText size={19}/></span><span><strong>{note.title}</strong><small>{note.pages.length} {note.pages.length === 1 ? "page" : "pages"} · {note.status}</small></span></button>) : <p>{syncing ? "Loading saved documents…" : "Uploaded documents appear here."}</p>}
      </section>
      <div className="dashboard-main">{selected ? <>
        <section className="panel"><div className="section-heading"><h2>{selected.title}</h2><span className="status-pill" role="status">{selected.status}</span></div>
          <p>{selected.subject} · {selected.pages.length} pages</p>
          {deleteId === selected.id ? <div className="notice warning"><p>Delete this document, its images, and its linked practice history?</p><div className="actions"><button className="button danger" disabled={busy} onClick={() => void remove(selected)}>Delete document</button><button className="button secondary" onClick={() => setDeleteId("")}>Keep document</button></div></div> :
            <button className="text-link danger-text" disabled={busy} onClick={() => setDeleteId(selected.id)}>Delete document</button>}
          {["Failed", "Queued", "Processing"].includes(selected.status) && !busy && <div className="actions"><button className="button secondary" onClick={() => void retry(selected)}>Retry processing</button><button className="button secondary" onClick={() => saveNote({ ...selected, status: "Review required", processId: undefined })}>Enter text manually</button></div>}
          {selected.status === "Review required" && selected.pages.some((page) => !page.text.trim() || page.warning) && !busy && <button className="button secondary" onClick={() => void retry(selected)}>Retry transcription</button>}
        </section>
        <Extraction key={selected.id + "/" + selected.status + "/" + selected.revision} owner={owner} note={selected} busy={busy} remoteToken={connected && selected.revision !== undefined ? token : undefined} onSave={async (pages, status) => {
          if (connected && selected.revision !== undefined) {
            if (operation.current) return;
            operation.current = true;
            setBusy(true);
            try {
              const { note } = await studyRequest<{ note: StudyNote }>("notes/review", { noteId: selected.id, revision: selected.revision, pages: pages.map((page) => page.text) }, token);
              update((previous) => {
                const removed = new Set(previous.sets.filter((set) => set.noteId === selected.id).map((set) => "notes-" + set.id));
                return { ...previous, notes: previous.notes.map((item) => item.id === note.id ? note : item), sets: previous.sets.filter((set) => set.noteId !== selected.id), attempts: previous.attempts.filter((attempt) => !removed.has(attempt.quizId)) };
              });
              setNotice("Reviewed source saved.");
            } catch (error) { setNotice(error instanceof Error ? error.message : "Review could not be saved."); }
            finally { operation.current = false; setBusy(false); }
            return;
          }
          update((previous) => {
            const linked = new Set(previous.sets.filter((set) => set.noteId === selected.id).map((set) => "notes-" + set.id));
            const changed = pages.some((page, index) => page.text !== selected.pages[index].text);
            const next = { ...previous, notes: previous.notes.map((item) => item.id === selected.id ? { ...item, pages, status } : item) };
            return changed ? { ...next, sets: next.sets.filter((item) => item.noteId !== selected.id), attempts: next.attempts.filter((attempt) => !linked.has(attempt.quizId)) } : next;
          });
          setNotice(status === "Completed" ? "Reviewed source saved." : "Draft text saved.");
        }} />
        {selected.status === "Completed" && <Generator key={selected.id + "/" + selected.revision} note={selected} onGenerate={async (set) => {
          if (connected && selected.revision !== undefined) {
            const { set: saved } = await studyRequest<{ set: StudySet }>("notes/generate", { noteId: selected.id, format: set.format, pages: set.pages, count: set.count, difficulty: set.difficulty }, token);
            update((previous) => ({ ...previous, sets: [saved, ...previous.sets] }));
            setSetId(saved.id);
            return { count: saved.questions.length };
          }
          const usage = usageAllowance(workspace, planOptions, "generation", selected.subject);
          if (usage.used >= usage.limit) throw new Error("This subject has reached its monthly generation allowance.");
          if (!set.questions.length) throw new Error(unavailable);
          update((previous) => ({ ...incrementUsage(previous, usage.key), sets: [set, ...previous.sets] }));
          setSetId(set.id);
          return { count: set.questions.length };
        }} />}
        {workspace.sets.some((set) => set.noteId === selected.id) && <section className="panel"><h2>Saved study sets</h2><div className="actions">{workspace.sets.filter((set) => set.noteId === selected.id).map((set) => <button key={set.id} className="button secondary" aria-pressed={set.id === setId} onClick={() => setSetId(set.id)}>{set.format} · {set.questions.length}</button>)}</div></section>}
        {currentSet && <section className="panel"><div className="section-heading"><h2>{currentSet.format}</h2><span className="status-pill">{currentSet.questions.length} items</span></div>
          <div className="actions">{currentSet.format !== "Revision notes" && <Link className="button primary" href={"/practice?set=" + currentSet.id}>Start quiz</Link>}
            <button className="button secondary" onClick={async () => {
              try {
                if (connected && selected.revision !== undefined) await studyRequest("notes/discard", { setId: currentSet.id }, token);
              } catch (error) {
                setNotice(error instanceof Error ? error.message : "Could not discard this study set.");
                return;
              }
              update((previous) => ({ ...previous, sets: previous.sets.filter((item) => item.id !== currentSet.id), attempts: previous.attempts.filter((item) => item.quizId !== "notes-" + currentSet.id) }));
              sessionStorage.removeItem("mindraze.quiz." + owner + ".notes-" + currentSet.id);
              setSetId("");
              setNotice("Study set and any linked quiz attempts removed.");
            }}>Discard set</button></div>
          <ol className="review-list">{currentSet.questions.map((question) => <li key={question.id}>{currentSet.format !== "Revision notes" && <strong>{question.prompt}</strong>}<p>{question.answer}</p><details><summary>Source · page {question.page}</summary><blockquote>{question.excerpt}</blockquote></details></li>)}</ol>
        </section>}
      </> : <Empty title="Start with your own notes">Upload readable pages, or select a document to review its text and generate a study set.</Empty>}</div>
    </div>
  </>;
}

function Extraction({ owner, note, busy, remoteToken, onSave }: { owner: string; note: StudyNote; busy: boolean; remoteToken?: string; onSave: (pages: NotePage[], status: StudyNote["status"]) => void }) {
  const [pages, setPages] = useState(note.pages);
  const pending = note.status === "Queued" || note.status === "Processing";
  const isEdited = pages.some((page, index) => page.text !== note.pages[index].text);
  return <section className="panel"><h2>Extraction review</h2><p>Compare each page with the image. Leave unreadable pages blank or mark uncertain text with [?]. Changing reviewed text removes its generated sets and linked attempts.</p>
    {pages.map((page, index) => <div className="extraction-row" key={page.id}>
      <NoteImage owner={owner} page={page} remote={remoteToken ? { token: remoteToken, noteId: note.id, pageNumber: index + 1 } : undefined} /><div className="form-stack"><label>Page {index + 1} · {page.name}<textarea value={page.text} rows={4} maxLength={16000} disabled={pending || busy} onChange={(event) => setPages((current) => current.map((item) => item.id === page.id ? { ...item, text: event.target.value } : item))} /></label>
      {page.warning && <p className="notice warning">{page.warning}</p>}</div>
    </div>)}
    <div className="actions">
      <button className="button primary" disabled={pending || busy || !pages.some((page) => page.text.trim()) || (note.status === "Completed" && !isEdited)} onClick={() => onSave(pages.map((page) => ({ ...page, warning: !page.text.trim() || page.text.includes("[?]") ? "Unreadable or uncertain text will be skipped during generation." : undefined })), "Completed")}>Confirm reviewed text</button>
      {!remoteToken && <button className="button secondary" disabled={!isEdited || pending || busy} onClick={() => onSave(pages, "Review required")}>Save draft</button>}
    </div>
  </section>;
}

function Generator({ note, onGenerate }: { note: StudyNote; onGenerate: (set: StudySet) => Promise<{ count: number }> }) {
  const [pages, setPages] = useState(note.pages.flatMap((page, index) => page.text.trim() ? [index + 1] : []));
  const [format, setFormat] = useState<Format>("MCQ");
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState("Standard");
  const [notice, setNotice] = useState("");
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [match, setMatch] = useState<{ page: number; excerpt: string }[] | null>(null);
  async function generate(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    const questions = note.revision === undefined ? generateQuestions(note, pages, format, count, difficulty, revision) : [];
    try {
      const result = await onGenerate({ id: crypto.randomUUID(), noteId: note.id, title: note.title + " · " + format, subject: note.subject, format, count, difficulty, pages, questions });
      setRevision(revision + 1);
      setNotice(result.count < count ? "Created " + result.count + " supported items from the selected pages." : "Study set generated.");
    } catch (error) { setNotice(error instanceof Error ? error.message : "Could not generate a study set."); }
    finally { setBusy(false); }
  }
  return <section className="panel"><h2>Question generator</h2><p>Practice items use excerpts from the selected, reviewed pages.</p>
    <form className="form-stack" onSubmit={generate}>
      <fieldset><legend>Source pages</legend><div className="choice-row">{note.pages.map((page, index) => <label className="check" key={page.id}><input type="checkbox" checked={pages.includes(index + 1)} disabled={!page.text.trim()} onChange={(event) => { setPages(event.target.checked ? [...pages, index + 1] : pages.filter((item) => item !== index + 1)); setMatch(null); }} />Page {index + 1}</label>)}</div></fieldset>
      <div className="grid three"><label>Format<select value={format} onChange={(event) => setFormat(event.target.value as Format)}>{formats.map((item) => <option key={item}>{item}</option>)}</select></label><label>Count<input type="number" min={1} max={15} value={count || ""} required onChange={(event) => setCount(Number(event.target.value))} /></label><label>Difficulty<select value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option>Basic</option><option>Standard</option><option>Challenging</option></select></label></div>
      <div><button className="button primary" disabled={busy || !pages.length}>{busy ? "Generating…" : revision ? "Generate another set" : "Generate study set"}</button></div>
      {notice && <p className="notice" role="status">{notice}</p>}
    </form>
    <form className="form-stack lookup" onSubmit={(event) => {
      event.preventDefault();
      const phrase = String(new FormData(event.currentTarget).get("phrase") ?? "").trim().toLowerCase();
      setMatch(phrase.length > 2 ? sourceLines(note, pages).filter((line) => line.excerpt.toLowerCase().includes(phrase)).slice(0, 5) : []);
    }}>
      <label>Find evidence in selected pages<input name="phrase" placeholder="Enter a word or exact phrase" required minLength={3} /></label><div><button className="button secondary" disabled={!pages.length}>Find matching excerpts</button></div>
      {match && <output>{match.length ? match.map((item, index) => <span className="notice" key={index}>Page {item.page} · {item.excerpt}</span>) : unavailable}</output>}
    </form>
  </section>;
}
