import { Suspense } from "react";
import { CourseDetail } from "@/components/course-detail";

export default function Page() {
  return <Suspense fallback={<p>Loading course…</p>}><CourseDetail subject="Computer Science" /></Suspense>;
}
