# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- Punjab Board Class 9 and 10 students preparing for Matric exams, following their own syllabus and studying at their own pace.
- Authorized staff who manage the course catalog and review student progress in a separate admin workspace.
- Project teammates and academic evaluators who try the tutor and Notes Studio with a signed-in account.

## Product Purpose

MindRaze AI helps students understand their textbook concepts, work through exercises, and prepare for exams with practice that adjusts as they learn. Students can also turn their own notes into exam-style study material and check where each answer came from.

## Positioning

One study workspace connects the student's selected curriculum, textbook exercises, tutor, and quiz results. A course check-in sets the initial difficulty. Graded practice then helps the tutor decide when to revisit fundamentals or offer more challenging work. The curriculum defines the concepts every student should learn. The tutor adjusts the explanation, examples, and practice around those concepts.

## Operating Context

- The current web release focuses on Punjab Board Classes 9 and 10 across Mathematics, English, Physics, Chemistry, Biology, and Computer Science. Additional boards and a native Android app are future expansion.
- Students study by course, chapter, topic, and textbook exercise number. They can generate fresh practice or retake a saved quiz. Recorded quiz results and chapter completions inform progress.
- Students upload photos, PDFs, or Word documents to Notes Studio, review the extracted text, then generate MCQs or written questions and answers from the selected pages or sections. They can return to the supporting passage for each generated answer.
- Signed-in student accounts save private study data. Staff use a separate admin sign-in with authenticator verification. A browser-local demo is available on the development server.

## Capabilities and Constraints

- Use the same published curriculum version for course navigation, tutor course context, and quiz scope. Preserve the board, grade, exam year, edition, and track where they affect what students study.
- Follow textbook terminology and concepts in course explanations. For worked numericals, show the formula, substitutions, unit conversions where applicable, result, and the textbook reference when available. Keep the printed exercise and question identifiers so students can locate the original.
- The tutor handles educational questions across subjects. When it explains a book exercise, use the exact question and edition context when available. Clearly identify uncertain source matches and confirmed exam exclusions.
- Notes Studio grounds generated answers in reviewed source text. Show extraction warnings and provide a review step before generating from unclear material.
- Keep student data private and restrict student records and curriculum editing to authorized staff. Plan prices are displayed in the current app. Billing and paid entitlements are still pending.

## Brand Commitments

- Use the MindRaze AI name. Write for students in clear, encouraging language that makes the next step easy to understand.
- Keep light and dark themes recognizably part of the same product. Give the dark theme its own character without relying on a generic gradient.

## Evidence on Hand

- [Curriculum provenance and review](docs/curriculum/README.md), [Punjab course outline](src/lib/punjab-outline.json), and the supplied books in `Curriculum/Pakistan Punjab Board/`.
- [2027 exam rules](src/lib/punjab-exams.ts), [Class 9 Physics worked solutions](src/lib/class9-physics-solutions.ts), and supplied Mathematics solution PDFs in `Solutions/Mathematics/`.
- [Tutor sample and Notes Studio sample](src/components/landing.tsx), plus [team acceptance scenarios](readme.md).
- Curriculum, exam exclusions, and worked solutions have documented review gaps. Use the recorded coverage when making claims about exam preparation.

## Product Principles

1. Preserve the syllabus while adapting the pace, explanations, and practice to the student.
2. Make answers checkable through textbook references, visible reasoning, and source excerpts.
3. Help students decide what to study next from their own completed work and quiz results.
4. Make it easy to find a specific chapter, topic, or exercise again.

## Accessibility & Inclusion

- Keep explanations usable for students at different levels of confidence. Support plain-language steps alongside full subject terminology and reasoning.
- Render fractions, powers, subscripts, and other study notation in a readable form in both themes.
