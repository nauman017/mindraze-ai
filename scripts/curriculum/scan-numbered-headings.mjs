import { execFile } from "node:child_process";
import { mkdtemp, readFile, realpath, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { createCanvas } from "@napi-rs/canvas";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";

const [book, output, from, through] = process.argv.slice(2);
if (!book || !output || process.platform !== "win32") throw new Error("Usage on Windows: node scripts/curriculum/scan-numbered-headings.mjs <book.pdf> <candidates.jsonl> [first-page] [last-page]");
const first = from === undefined ? 1 : Number(from);
const last = through === undefined ? Infinity : Number(through);
if (!Number.isInteger(first) || first < 1 || (last !== Infinity && !Number.isInteger(last)) || last < first) throw new Error("Specify a valid PDF page range.");

const wasmUrl = path.resolve("node_modules/pdfjs-dist/wasm").replaceAll("\\", "/") + "/";
const bytes = new Uint8Array(await readFile(book));
const tempRoot = await realpath(tmpdir());
const directory = await mkdtemp(path.join(tempRoot, "mindraze-headings-"));
const task = getDocument({ data: bytes, wasmUrl, verbosity: 0 });
try {
  const doc = await task.promise;
  for (let index = first; index <= Math.min(doc.numPages, last); index++) {
    const page = await doc.getPage(index);
    const original = page.getViewport({ scale: 1 });
    const viewport = page.getViewport({ scale: 1350 / original.width });
    const canvas = createCanvas(Math.ceil(viewport.width), Math.ceil(viewport.height));
    await page.render({ canvas, viewport }).promise;
    await writeFile(path.join(directory, `${index}.jpg`), canvas.toBuffer("image/jpeg", 80));
    page.cleanup();
  }
  await promisify(execFile)("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", path.resolve("scripts/curriculum/windows-headings.ps1"), "-ImageDirectory", directory, "-OutputFile", path.resolve(output)]);
  console.log(`Candidate headings saved to ${output}. Verify them against the pages before publishing.`);
} finally {
  await task.destroy();
  const generatedFiles = await realpath(directory);
  if (path.dirname(generatedFiles) === tempRoot && path.basename(generatedFiles).startsWith("mindraze-headings-")) {
    await rm(generatedFiles, { recursive: true, force: true });
  }
}
