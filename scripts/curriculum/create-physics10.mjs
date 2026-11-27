import fs from "node:fs/promises";
import path from "node:path";

const json = {
  status: "draft",
  country: "Pakistan",
  board: "Punjab",
  grade: "Class 10",
  subject: "Physics",
  source: { file: "Physics 10  EM web version.pdf" },
  contentsPdfPages: [3],
  extraction: { method: "text layer contents page", reviewed: false },
  chapters: [
    { number: "10", title: "Thermal Physics", page: "1", topics: [] },
    { number: "11", title: "Transfer of Thermal Energy", page: "13", topics: [] },
    { number: "12", title: "Waves", page: "25", topics: [] },
    { number: "13", title: "Sound", page: "35", topics: [] },
    { number: "14", title: "Light", page: "48", topics: [] },
    { number: "15", title: "Electrostatics", page: "62", topics: [] },
    { number: "16", title: "Electricity", page: "74", topics: [] },
    { number: "17", title: "Electromagnetism", page: "92", topics: [] },
    { number: "18", title: "Electromagnetic Induction", page: "101", topics: [] },
    { number: "19", title: "Nuclear Physics", page: "111", topics: [] },
  ],
};
const out = path.resolve("docs/curriculum/extracted/Physics_10__EM_web_version.pdf.curriculum.json");
await fs.writeFile(out, JSON.stringify(json, null, 2));
console.log("wrote", out);
