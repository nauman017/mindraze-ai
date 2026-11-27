import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const pdfjs = await import(pathToFileURL(path.resolve("node_modules/pdfjs-dist/legacy/build/pdf.mjs")).href);
const asset = (d) => path.join(process.cwd(), "node_modules", "pdfjs-dist", d).replaceAll("\\", "/") + "/";
const cacheDir = path.resolve("Curriculum/.ocr");

const file = "Curriculum/Pakistan Punjab Board/9th Class/Computer-9 complete_compressed.pdf";
const data = new Uint8Array(await fs.readFile(path.resolve(file)));
const loading = pdfjs.getDocument({ data, useSystemFonts: true, cMapUrl: asset("cmaps"), cMapPacked: true, standardFontDataUrl: asset("standard_fonts"), wasmUrl: asset("wasm") });
const pdf = await loading.promise;

// contents from OCR cache
const files = await fs.readdir(cacheDir);
const match = files.find((f) => f.endsWith("__page-2.json") && f.includes("Computer-9"));
const cacheFile = path.join(cacheDir, match);
const cached = JSON.parse(await fs.readFile(cacheFile, "utf8"));
const contentsText = cached.text;

// parse chapters: "| 1 | Introduction to Systems | 1 |"
const chapters = [];
for (const line of contentsText.split(/\n/)) {
  const m = line.match(/\|\s*(\d+)\s*\|\s*(.+?)\s*\|\s*(\d+)\s*\|/);
  if (m) chapters.push({ number: m[1], title: m[2].trim(), startPage: Number(m[3]) });
}

// extract headings
const headings = [];
for (let i = 1; i <= pdf.numPages; i++) {
  const page = await pdf.getPage(i);
  const content = await page.getTextContent();
  const lines = [];
  let line = "";
  for (const item of content.items) {
    if (!("str" in item)) continue;
    line += item.str + (item.hasEOL ? "\n" : " ");
    if (item.hasEOL) { lines.push(line.trim()); line = ""; }
  }
  if (line.trim()) lines.push(line.trim());
  for (const l of lines) {
    if (/^\d+\.\d+(\.\d+)?\s+\S/.test(l)) headings.push({ page: i, text: l.replace(/\s+/g, " ").trim() });
  }
}

for (const ch of chapters) {
  ch.topics = headings
    .filter((h) => h.text.startsWith(ch.number + "."))
    .map((h) => ({ number: h.text.match(/^(\d+\.\d+(?:\.\d+)?)/)[1], title: h.text.replace(/^\d+\.\d+(?:\.\d+)?\s*/, "") }));
  const seen = new Set();
  ch.topics = ch.topics.filter((t) => {
    const key = t.number + "|" + t.title;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

const jsonPath = path.resolve("docs/curriculum/extracted", "Computer-9_complete_compressed.pdf.curriculum.json");
const existing = JSON.parse(await fs.readFile(jsonPath, "utf8"));
existing.chapters = chapters.map((ch) => ({ number: ch.number, title: ch.title, page: String(ch.startPage), topics: ch.topics }));
await fs.writeFile(jsonPath, JSON.stringify(existing, null, 2));
console.log("Computer 9 ->", existing.chapters.length, "chapters,", existing.chapters.reduce((n, c) => n + (c.topics?.length ?? 0), 0), "topics");

await loading.destroy();
