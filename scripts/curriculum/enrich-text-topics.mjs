#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const pdfjs = await import(pathToFileURL(path.resolve("node_modules/pdfjs-dist/legacy/build/pdf.mjs")).href);
const asset = (d) => path.join(process.cwd(), "node_modules", "pdfjs-dist", d).replaceAll("\\", "/") + "/";

const cacheDir = path.resolve("Curriculum/.ocr");
const extractedDir = path.resolve("docs/curriculum/extracted");

const books = [
  { file: "Curriculum/Pakistan Punjab Board/9th Class/Computer-9 complete_compressed.pdf", slug: "Computer-9_complete_compressed.pdf", contentsSource: "ocr", contentsPage: 2 },
  { file: "Curriculum/Pakistan Punjab Board/10th Class/Physics 10  EM web version.pdf", slug: "Phyics_9_Complete_book_for_watermark_compressed.pdf".replace("Phyics_9", "Physics_10"), contentsSource: "text", contentsPage: 3 },
  { file: "Curriculum/Pakistan Punjab Board/10th Class/Bio tech 10 EM web version.pdf", slug: "Bio_tech_10_EM_web_version.pdf", contentsSource: "text", contentsPage: 3 },
];

// Actually use a simpler config list
const config = [
  { path: "Curriculum/Pakistan Punjab Board/9th Class/Computer-9 complete_compressed.pdf", slug: "Computer-9_complete_compressed.pdf", ocrContentsPage: 2 },
  { path: "Curriculum/Pakistan Punjab Board/10th Class/Physics 10  EM web version.pdf", slug: "Phyics_9_Complete_book_for_watermark_compressed.pdf".replace("Phyics_9_Complete_book_for_watermark_compressed.pdf","Physics_10__EM_web_version.pdf"), textContentsPage: 3 },
  { path: "Curriculum/Pakistan Punjab Board/10th Class/Bio tech 10 EM web version.pdf", slug: "Bio_tech_10_EM_web_version.pdf", textContentsPage: 3 },
];

function clean(s) { return String(s ?? "").replace(/\s+/g, " ").trim(); }

function extractHeadings(lines) {
  const out = [];
  for (const l of lines) {
    const m = l.match(/^(\d+\.\d+(?:\.\d+)?)\s+(.+)$/);
    if (!m) continue;
    const title = clean(m[2].replace(/[\x00-\x1f]/g, ""));
    if (!/^\p{L}/u.test(title) || title.length > 100 || /^(?:Exercise|Quick Check|Calculate|Find|Describe|Explain)\b/i.test(title) || /^(?:kg,|\d)|\bof total body weight\b/i.test(title)) continue;
    out.push({ number: m[1], title });
  }
  return out;
}

for (const cfg of config) {
  const data = new Uint8Array(await fs.readFile(path.resolve(cfg.path)));
  const loading = pdfjs.getDocument({ data, useSystemFonts: true, cMapUrl: asset("cmaps"), cMapPacked: true, standardFontDataUrl: asset("standard_fonts"), wasmUrl: asset("wasm") });
  const pdf = await loading.promise;

  // Get contents page text
  let contentsText = "";
  if (cfg.ocrContentsPage) {
    const cacheFile = path.join(cacheDir, path.basename(cfg.path).replace(/[^A-Za-z0-9_.-]/g, "_") + "__page-" + cfg.ocrContentsPage + ".json");
    // try temp cache too
    let found = null;
    try { found = JSON.parse(await fs.readFile(cacheFile, "utf8")); } catch {}
    if (!found) {
      // search cache by book basename
      const files = await fs.readdir(cacheDir);
      const match = files.find((f) => f.endsWith("__page-" + cfg.ocrContentsPage + ".json") && f.includes(path.basename(cfg.path).replace(/[^A-Za-z0-9_.-]/g, "_").split("__")[0]));
      if (match) found = JSON.parse(await fs.readFile(path.join(cacheDir, match), "utf8"));
    }
    contentsText = found?.text ?? "";
  } else {
    const page = await pdf.getPage(cfg.textContentsPage);
    const content = await page.getTextContent();
    const lines = [];
    let line = "";
    for (const item of content.items) {
      if (!("str" in item)) continue;
      line += item.str + (item.hasEOL ? "\n" : " ");
      if (item.hasEOL) { lines.push(line.trim()); line = ""; }
    }
    if (line.trim()) lines.push(line.trim());
    contentsText = lines.join("\n");
  }

  // Parse chapter start pages from contents text
  const chapters = [];
  for (const line of contentsText.split(/\n/)) {
    const m = line.match(/^(?:(?:chapter|unit)\s*)?(\d+)\s*[-–.]?\s+(.+?)\s+(\d+)\s*$/i);
    if (m) chapters.push({ number: m[1], title: clean(m[2]), startPage: Number(m[3]) });
  }
  // vertical layout fallback (Physics 10 style)
  if (!chapters.length) {
    const lines = contentsText.split(/\n/).map((l) => l.trim()).filter(Boolean);
    // find where numbers start
    const descLines = [];
    const pageLines = [];
    let inPages = false;
    for (const l of lines) {
      if (/^\d+$/.test(l)) { inPages = true; pageLines.push(l); }
      else if (!inPages) descLines.push(l);
    }
    // descLines may include header; filter
    const filteredDesc = descLines.filter((l) => !/^(chapter|description|page no|table of contents|pairing|model paper|not for sale)$/i.test(l) && !/description\s*page\s*no/i.test(l));
    // pair by index
    const n = Math.min(filteredDesc.length, pageLines.length);
    for (let i = 0; i < n; i++) {
      chapters.push({ number: String(i + (filteredDesc[0].match(/^\d/) ? 0 : 10)), title: clean(filteredDesc[i]), startPage: Number(pageLines[i]) });
    }
    // if chapter numbers are 10-19, fix
    if (chapters.length && Number(chapters[0].number) < 10 && filteredDesc.length > 5) {
      chapters.forEach((c, i) => { c.number = String(10 + i); });
    }
  }

  // Extract headings from all pages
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
    headings.push(...extractHeadings(lines));
  }

  // Attach topics to chapters by heading number prefix
  for (const ch of chapters) {
    ch.topics = headings
      .filter((h) => h.number.startsWith(ch.number + "."));
    // de-dupe
    const seen = new Set();
    ch.topics = ch.topics.filter((t) => {
      const key = t.number + "|" + t.title;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  // Update existing curriculum JSON by merging topics
  const jsonPath = path.join(extractedDir, cfg.slug + ".curriculum.json");
  const existing = JSON.parse(await fs.readFile(jsonPath, "utf8"));
  // map topics by chapter number
  const topicMap = new Map(chapters.map((ch) => [ch.number, ch.topics]));
  for (const ch of existing.chapters) {
    ch.topics = topicMap.get(ch.number) ?? ch.topics ?? [];
  }
  await fs.writeFile(jsonPath, JSON.stringify(existing, null, 2));
  console.log(cfg.slug, "->", existing.chapters.length, "chapters,", existing.chapters.reduce((n, c) => n + (c.topics?.length ?? 0), 0), "topics");

  await loading.destroy();
}
