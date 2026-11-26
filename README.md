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
3. In **Authentication → URL Configuration**, set the Site URL to `http://localhost:3000` and add both `http://localhost:3000/login` and `http://localhost:3000/reset-password` as redirect URLs. Use your actual local origin if you run on another port. The password reset page expects a recovery token in the URL fragment. [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
4. Run `node scripts/check-supabase.mjs` on Node.js 22 or later. It checks Auth, server access to the study schema, and whether the browser key is blocked from reading private study profiles. It prints no key values and makes no database writes.
5. Restart Next.js. Register a test student, sign in, enroll in a course, take a quiz, and check that the saved results appear after a reload.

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
- **OCR review.** Upload one to eight ordered JPEG or PNG images, up to 3.5 MiB in total. The API saves originals and transcription together in private PostgreSQL tables. The vision model sees the images only when configured. Review and correct each page before generating a set. Unclear or missing text is flagged, and pages marked with `[?]` yield no questions from uncertain passages.
- **Grounded study material.** The generator uses the configured AI model to create questions from selected, reviewed source passages. It supports MCQ, short answer, long answer, fill-in-the-blank, true/false, and revision notes. It checks exact source excerpts and uses a second model request to assess support. Review generated material against its sources, since model validation can make mistakes. A new review invalidates prior sets and their linked attempts. Deleting a document removes its originals, generated sets, and attempts linked to those sets.
- **Production boundary.** Profiles, enrollments, chapter completion, notes, sets, and quiz history persist through Supabase. Tutor history, administrative editing, and subscription selection still use browser-local or demo flows. The server currently enforces configurable monthly allowances independently of the simulated subscriptions. OCR is a bounded synchronous request. The image table keeps bounded uploads private and makes document cleanup transactional. Move large-scale image ingestion to private object storage and background jobs before relaxing those limits.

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
