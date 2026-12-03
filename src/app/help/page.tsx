import Link from "next/link";
import { PageHeading } from "@/components/ui";
import { demoEnabled } from "@/lib/services";

export default function HelpPage() {
  return <><PageHeading title="Help" description="Find your way around the study workspace." />
    <p className="notice">Found a bug or an incorrect answer? <Link href="/contact">Report it to support</Link>.</p>
    <section className="panel form-panel help-list">
      <details open><summary>How do I start a course?</summary><p>Choose your class in <Link href="/courses">My courses</Link>, open a subject, and enroll to read lessons and mark chapters complete.</p></details>
      <details><summary>How do I upload readable notes?</summary><p>Use well-lit JPEG or PNG images with the page edges and sentences visible. Upload pages in order in <Link href="/notes">Notes studio</Link> and review the text before generating study material.</p></details>
      <details><summary>Where do generated answers come from?</summary><p>Each question shows the page and excerpt it uses. Open the excerpt to compare it with your reviewed source text. Edit the source and regenerate if you spot an error.</p></details>
      <details><summary>How is my progress calculated?</summary><p>Marked chapters and submitted quizzes appear in <Link href="/progress">My progress</Link>. Topic suggestions need at least two scored attempts and four graded questions.</p></details>
      <details><summary>Where is my workspace saved?</summary><p>Signed-in student accounts store notes, course progress and quiz results with MindRaze. {demoEnabled && "The local demo saves data in this browser. "}Tutor history is saved in this browser when enabled in your profile. Remove a document in Notes studio to delete its pages and linked practice material.</p></details>
    </section>
  </>;
}
