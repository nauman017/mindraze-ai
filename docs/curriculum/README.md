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
