import fs from "node:fs/promises";
import path from "node:path";

const json = {
  status: "draft",
  country: "Pakistan",
  board: "Punjab",
  grade: "Class 10",
  subject: "Biology",
  source: { file: "Bio tech 10 EM web version.pdf" },
  contentsPdfPages: [3],
  extraction: { method: "text layer contents page", reviewed: false },
  chapters: [
    { number: "1", title: "Human Digestive System", page: "1", topics: [] },
    { number: "2", title: "Human Respiratory System", page: "11", topics: [] },
    { number: "3", title: "Human Blood Circulatory System", page: "18", topics: [] },
    { number: "4", title: "Human Urinary System", page: "29", topics: [] },
    { number: "5", title: "Coordination", page: "36", topics: [] },
    { number: "6", title: "Reproduction", page: "52", topics: [] },
    { number: "7", title: "Inheritance", page: "58", topics: [] },
    { number: "8", title: "Biotechnology", page: "68", topics: [] },
  ],
};
const out = path.resolve("docs/curriculum/extracted/Bio_tech_10_EM_web_version.pdf.curriculum.json");
await fs.writeFile(out, JSON.stringify(json, null, 2));
console.log("wrote", out);
