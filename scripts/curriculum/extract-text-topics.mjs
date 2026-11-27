#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";

const pdfjs = await import(pathToFileURL(path.resolve("node_modules/pdfjs-dist/legacy/build/pdf.mjs")).href);
const asset = (d) => path.join(process.cwd(), "node_modules", "pdfjs-dist", d).replaceAll("\\", "/") + "/";

const books = [
  "Curriculum/Pakistan Punjab Board/9th Class/Computer-9 complete_compressed.pdf",
  "Curriculum/Pakistan Punjab Board/10th Class/Physics 10  EM web version.pdf",
  "Curriculum/Pakistan Punjab Board/10th Class/Bio tech 10 EM web version.pdf",
  "Curriculum/Pakistan Punjab Board/9th Class/English Grammer and Composition 9-10.pdf",
];

function clean(s) { return String(s ?? "").replace(/\s+/g, " ").trim(); }

for (const file of books) {
  const data = new Uint8Array(await fs.readFile(path.resolve(file)));
  const loading = pdfjs.getDocument({ data, useSystemFonts: true, cMapUrl: asset("cmaps"), cMapPacked: true, standardFontDataUrl: asset("standard_fonts"), wasmUrl: asset("wasm") });
  const pdf = await loading.promise;

  // Extract all pages text
  const pages = [];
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
    pages.push({ n: i, lines, text: lines.join("\n") });
  }

  // Find contents page and parse chapter start pages
  let contentsPage = pages.find((p) => /contents|table of contents/i.test(p.text));
  const chapters = [];
  if (contentsPage) {
    for (const line of contentsPage.lines) {
      const m = line.match(/^(?:(?:chapter|unit)\s*)?(\d+)\s*[-–.]?\s+(.+?)\s+(\d+)\s*$/i);
      if (m) {
        chapters.push({ number: m[1], title: clean(m[2]), startPage: Number(m[3]) });
      }
    }
  }

  // Extract section headings from all pages
  const headings = [];
  for (const p of pages) {
    for (const l of p.lines) {
      if (/^\d+\.\d+(\.\d+)?\s+\S/.test(l)) {
        headings.push({ page: p.n, text: clean(l) });
      }
    }
  }

  // Assign headings to chapters by page range
  for (let i = 0; i < chapters.length; i++) {
    const ch = chapters[i];
    const nextPage = i + 1 < chapters.length ? chapters[i + 1].startPage : Infinity;
    // map printed start page to PDF page via offset; approximate using chapter title search
    ch.topics = headings
      .filter((h) => h.text.startsWith(ch.number + "."))
      .map((h) => ({ number: h.text.match(/^(\d+\.\d+(?:\.\d+)?)/)[1], title: h.text.replace(/^\d+\.\d+(?:\.\d+)?\s*/, ""), page: h.page }));
  }

  const name = path.basename(file);
  const slug = name.replace(/[^A-Za-z0-9_.-]/g, "_");
  const outPath = path.resolve("docs/curriculum/extracted", slug + ".texttopics.json");
  await fs.writeFile(outPath, JSON.stringify({ file, chapters }, null, 2));
  console.log(name, "->", chapters.length, "chapters,", chapters.reduce((n, c) => n + c.topics.length, 0), "topics");
  await loading.destroy();
}
