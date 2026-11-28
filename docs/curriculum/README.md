## Extracted curriculum (2026)

The `extracted/` folder contains draft curriculum JSON and matching `*.course.json` files generated from the supplied Punjab board books. Import a course draft in the admin page using **Import course JSON**.

Files:
- `biology_9_2025-26.pdf.curriculum.json` / `.course.json`
- `Chemistry-9_complete-2025-26.pdf.curriculum.json` / `.course.json`
- `Chemistry_10_TECH_EM_W_Compressed.pdf.curriculum.json` / `.course.json`
- `Computer-9_complete_compressed.pdf.curriculum.json` / `.course.json`
- `Computer_10_web_version.pdf.curriculum.json` / `.course.json`
- `English_9_2025-26_WATERMARK.pdf.curriculum.json` / `.course.json`
- `English_10_web_version.pdf.curriculum.json` / `.course.json`
- `Math_9_EM.pdf.curriculum.json` / `.course.json`
- `Mthematics_10.pdf.curriculum.json` / `.course.json`
- `Phyics_9_Complete_book_for_watermark_compressed.pdf.curriculum.json` / `.course.json`
- `Bio_tech_10_EM_web_version.pdf.texttopics.course.json` (topics from text layer)

Re-run extraction:
1. `node scripts/curriculum/ocr-pages.mjs --book "Curriculum/.../Book.pdf" --pages 1-8`
2. `node scripts/curriculum/parse-contents.mjs`
3. `node scripts/curriculum/curriculum-to-course.mjs --input docs/curriculum/extracted/<file>.curriculum.json`


The supplied Punjab Class 9 books are source material for identifying chapter structure. They are mostly scanned PDFs and cannot be imported reliably by treating the watermark as the book text. The draft Computer Science chapter list in this folder was checked against the supplied contents page. It is not a published syllabus, a complete topic list, or a question bank.

For each board, grade, subject and academic year:

1. Record the official syllabus and textbook edition, source, publication date, implementation year and rights. Provincial and federal syllabi can differ.
2. Extract chapter and topic headings from contents pages, using OCR for scans; check them against the official syllabus and flag unclear text for a subject reviewer.
3. Enter chapters, topics, subtopics and learning objectives as a draft curriculum version. Track the source and review status. Confirm permissions before copying textbook content or using restricted material to generate a distributed question bank.
4. Create or license explanations, diagrams, examples and exam-style questions, and have a subject specialist check accuracy and syllabus alignment.
5. Publish only after review. Connect course lists, tutor context and topic-specific quiz generation to the selected published version, and test that changing board or grade changes the material.

The app serves its Punjab textbook outlines from `src/lib/punjab-outline.json`. Course navigation, the quiz picker and server-side quiz validation use the same published chapter and topic records. The generator receives the chapter title, source, printed start page when available, and the exact selected topic or full chapter outline. Saved quizzes can be retaken from history.

The active Class 10 Biology, Chemistry and Physics courses use regular Matric editions. Archived Matric-Tech courses retain separate IDs and saved progress. Class 10 Chemistry references the English-medium edition for printed page numbers. Class 10 Computer Science sections use the supplied English-medium text, with the regular PECTAA contents cross-checked in the Urdu-medium edition. English grammar and composition units use the grade-specific scope stated on PDF page 6 of the supplementary book. The [PECTAA Curriculum and Compliance catalog](https://pectaa.edu.pk/curriculum-compliance/) provides board notices, pairing schemes, model papers and textbook links.

For scanned books on Windows, run `node scripts/curriculum/scan-numbered-headings.mjs <book.pdf> <candidates.jsonl> [first-page] [last-page]`. This uses the installed Windows OCR engine and writes numbered heading candidates with PDF page references. Review candidates on the rendered page before moving them into `topics`. Keep proposed supplementary labels in `studyTopics`. Numbered exercises and measurements can resemble headings, and OCR can miss real headings.

Keep published topic/exercise scope specific to the exam year and track. The 2027 rules in `src/lib/punjab-exams.ts` cover confirmed exclusions only. Absence of an exclusion label does not establish that a topic or exercise is examinable.

### 2027 exam review

Use the regular Matric notice for the active Punjab courses. The Class 10 PDF filename contains 1257, but the notice on PDF page 1 is the revised notification 1266 dated 20 November 2026.

| Official notice | Checked against the app |
| --- | --- |
| [Class 9, notification 1238](https://pectaa.edu.pk/wp-content/uploads/2026/11/ALP-9-Notification-06.11.2026-F.pdf) | Pages 10–11 for Chemistry, 18–20 for Mathematics, 29–31 for Biology, and 47 for English. Added matching full chapters and topic headings for Chemistry, Mathematics, and English. |
| [Class 9 Computer Science, notification 1255](https://pectaa.edu.pk/wp-content/uploads/2026/11/ALP-Notification-14.11.2026-1255-1.pdf) | Page 2 applies to the nine-unit 2026–27 Computer Science & Entrepreneurship book. The app now uses that edition with its own chapter IDs and exclusions. Existing progress remains attached to the archived 12-unit edition. |
| [Revised Class 10, notification 1266](https://pectaa.edu.pk/wp-content/uploads/2026/11/Revised-ALP-Notification-Grade-10-1257.pdf) | Page 2 for English, pages 14–16 for Mathematics, page 48 for Computer Science, and pages 56–61 for Chemistry. Added matching whole-unit and named topic rules. |

The app displays confirmed mappings where a whole named heading can be matched. Individual textbook questions, partial-page deletions, diagrams, exercises, and AI-generated marking still require educator review. During preview, compare representative produced answers against the official pairing schemes and model papers before treating the app as a complete exam-preparation reference.

The **2027 topic, exercise and practical exclusions** section on each of the 12 published courses links directly to its complete official theory exclusion pages and the relevant practical table. Numbered and partial deletions are available in those source pages. The in-app filter applies mapped headings and full units. The two tools use different levels of detail, so compare a specific exercise number with its official table before exam practice.
