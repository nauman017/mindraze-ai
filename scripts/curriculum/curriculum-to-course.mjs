#!/usr/bin/env node
import fs from "node:fs/promises";
import path from "node:path";

function parseArgs(argv) {
  const args = { perSection: false };
  for (let i = 0; i < argv.length; i++) {
    const key = argv[i];
    if (key === "--input") args.input = argv[++i];
    else if (key === "--output") args.output = argv[++i];
    else if (key === "--per-section") args.perSection = true;
    else throw new Error("Unknown argument: " + key);
  }
  if (!args.input) throw new Error("--input is required");
  return args;
}

function clean(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function genericObjective(title) {
  return "Explain and apply " + title.toLowerCase() + " using examples from the textbook.";
}

function chapterLesson(chapter) {
  const parts = [];
  if (Array.isArray(chapter.topics) && chapter.topics.length) {
    parts.push("Topics:");
    for (const topic of chapter.topics) {
      parts.push("- " + clean(topic.number ? topic.number + " " + topic.title : topic.title));
      if (Array.isArray(topic.subtopics)) for (const subtopic of topic.subtopics) parts.push("  - " + clean(subtopic));
    }
  }
  if (Array.isArray(chapter.learningOutcomes) && chapter.learningOutcomes.length) {
    parts.push("Learning outcomes:");
    for (const outcome of chapter.learningOutcomes) parts.push("- " + clean(outcome));
  }
  return parts.join("\n").trim() || "Draft lesson — replace this with an explanation, examples, and practice for this chapter.";
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const input = JSON.parse(await fs.readFile(path.resolve(args.input), "utf8"));
  const chapters = [];

  if (args.perSection) {
    for (const chapter of input.chapters ?? []) {
      const topics = Array.isArray(chapter.topics) && chapter.topics.length ? chapter.topics : [{ title: chapter.title }];
      for (const topic of topics) {
        const title = clean(topic.title || chapter.title);
        chapters.push({
          title,
          topic: clean(chapter.title),
          objective: clean(topic.objective || (Array.isArray(chapter.learningOutcomes) ? chapter.learningOutcomes[0] : "") || genericObjective(title)),
          lesson: clean(topic.lesson || chapterLesson({ topics: [topic], learningOutcomes: chapter.learningOutcomes })),
        });
      }
    }
  } else {
    for (const chapter of input.chapters ?? []) {
      const title = clean(chapter.title);
      const firstTopic = Array.isArray(chapter.topics) && chapter.topics.length ? clean(chapter.topics[0].title) : title;
      chapters.push({
        title,
        topic: firstTopic,
        objective: clean((Array.isArray(chapter.learningOutcomes) ? chapter.learningOutcomes[0] : "") || genericObjective(title)),
        lesson: chapterLesson(chapter),
      });
    }
  }

  const output = {
    subject: input.subject,
    grade: input.grade,
    description: clean(input.description || "Draft course generated from " + (input.source?.file ?? "curriculum material") + ". Review and rewrite before publishing."),
    chapters,
  };

  const outPath = path.resolve(args.output ?? args.input.replace(/\.json$/i, ".course.json"));
  await fs.writeFile(outPath, JSON.stringify(output, null, 2));
  console.log("Wrote " + outPath + " with " + chapters.length + " chapters.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
