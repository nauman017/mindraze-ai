# MindRaze AI

MindRaze AI is a Next.js and Supabase learning workspace for Class 9 and Class 10 Mathematics, English, Physics, Chemistry, and Biology. The repository includes starter lessons and practice items. Confirm the examination board and syllabus before treating them as a complete curriculum.

## Run the web app

```sh
npm ci
npm run dev
```

Open http://localhost:3000. **Explore demo** opens the optional browser-local workspace. Follow the setup below to test a real account and saved study data.

## Configure the backend

1. Create a Supabase development project. In **SQL Editor**, run the [study backend migration](supabase/migrations/202611250001_study_backend.sql) once on the new project. This creates the private data tables and grants the server role access through the Data API.
2. If `.env.local` is missing, copy `.env.example` to it. Copy the Project URL and publishable key from **Connect**. Get the separate server secret key from **Settings → API Keys**. Put the values into `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY` respectively. Keep `NEXT_PUBLIC_MINDRAZE_BACKEND=true`. [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)
3. In **Authentication → URL Configuration**, set the Site URL to your app's origin and allow the exact `/login` and `/reset-password` URLs for each environment. For example, use `http://localhost:3000/login` and `http://localhost:3000/reset-password` for a local app on port 3000. [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
4. Run `node scripts/check-supabase.mjs` on Node.js 22 or later. It checks Auth, server access to the study schema, and whether the browser key is blocked from reading private study profiles. It prints no key values and makes no database writes.
5. Restart Next.js. Register a test student, sign in, enroll in a course, take a quiz, and check that the saved results appear after a reload.

## Set up the admin portal

Apply all files in `supabase/migrations/` in timestamp order on a fresh database, or apply only pending migrations on an existing project. The managed course catalog migration is required before using the course editor. Its table accepts requests only through the server role.

1. Create and confirm a dedicated administrator account. In Supabase, use a trusted Auth Admin operation to set **app metadata** to include `"role": "admin"` for that account. Preserve the account's other app metadata. Sign out and sign back in to pick up the role in the navigation.
2. Visit `/admin` and sign in. Open **Students** to view student account information, enrollments, chapter progress and recent curriculum quiz scores.
3. Under **Courses**, edit a course or start a draft. Paste an outline with a blank line between chapters, one topic per line and indented subtopics. An administrator can also upload a course-outline image for transcription and review the output in the same editor. Save the course to persist changes. A class and subject can have one published course.

## Student launch checklist

- Run the test suite, production build and dependency audit. In the hosted Supabase project, run the Security and Performance Advisors, verify database migration permissions, and run the checks in `scripts/check-supabase.mjs`. Verify administrator MFA and access auditing before granting staff access.
- Configure the Vercel Production variables from `.env.example`. Use a hosted AI endpoint and check that the provider permits the intended school-age users and data. Keep the Supabase secret key and provider key server-only. Keep the Resend credential in Supabase.
- On a protected Vercel preview, test real signup, confirmation and password recovery. Use two student accounts plus a dedicated administrator. Check student account isolation, administrator denial, logout, device switching, and the mobile layout.
- Use representative images, handwritten PDFs and DOCX notes to test extraction, review and source-grounded questions. Test provider timeouts, upload limits and quota exhaustion. Submit an enrolled curriculum quiz, reload the dashboard, and confirm a new study day requires a saved chapter completion or quiz.
- For each Class 9 and 10 subject, have a reviewer compare the class, track, chapter and topic list, official exam exclusions, and representative generated lessons and quiz marking against the published PECTAA material. See [curriculum provenance and review](docs/curriculum/README.md).
- Review which data the app stores for students, who can access it, retention and deletion, consent requirements, and how to respond to account or content reports. Confirm backups, restore procedures and a support contact before accepting real student data.
- The current payment and subscription screens are demo workflows. Keep public pricing and billing claims consistent with the features actually available.

## Brand the account emails

In the hosted project's **Authentication → Emails** settings, paste the full HTML from the matching file and save each subject.

| Supabase template | Subject | HTML |
| --- | --- | --- |
| Confirm sign up | Confirm your MindRaze AI email | [confirmation.html](supabase/templates/confirmation.html) |
| Reset password | Reset your MindRaze AI password | [recovery.html](supabase/templates/recovery.html) |
| Reauthentication | Your MindRaze AI security code | [reauthentication.html](supabase/templates/reauthentication.html) |
| Password changed | Your MindRaze AI password was changed | [password-changed.html](supabase/templates/password-changed.html) |

Turn on **Confirm email** in the Email provider settings if every signup should be verified. Enable the **Password changed** notification separately to send a security alert after a successful update. Settings opens the password-reset flow, which verifies access to the account inbox. These changes take effect in the hosted Auth project when the templates and settings are saved. [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates)

Configure a custom SMTP sender before distributing signup to external students if the project still uses Supabase's built-in test sender. Use the actual demo or production domain in the Auth redirect allowlist. [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)

## Run the tutor and image transcription locally

