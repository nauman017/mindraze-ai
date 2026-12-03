import { Suspense } from "react";
import { SolutionsRoute } from "@/components/solutions-library";
import { PageHeading } from "@/components/ui";
import { readSolutionDocuments } from "@/lib/server/solution-documents";

export default function SolutionsPage() {
  return <>
    <PageHeading title="Textbook solutions" description="Find an exercise or compare your working with a solution from the Punjab Board English-medium books." />
    <Suspense fallback={<p role="status">Loading textbook solutions…</p>}><SolutionFiles /></Suspense>
  </>;
}

async function SolutionFiles() {
  return <SolutionsRoute documents={await readSolutionDocuments()} />;
}
