"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, FileImage, FileText, ListChecks, Plus, ScanLine, Upload } from "lucide-react";
import { PageHeading, ProcessingStatus } from "@/components/ui";
import { useWorkspace } from "@/components/workspace";
import { StudyInline, TutorMarkdown } from "@/components/tutor-markdown";
import { deleteImages, exceedsNoteUploadLimit, generateQuestions, getImage, maxNotePageCharacters, maxNotePages, noteUploadLimit, noteUploadTooLarge, prepareImage, sourceLines, unavailable, validImage, saveImages } from "@/lib/notes";
import { nativeBackend, serviceConfigured, studyFile, studyRequest } from "@/lib/services";
import { formats, incrementUsage, subjects, usageAllowance, type Format, type NotePage, type StudyNote, type StudySet, type Subject } from "@/lib/study";

function NoteImage({ owner, page, remote, wholeDocument = false }: { owner: string; page: NotePage; remote?: { token: string; noteId: string; pageNumber: number }; wholeDocument?: boolean }) {
  const [url, setUrl] = useState("");
  const [mime, setMime] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  const token = remote?.token;
  const noteId = remote?.noteId;
  const pageNumber = remote?.pageNumber;
  useEffect(() => {
    let active = true;
    let objectUrl = "";
    const source = token && noteId ? studyFile("notes/image", { noteId, page: pageNumber }, token) : getImage(owner, page.id);
    void source.then((image) => {
      if (active && image) { objectUrl = URL.createObjectURL(image); setMime(image.type); setUrl(objectUrl); }
      else if (active) setUnavailable(true);
    }).catch(() => { if (active) setUnavailable(true); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [owner, page.id, token, noteId, pageNumber]);
  if (wholeDocument) return url ? <a href={url} target="_blank" rel="noreferrer" className="button secondary">Open original document</a>
    : <p className="meta-line" role="status">{unavailable ? "The original document could not be loaded." : "Loading original document…"}</p>;
  // These URLs are generated from browser-local files.
  // eslint-disable-next-line @next/next/no-img-element
  return url ? <a href={url} target="_blank" rel="noreferrer" className="note-image">{mime.startsWith("image/") ? <img src={url} alt={"Open " + page.name} /> : <span>Open document</span>}</a> : <span className="note-image image-unavailable"><FileImage size={24}/></span>;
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
  const [uploadPending, setUploadPending] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [deleteId, setDeleteId] = useState("");
  const [setId, setSetId] = useState("");
  const uploadTooLarge = exceedsNoteUploadLimit(files);
  const uploadWarning = uploadTooLarge ? noteUploadTooLarge : uploadError;
  const selected = workspace.notes.find((item) => item.id === selectedId);
  const currentSet = workspace.sets.find((item) => item.id === setId && item.noteId === selectedId);
  const stage = !selected ? 0 : selected.status !== "Completed" ? 1 : workspace.sets.some((set) => set.noteId === selected.id) ? 3 : 2;

  function saveNote(note: StudyNote) {
    update((previous) => ({ ...previous, notes: previous.notes.map((item) => item.id === note.id ? note : item) }));
  }

  function selectFiles(selection: FileList) {
    if (operation.current) return;
    setFiles(Array.from(selection));
    setUploadError("");
  }

  async function processNote(note: StudyNote, pages: File[]) {
    if (!serviceConfigured || !token) {
      saveNote({ ...note, status: "Review required", pages: note.pages.map((page) => ({ ...page, warning: "Sign in with your student account and upload this image again to use automatic transcription." })) });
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
    if (operation.current || uploadTooLarge) return;
    const values = new FormData(event.currentTarget);
    const title = String(values.get("title") ?? "").trim();
    if (!title || !files.length) { setUploadError("Enter a document name and choose at least one page."); return; }
    if (user?.demo) { setUploadError("Sign in with your student account to upload notes and use automatic transcription."); return; }
    if (files.length > maxNotePages) { setUploadError("Choose up to " + maxNotePages + " pages."); return; }
    const usage = usageAllowance(workspace, planOptions, "uploads", subject);
    if (!connected && usage.used >= usage.limit) { setUploadError("This subject has reached its monthly upload allowance."); return; }
    operation.current = true;
    setBusy(true);
    setUploadPending(true);
    setNotice("");
    setUploadError("");
    try {
      const isDocument = files.length === 1 && /\.(pdf|docx)$/i.test(files[0].name);
      if (isDocument && !connected) { setUploadError("Sign in to upload PDF and Word documents."); return; }
      if (!isDocument && files.some((file) => file.type !== "image/jpeg" && file.type !== "image/png")) { setUploadError("Choose JPEG or PNG images, or one PDF or DOCX document."); return; }
      const prepared = isDocument ? files : await Promise.all(files.map(prepareImage));
      if (!isDocument && !(await Promise.all(prepared.map(validImage))).every(Boolean)) { setUploadError("Choose JPEG or PNG images, or one PDF or DOCX document."); return; }
      if (connected) {
        if (exceedsNoteUploadLimit(prepared)) {
          setUploadError(noteUploadTooLarge);
          return;
        }
        const body = new FormData();
        body.append("title", title);
        body.append("subject", subject);
        if (values.get("scanPdf") === "on") body.append("scanPdf", "on");
        prepared.forEach((file) => body.append("pages", file));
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
        pages: prepared.map((file) => ({ id: crypto.randomUUID(), name: file.name, text: "" })),
      };
      await saveImages(owner, note.pages.map((page, index) => ({ id: page.id, file: prepared[index] })));
      update((previous) => ({ ...incrementUsage(previous, usage.key), notes: [note, ...previous.notes] }));
      setSelectedId(note.id);
      setFiles([]);
      setUploading(false);
      setSetId("");
      await processNote(note, prepared);
    } catch (error) { setUploadError(connected && error instanceof Error ? error.message : "The browser could not save these images. Check available storage and retry."); }
    finally { operation.current = false; setBusy(false); setUploadPending(false); }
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
        setNotice(updated.pages.some((page) => page.warning) ? "Some pages need attention. Review the page warnings and text." : "Transcription completed. Please review the extracted text.");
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

  return <><PageHeading title="Notes studio" description="Turn reviewed pages into revision material and source-linked practice." action={<button className="button primary" type="button" disabled={uploadPending} aria-expanded={uploading} onClick={() => { setUploading(!uploading); setNotice(""); }}><Plus size={19} aria-hidden /> {uploading ? "Close upload" : "Upload notes"}</button>} />
    <ol className="notes-workflow" aria-label="Notes Studio workflow">
      {[{ label: "Upload a document", Icon: Upload }, { label: "Review extracted text", Icon: ScanLine }, { label: "Build a study set", Icon: ListChecks }].map(({ label, Icon }, index) => <li key={label} aria-current={index === stage ? "step" : undefined} data-done={index < stage}>
        <span className="workflow-icon">{index < stage ? <Check size={17} aria-hidden /> : <Icon size={17} aria-hidden />}</span>
        <span>{label}{index < stage && <span className="sr-only"> completed</span>}</span>
      </li>)}
    </ol>
    {user?.demo && <p className="notice warning">Automatic transcription and AI question generation require a student account. <Link href="/login?next=%2Fnotes">Sign in</Link> to upload your notes.</p>}
    {notice && <p className="notice" role="status">{notice}</p>}
    {uploading && <section className="panel spaced note-upload"><h2>New study document</h2><form className="form-stack" aria-busy={uploadPending} onSubmit={upload}>
      <p className="meta-line">The AI service processes pages for transcription and uses reviewed text to build study sets. Remove names, contact details and other personal information before uploading.</p>
      <div className="grid two"><label>Document name<input name="title" required maxLength={90} /></label><label>Subject<select value={subject} onChange={(event) => setSubject(event.target.value as Subject)}>{subjects.map((item) => <option key={item}>{item}</option>)}</select></label></div>
      <div className="upload-zone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => { event.preventDefault(); selectFiles(event.dataTransfer.files); }}>
        <Upload size={24}/><strong>Choose images or a document</strong><p>JPEG, PNG, PDF or DOCX · up to {maxNotePages} pages · {noteUploadLimit} total</p><input ref={input} type="file" accept="image/png,image/jpeg,application/pdf,.pdf,.docx" multiple className="sr-only" tabIndex={-1} aria-label="Study files" disabled={busy} onChange={(event) => {
          if (event.currentTarget.files) selectFiles(event.currentTarget.files);
          event.currentTarget.value = "";
        }} />
        <button className="button secondary" type="button" disabled={busy} aria-describedby={uploadWarning ? "note-upload-warning" : undefined} onClick={() => input.current?.click()}>Choose files</button>
      </div>
      {files.length > 0 && <ol className="clean-list">{files.map((file, index) => <li key={index}>{index + 1}. {file.name}</li>)}</ol>}
      {uploadWarning && <p id="note-upload-warning" className="notice warning" role="alert">{uploadWarning}</p>}
      {files.length === 1 && /\.pdf$/i.test(files[0].name) && <label className="check"><input type="checkbox" name="scanPdf" />Use OCR on every page (handwriting or mixed text)</label>}
      <div><button className="button primary" disabled={busy || !files.length || uploadTooLarge}>{uploadPending ? "Processing document…" : "Save and review pages"}</button></div>
    </form>{uploadPending && <ProcessingStatus>{connected ? "Reading the document and preparing its pages for review…" : "Saving the original pages…"}</ProcessingStatus>}</section>}
    <div className="notes-layout">
      <section className="panel document-list"><h2>My documents</h2>
        {workspace.notes.length ? workspace.notes.map((note) => <button key={note.id} className="document-button" aria-pressed={note.id === selectedId} onClick={() => { setSelectedId(note.id); setSetId(""); setNotice(""); setDeleteId(""); }}><span className="feature-icon"><FileText size={19} aria-hidden /></span><span><strong>{note.title}</strong><small>{note.pages.length} {note.pages.length === 1 ? "page" : "pages"} · {note.status}</small></span></button>) : syncing ? <ProcessingStatus>Loading saved documents…</ProcessingStatus> : <p>Uploaded documents appear here.</p>}
      </section>
      <div className="dashboard-main">{selected ? <>
        <section className="panel note-record"><div className="section-heading"><h2>{selected.title}</h2><span className={"status-pill" + (selected.status === "Completed" ? " good" : selected.status === "Failed" ? " bad" : "")} role="status">{selected.status}</span></div>
          <p>{selected.subject} · {selected.pages.length} pages</p>
          {selected.status === "Processing" && busy && <ProcessingStatus>Transcribing the saved pages…</ProcessingStatus>}
          {deleteId === selected.id ? <div className="notice warning"><p>Delete this document, its images, and its linked practice history?</p><div className="actions"><button className="button danger" disabled={busy} onClick={() => void remove(selected)}>Delete document</button><button className="button secondary" onClick={() => setDeleteId("")}>Keep document</button></div></div> :
            <button className="text-link danger-text" disabled={busy} onClick={() => setDeleteId(selected.id)}>Delete document</button>}
          {["Failed", "Queued", "Processing"].includes(selected.status) && !busy && <div className="actions"><button className="button secondary" onClick={() => void retry(selected)}>Retry processing</button><button className="button secondary" onClick={() => saveNote({ ...selected, status: "Review required", processId: undefined })}>Enter text manually</button></div>}
          {selected.status === "Review required" && selected.pages.some((page) => (!page.text.trim() || page.warning) && !page.name.startsWith("Word section ") && page.name !== "Word document") && !busy && <button className="button secondary" onClick={() => void retry(selected)}>Retry transcription</button>}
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
        {selected.status === "Completed" && <Generator key={selected.id + "/" + selected.revision} note={selected} blocked={busy} onGenerate={async (set) => {
          if (operation.current) throw new Error("Wait for the current Notes Studio operation to finish.");
          operation.current = true;
          setBusy(true);
          try {
            if (selected.revision !== undefined) {
              if (!connected) throw new Error("Sign in again to generate a study set from this document.");
              const { set: saved } = await studyRequest<{ set: StudySet }>("notes/generate", { noteId: selected.id, revision: selected.revision, format: set.format, pages: set.pages, count: set.count, difficulty: set.difficulty }, token);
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
          } finally { operation.current = false; setBusy(false); }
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
          <ol className="review-list">{currentSet.questions.map((question) => <li key={question.id}><strong><StudyInline text={question.prompt} /></strong>
            {question.options && <ul>{question.options.map((option) => <li key={option}><StudyInline text={option} /></li>)}</ul>}
            <p>{currentSet.format !== "Revision notes" && <strong>Answer </strong>}<StudyInline text={question.answer} /></p>
            {question.explanation && <p><StudyInline text={question.explanation} /></p>}
            <details><summary>Source · page {question.page}</summary><blockquote>{question.excerpt && <StudyInline text={question.excerpt} />}</blockquote></details></li>)}</ol>
        </section>}
      </> : <section className="notes-empty"><span className="feature-icon"><FileText size={28} aria-hidden /></span><h2>Start with your own notes</h2><p>Upload a document or choose one from your library. Review the extracted text before you turn it into a study set.</p></section>}</div>
    </div>
  </>;
}

function Extraction({ owner, note, busy, remoteToken, onSave }: { owner: string; note: StudyNote; busy: boolean; remoteToken?: string; onSave: (pages: NotePage[], status: StudyNote["status"]) => void }) {
  const [pages, setPages] = useState(note.pages);
  const pending = note.status === "Queued" || note.status === "Processing";
  const isEdited = pages.some((page, index) => page.text !== note.pages[index].text);
  const documentToken = pages.length && /^(PDF page \d+|Word section \d+|Word document)$/.test(pages[0].name) ? remoteToken : undefined;
  return <section className="panel"><h2>Extraction review</h2><p>Compare extracted text with your source. Word files are divided into text sections. Leave unreadable passages blank or mark uncertain text with [?]. Changing reviewed text removes its generated sets and linked attempts.</p>
    {documentToken && <div className="actions"><NoteImage wholeDocument owner={owner} page={pages[0]} remote={{ token: documentToken, noteId: note.id, pageNumber: 1 }} /></div>}
    {pages.map((page, index) => <div className={documentToken ? "extraction-row document-page" : "extraction-row"} key={page.id}>
      {!documentToken && <NoteImage owner={owner} page={page} remote={remoteToken ? { token: remoteToken, noteId: note.id, pageNumber: index + 1 } : undefined} />}<div className="form-stack">
      <ExtractionText label={`Page ${index + 1} · ${page.name}`} text={page.text} disabled={pending || busy} onChange={(text) => setPages((current) => current.map((item) => item.id === page.id ? { ...item, text } : item))} />
      {page.warning && <p className="notice warning">{page.warning.startsWith("Automatic extraction is unavailable.") ? "Sign in with your student account and upload this image again to use automatic transcription." : page.warning}</p>}</div>
    </div>)}
    <div className="actions">
      <button className="button primary" disabled={pending || busy || !pages.some((page) => page.text.trim()) || (note.status === "Completed" && !isEdited)} onClick={() => onSave(pages.map((page) => ({ ...page, warning: !page.text.trim() || page.text.includes("[?]") ? "Unreadable or uncertain text will be skipped during generation." : undefined })), "Completed")}>Confirm reviewed text</button>
      {!remoteToken && <button className="button secondary" disabled={!isEdited || pending || busy} onClick={() => onSave(pages, "Review required")}>Save draft</button>}
    </div>
  </section>;
}

function ExtractionText({ label, text, disabled, onChange }: { label: string; text: string; disabled: boolean; onChange: (text: string) => void }) {
  const [editing, setEditing] = useState(!text.trim());
  const hasText = Boolean(text.trim());
  return <>
    <div className="section-heading"><strong>{label}</strong>{hasText && <button type="button" className="button secondary" disabled={disabled} onClick={() => setEditing(!editing)}>{editing ? "Preview text" : "Edit text"}</button>}</div>
    {editing || !hasText ? <textarea aria-label={label} value={text} rows={4} maxLength={maxNotePageCharacters} disabled={disabled} onChange={(event) => {
      setEditing(true);
      onChange(event.target.value);
    }} /> : <div className="extraction-preview" dir="auto" tabIndex={0} role="region" aria-label={label + " preview"}><TutorMarkdown text={text} /></div>}
  </>;
}

function Generator({ note, blocked, onGenerate }: { note: StudyNote; blocked: boolean; onGenerate: (set: StudySet) => Promise<{ count: number }> }) {
  const sourcePages = [...new Set(sourceLines(note, note.pages.map((_, index) => index + 1)).map(({ page }) => page))];
  const [pages, setPages] = useState(sourcePages);
  const [format, setFormat] = useState<Format>("MCQ");
  const [count, setCount] = useState(5);
  const [difficulty, setDifficulty] = useState("Standard");
  const [notice, setNotice] = useState("");
  const [failed, setFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [match, setMatch] = useState<{ page: number; excerpt: string }[] | null>(null);
  async function generate(event: FormEvent) {
    event.preventDefault();
    if (busy || blocked || !pages.length) return;
    setBusy(true);
    setNotice("");
    setFailed(false);
    const questions = note.revision === undefined ? generateQuestions(note, pages, format, count, difficulty, revision) : [];
    try {
      const result = await onGenerate({ id: crypto.randomUUID(), noteId: note.id, title: note.title + " · " + format, subject: note.subject, format, count, difficulty, pages, questions });
      setRevision(revision + 1);
      setNotice(result.count < count ? "Created " + result.count + " supported items from the selected pages." : "Study set generated.");
    } catch (error) { setFailed(true); setNotice(error instanceof Error ? error.message : "Could not generate a study set."); }
    finally { setBusy(false); }
  }
  return <section className="panel note-generator"><h2>Build a study set</h2><p>Choose reviewed pages and a question format. Each item links to the passage that supports its answer.</p>
    <form className="form-stack" aria-busy={busy} onSubmit={generate}>
      <fieldset className="note-source-picker" disabled={busy || blocked}><legend>Source pages</legend><p>{pages.length} of {note.pages.length} selected</p><div className="choice-row">{note.pages.map((page, index) => <label className="check" key={page.id}><input type="checkbox" checked={pages.includes(index + 1)} disabled={!sourcePages.includes(index + 1)} onChange={(event) => { setPages(event.target.checked ? [...pages, index + 1] : pages.filter((item) => item !== index + 1)); setMatch(null); }} />Page {index + 1}</label>)}</div></fieldset>
      <div className="grid three"><label>Format<select disabled={busy || blocked} value={format} onChange={(event) => setFormat(event.target.value as Format)}>{formats.map((item) => <option key={item}>{item}</option>)}</select></label><label>{format === "Revision notes" ? "Item count" : "Question count"}<input disabled={busy || blocked} type="number" min={1} max={15} value={count || ""} required onChange={(event) => setCount(Number(event.target.value))} /></label><label>Difficulty<select disabled={busy || blocked} value={difficulty} onChange={(event) => setDifficulty(event.target.value)}><option>Basic</option><option>Standard</option><option>Challenging</option></select></label></div>
      <div><button className="button primary" disabled={busy || blocked || !pages.length}>{busy ? "Generating…" : revision ? "Generate another set" : "Generate study set"}</button></div>
      {!sourcePages.length && <p className="notice warning">Add a readable sentence in Extraction review and confirm it to generate a study set.</p>}
      {notice && !busy && <p className={"notice" + (failed ? " error" : "")} role={failed ? "alert" : "status"}>{notice}</p>}
    </form>
    {busy && <ProcessingStatus>Building questions from the selected pages and checking their sources…</ProcessingStatus>}
    <form className="form-stack lookup" onSubmit={(event) => {
      event.preventDefault();
      const phrase = String(new FormData(event.currentTarget).get("phrase") ?? "").trim().toLowerCase();
      setMatch(phrase.length > 2 ? sourceLines(note, pages).filter((line) => line.excerpt.toLowerCase().includes(phrase)).slice(0, 5) : []);
    }}>
      <label>Find evidence in selected pages<input name="phrase" placeholder="Enter a word or exact phrase" required minLength={3} /></label><div><button className="button secondary" disabled={!pages.length}>Find matching excerpts</button></div>
      {match && <output>{match.length ? match.map((item, index) => <span className="notice" key={index}>Page {item.page} · <StudyInline text={item.excerpt} /></span>) : unavailable}</output>}
    </form>
  </section>;
}