Install [Ollama for Windows](https://docs.ollama.com/windows) on the same computer that runs Next.js. With Ollama running, download a small model that can read text and images.

```powershell
ollama pull qwen3-vl:4b
```

Set these server variables in `.env.local`, then restart Next.js.

```dotenv
MINDRAZE_AI_BASE_URL=http://127.0.0.1:11434/v1
MINDRAZE_AI_API_KEY=ollama
MINDRAZE_AI_TUTOR_MODEL=qwen3-vl:4b
MINDRAZE_AI_VISION_MODEL=qwen3-vl:4b
MINDRAZE_AI_TOKEN_PARAMETER=max_tokens
MINDRAZE_AI_TIMEOUT_MS=40000
```

Ollama ignores the placeholder key for local inference. The model has no per-request API fee. Speed depends on the machine. Start with a short tutoring prompt and one synthetic notes page. For a hosted web app, loopback points to the app server, so local inference requires Ollama on that same server or a separately secured inference service. [Ollama API compatibility](https://docs.ollama.com/api/openai-compatibility) · [Qwen model sizes](https://ollama.com/library/qwen3-vl)

Google's Gemini Developer API terms exclude apps aimed at users under 18. Select any hosted provider for MindRaze based on its rules for school-age users and student data. [Gemini API terms](https://ai.google.dev/gemini-api/terms#age-requirements)

## Next personalization milestone

1. Choose the first examination board and map its chapters to learning objectives. Write reviewed lessons and questions at basic, standard, and challenging levels for those objectives.
2. Add a short starting diagnostic and track mastery by objective. Use it to choose the next lesson, a prerequisite review, or a harder exercise. Keep the explanation of each recommendation visible to the student.
3. Test the same topic with two test accounts and different answers. Check that the accounts see different next exercises and tutor explanations, and that both paths still cover the board syllabus.

Today the app adapts quiz recommendations and tutor explanations. Chapter order is still shared. Course sequencing, scoring, and notes question generation can run without AI.

## Learning and notes workflows

- **Personalization.** The API grades against the saved question key and associates each attempt with the verified account. Recommendations use at most five distinct recent quizzes in the same class, subject, and topic. Two distinct quizzes and at least four graded responses are required before accuracy changes the level. Accuracy below 60% selects Basic, at least 85% selects Challenging, and the middle range selects Standard. The selected class, topic and level are sent to the tutor. The UI tells the student why a level was chosen.
- **OCR review.** Upload up to eight ordered JPEG or PNG images, an eight-page PDF, or one DOCX file, up to 3.5 MiB in total. PDF extraction reads selectable text and sends scanned pages to the configured vision provider. Word text is presented in sections because DOCX pagination depends on the document renderer. The API stores originals privately. Review and correct extracted text before generating a set.
- **Grounded study material.** The generator uses the configured AI model to create questions from selected, reviewed source passages. It supports MCQ, short answer, long answer, fill-in-the-blank, true/false, and revision notes. It checks exact source excerpts and uses a second model request to assess support. Review generated material against its sources, since model validation can make mistakes. A new review invalidates prior sets and their linked attempts. Deleting a document removes its originals, generated sets, and attempts linked to those sets.
- **Production boundary.** Profiles, enrollments, chapter completion, notes, sets, and quiz history persist through Supabase. Tutor history and subscription selection still use browser-local or demo flows. The administrator course editor and aggregate student reports require the managed catalog migration and a verified Auth administrator account. The server currently enforces configurable monthly allowances independently of the simulated subscriptions. OCR is a bounded synchronous request. The image table keeps bounded uploads private and makes document cleanup transactional. Move large-scale image ingestion to private object storage and background jobs before relaxing those limits.

## Study API

Same-origin POST endpoints under `/api` accept a student access token in the `Authorization: Bearer` header. Endpoints return authenticated account-scoped records and errors as JSON. Clients can share the same contract.

| Path | Input |
| --- | --- |
| `profile/get`, `courses/progress`, `practice/history`, `notes/list` | Empty JSON object |
| `profile/save` | `{ name, grade, language, goal, retainTutor }` |
| `courses/update` | `{ courseId, chapterId? }`, omit `chapterId` to enroll |
| `practice/recommend` | `{ subject, grade, topic? }` |
| `practice/submit` | `{ quizId, submissionId, responses }`, reuse the submission ID when retrying |
| `tutor` | `{ subject, grade, topic?, language?, difficulty?, messages: [{ role, text }] }` |
| `notes/extract` | Multipart `title`, `subject`, and ordered `pages` file parts |
| `notes/image` | `{ noteId, page }`, returns MIME type and base64 image |
| `notes/review` | `{ noteId, revision, pages }`, ordered text strings |
| `notes/retry` | `{ noteId, revision }`, retry transcription of saved images |
| `notes/generate` | `{ noteId, pages, format, count, difficulty }`, one-based page numbers |
| `notes/delete`, `notes/discard` | `{ noteId }` or `{ setId }` |

```sh
npm run lint
npm run build
node --test tests/study-backend.test.mjs
```
