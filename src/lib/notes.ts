import type { Format, Question, StudyNote } from "./study";

export const unavailable = "This information is not available in your uploaded notes.";
export const maxNotePages = 8;
export const maxNotePageCharacters = 16_000;
// A single UTF-16 code unit can occupy six bytes if escaped in JSON.
export const maxNoteReviewBytes = maxNotePages * maxNotePageCharacters * 6 + 1024;
export const maxNoteUploadBytes = 3.5 * 1024 * 1024;
export const noteUploadLimit = "3.5 MiB";
export const noteUploadTooLarge = `The selected files exceed the ${noteUploadLimit} total limit. Compress or split the document, or choose smaller or fewer images.`;
export const maxPageBytes = 5 * 1024 * 1024;
export const maxStoredBytes = 3_670_016;

export function exceedsNoteUploadLimit(files: readonly Pick<File, "size">[]) {
  return files.reduce((total, file) => total + file.size, 0) > maxNoteUploadBytes;
}

export async function prepareImage(file: File) {
  if (file.type === "image/jpeg" && file.size <= maxStoredBytes) return file;
  if (typeof createImageBitmap !== "function") {
    if (file.size <= maxStoredBytes) return file;
    throw new Error("This image is too large. Compress it below 3.5 MB and try again.");
  }
  const bitmap = await createImageBitmap(file);
  try {
    let scale = Math.min(1, 2400 / Math.max(bitmap.width, bitmap.height));
    for (let attempt = 0; attempt < 5; attempt++) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      const context = canvas.getContext("2d");
      if (!context) throw new Error("The browser could not prepare this image.");
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.86 - attempt * 0.1));
      if (blob && blob.size <= maxStoredBytes) {
        return new File([blob], file.name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
      }
      scale *= 0.8;
    }
  } finally { bitmap.close(); }
  throw new Error("This image could not be compressed below 3.5 MB. Reduce its size and try again.");
}

export async function validImage(file: File) {
  if (!file.size || file.size > maxPageBytes) return false;
  const header = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (file.type === "image/png") return header.join(",") === "137,80,78,71,13,10,26,10";
  return file.type === "image/jpeg" && header[0] === 255 && header[1] === 216 && header[2] === 255;
}

function openFiles() {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("mindraze-note-images", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("pages");
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function fileTransaction<T>(mode: IDBTransactionMode, operation: (pages: IDBObjectStore) => T) {
  const database = await openFiles();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = database.transaction("pages", mode);
      const value = operation(transaction.objectStore("pages"));
      transaction.oncomplete = () => resolve(value);
      transaction.onabort = () => reject(transaction.error ?? new Error("Image storage could not complete the operation."));
      transaction.onerror = () => reject(transaction.error);
    });
  } finally { database.close(); }
}

export function saveImages(owner: string, pages: { id: string; file: File }[]) {
  return fileTransaction("readwrite", (store) => { for (const page of pages) store.put(page.file, owner + "/" + page.id); });
}

export async function getImage(owner: string, id: string) {
  const request = await fileTransaction("readonly", (store) => store.get(owner + "/" + id));
  return request.result as File | undefined;
}

export function deleteImages(owner: string, ids: string[]) {
  return fileTransaction("readwrite", (store) => { for (const id of ids) store.delete(owner + "/" + id); });
}

export function sourceLines(note: StudyNote, pages: number[], fullPassages = false) {
  const sentenceBreak = /(?<=[.!?])\s+(?=[\p{Lu}\p{N}])|\n+/u;
  return note.pages.flatMap((page, index) => pages.includes(index + 1) ? (fullPassages
    ? page.text.includes("[?]")
      ? page.text.split(/\n\s*\n/u).flatMap((paragraph) => paragraph.includes("[?]") ? paragraph.split(sentenceBreak) : [paragraph])
      : [page.text]
    : page.text.split(sentenceBreak)).map((text) => ({
    page: index + 1, excerpt: text.trim(),
  })).filter(({ excerpt }) => excerpt.length >= 18 && !excerpt.includes("[?]")) : []);
}

export function generateQuestions(note: StudyNote, pages: number[], format: Format, count: number, difficulty: string, revision = 0): Question[] {
  const lines = sourceLines(note, pages);
  const words = [...new Set(lines.flatMap(({ excerpt }) => excerpt.match(/\p{L}{4,}/gu) ?? []).map((word) => word.toLowerCase()))];
  const sorted = [...lines].sort((a, b) => difficulty === "Challenging" ? b.excerpt.length - a.excerpt.length : a.excerpt.length - b.excerpt.length);
  const start = sorted.length ? revision % sorted.length : 0;
  return [...sorted.slice(start), ...sorted.slice(0, start)].flatMap(({ page, excerpt }, index): Question[] => {
    const base = { id: String(index + 1), page, excerpt, explanation: "Check the wording against the reviewed source excerpt." };
    if (format === "Revision notes") return [{ ...base, prompt: "Key excerpt", answer: excerpt }];
    if (format === "True or false") {
      const alternate = lines.find((line) => line.page !== page && !note.pages[page - 1].text.includes(line.excerpt));
      const falseItem = index % 2 === 1 && alternate;
      return [{ ...base, ...(falseItem ? { page: alternate.page, excerpt: alternate.excerpt } : {}), prompt: "This exact excerpt appears on page " + page + ": “" + (falseItem ? alternate.excerpt : excerpt) + "”", answer: falseItem ? "False" : "True", options: ["True", "False"] }];
    }
    if (format === "Short answer" || format === "Long answer") {
      const first = excerpt.split(/\s+/).slice(0, 4).join(" ");
      return [{ ...base, prompt: format === "Short answer" ? "What point is made in the passage beginning “" + first + "…”?" : "Explain the point in the passage beginning “" + first + "…” in your own words. Include the supporting detail from the source.", answer: excerpt, subjective: true }];
    }
    const target = [...(excerpt.match(/\p{L}{4,}/gu) ?? [])].sort((a, b) => b.length - a.length)[0];
    if (!target) return [];
    const location = excerpt.indexOf(target);
    const prompt = excerpt.slice(0, location) + "_____" + excerpt.slice(location + target.length);
    if (format === "Fill in the blank") return [{ ...base, prompt, answer: target }];
    const distractors = words.filter((word) => word !== target.toLowerCase() && !excerpt.toLowerCase().includes(word)).slice(0, 3);
    if (distractors.length < 3) return [];
    const options = [...distractors];
    options.splice(index % 4, 0, target);
    return [{ ...base, prompt, answer: target, options }];
  }).slice(0, count);
}
