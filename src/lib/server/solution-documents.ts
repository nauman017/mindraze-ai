import { readdir } from "node:fs/promises";
import { join } from "node:path";
import { connection } from "next/server";
import { solutionDocument, type SolutionDocument } from "@/lib/solution-documents";

export function mathematicsSolutionDirectory(courseId: SolutionDocument["courseId"]) {
  return join(process.cwd(), "Solutions", courseId === "mathematics-10" ? "Mathematics 10th" : "Mathematics 9th");
}

async function readMathematicsDocuments(courseId: SolutionDocument["courseId"]) {
  const directory = mathematicsSolutionDirectory(courseId);
  const readFiles = (folder: string) => readdir(folder, { withFileTypes: true }).catch((failure: NodeJS.ErrnoException) => {
    if (failure.code === "ENOENT") return [];
    throw failure;
  });
  const [originals, edited] = await Promise.all([readFiles(directory), readFiles(join(directory, "Edited"))]);
  const names = new Set([...originals, ...edited].filter((entry) => entry.isFile()).map((entry) => entry.name));
  return [...names].flatMap((name) => {
    const document = solutionDocument(name);
    return document?.courseId === courseId ? [document] : [];
  });
}

export async function readSolutionDocuments(): Promise<SolutionDocument[]> {
  await connection();
  return (await Promise.all([readMathematicsDocuments("mathematics-9"), readMathematicsDocuments("mathematics-10")])).flat();
}
