import { Suspense } from 'react';
import { CourseDetail } from '@/components/course-detail';
import { readSolutionDocuments } from '@/lib/server/solution-documents';

export default function Page() {
  return <Suspense fallback={<p>Loading course…</p>}><MathematicsCourse /></Suspense>;
}

async function MathematicsCourse() {
  return <CourseDetail subject="Mathematics" solutionDocuments={await readSolutionDocuments()} />;
}
