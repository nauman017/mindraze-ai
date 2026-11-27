#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";

const cacheDir = path.resolve("Curriculum/.ocr");

function basename(book) { return book.split(/[\\/]/).pop(); }

async function readCache() {
  const files = await fs.readdir(cacheDir);
  const byBook = new Map();
  for (const file of files) {
    if (!file.endsWith(".json")) continue;
    const data = JSON.parse(await fs.readFile(path.join(cacheDir, file), "utf8"));
    const key = basename(data.book);
    if (!byBook.has(key)) byBook.set(key, { book: data.book, pages: [] });
    byBook.get(key).pages.push(data);
  }
  for (const entry of byBook.values()) entry.pages.sort((a, b) => a.page - b.page);
  return byBook;
}

function isContents(text) {
  return /contents|table of contents/i.test(text);
}

function parseMarkdownTable(text) {
  const tables = [];
  let current = [];
  for (const line of text.split(/\r?\n/)) {
    const cells = line.split("|").map((cell) => cell.trim()).filter(Boolean);
    if (cells.length >= 2 && !cells.every((cell) => /^:?-+:?$/.test(cell))) {
      current.push(cells);
    } else {
      if (current.length) tables.push(current);
      current = [];
    }
  }
  if (current.length) tables.push(current);
  return tables;
}

function cleanTitle(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function parseSimpleContents(text) {
  const chapters = [];
  let current = null;
  const tables = parseMarkdownTable(text);
  for (const table of tables) {
    for (const cells of table) {
      const first = cells[0];
      const last = cells[cells.length - 1];
      const numberMatch = first.match(/^(\d+(?:\.\d+)*)$/);
      const pageMatch = last.match(/^(\d+)$/);
      if (!numberMatch || !pageMatch) continue;
      const number = numberMatch[1];
      const title = cleanTitle(cells.slice(1, -1).join(" ")) || cleanTitle(cells[1]);
      if (!title || /^chapter\s*#?$/i.test(title) || /^description$/i.test(title) || /^page no\.?$/i.test(title) || /^unit no\.?$/i.test(title) || /^sr\.?\s*no\.?$/i.test(title)) continue;
      const depth = number.split(".").length;
      if (depth === 1) {
        current = { number, title, page: pageMatch[1], topics: [] };
        chapters.push(current);
      } else if (current) {
        current.topics.push({ number, title, page: pageMatch[1], subtopics: [] });
      }
    }
  }
  if (!chapters.length) {
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("|")) continue;
      const match = line.match(/^(?:(?:chapter|unit)\s*)?(\d+(?:\.\d+)*)\s*[-–.]?\s+(.+?)\s+(\d+)\s*$/i);
      if (!match) continue;
      const number = match[1];
      const title = cleanTitle(match[2]);
      const page = match[3];
      if (!title) continue;
      const depth = number.split(".").length;
      if (depth === 1) {
        current = { number, title, page, topics: [] };
        chapters.push(current);
      } else if (current) {
        current.topics.push({ number, title, page, subtopics: [] });
      }
    }
  }
  const seen = new Set();
  return chapters.filter((chapter) => {
    const key = chapter.number + "|" + chapter.title;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function parseEnglishContents(pages) {
  const contentsPages = pages.filter((p) => isContents(p.text));
  const combined = contentsPages.map((p) => p.text).join("\n\n");
  const tables = parseMarkdownTable(combined);
  const units = [];
  for (const table of tables) {
    for (const row of table) {
      const first = row[0].trim();
      const second = row[1]?.trim();
      if (!/^\d+$/.test(first)) continue;
      if (!second || /review/i.test(second)) continue;
      if (/unit no/i.test(first)) continue;
      units.push({ number: first, title: cleanTitle(second), theme: cleanTitle(row[2] ?? "") });
    }
  }
  // page numbers: look in page 3 table or any table with Page No header
  const pageNumbers = [];
  for (const page of pages) {
    const t2 = parseMarkdownTable(page.text);
    for (const table of t2) {
      const header = table[0].join(" ").toLowerCase();
      if (/page no/.test(header)) {
        for (const row of table.slice(1)) {
          const last = row[row.length - 1].trim();
          if (/^\d+$/.test(last)) pageNumbers.push(last);
        }
      }
    }
  }
  units.forEach((unit, index) => {
    unit.page = pageNumbers[index] ?? "";
  });
  return units.map((unit) => ({
    number: unit.number,
    title: unit.title,
    page: unit.page || "",
    topics: [],
    theme: unit.theme,
  }));
}

function subjectFromName(name) {
  const lower = name.toLowerCase();
  if (lower.includes("bio")) return "Biology";
  if (lower.includes("chem")) return "Chemistry";
  if (lower.includes("computer")) return "Computer Science";
  if (lower.includes("english")) return "English";
  if (/math|mthematics/.test(lower)) return "Mathematics";
  if (/phys|phyics/.test(lower)) return "Physics";
  return "Unknown";
}

function gradeFromName(name) {
  if (/10th\s*class/i.test(name)) return "Class 10";
  if (/9th\s*class/i.test(name)) return "Class 9";
  return "Class 9";
}

async function main() {
  const byBook = await readCache();
  const outDir = path.resolve("docs/curriculum/extracted");
  await fs.mkdir(outDir, { recursive: true });

  for (const [key, entry] of byBook) {
    const name = basename(entry.book);
    const contentsPages = entry.pages.filter((p) => isContents(p.text));
    if (!contentsPages.length) {
      console.log(name, "-> no contents page found");
      continue;
    }
    const combinedText = contentsPages.map((p) => p.text).join("\n\n");
    let chapters;
    if (/english/i.test(name)) {
      chapters = parseEnglishContents(entry.pages);
    } else {
      chapters = parseSimpleContents(combinedText);
    }
    const meta = {
      status: "draft",
      country: "Pakistan",
      board: "Punjab",
      grade: gradeFromName(entry.book),
      subject: subjectFromName(entry.book),
      source: { file: name },
      contentsPdfPages: contentsPages.map((p) => p.page),
      extraction: { method: "vision OCR contents pages", reviewed: false },
      chapters,
    };
    const outPath = path.join(outDir, name.replace(/[^A-Za-z0-9_.-]/g, "_") + ".curriculum.json");
    await fs.writeFile(outPath, JSON.stringify(meta, null, 2));
    console.log(name, "->", chapters.length, "chapters,", chapters.reduce((n, c) => n + (c.topics?.length ?? 0), 0), "topics");
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
