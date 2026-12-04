# MindRaze AI

MindRaze AI is a Next.js and Supabase learning workspace for Class 9 and Class 10 Mathematics, English, Physics, Chemistry, Biology, and Computer Science. The repository includes starter lessons and practice items. Confirm the examination board and syllabus before treating them as a complete curriculum.

Start with the [MindRaze AI development guide](docs/MINDRAZE-DEVELOPMENT.md) for a beginner-friendly history, architecture map and explanation of the technology stack.

## Run the web app

```sh
npm ci
npm run dev
```

Open http://localhost:3000. **Explore demo** opens a browser-local workspace when running the development server. Hosted builds require an account. Follow the setup below to test saved study data.

## Configure the backend

1. Create a Supabase development project. Apply every file in [supabase/migrations](supabase/migrations) in timestamp order using the SQL Editor or your existing Supabase CLI migration workflow. The later migrations add the notes document workflow, Computer Science, and admin features.
2. If `.env.local` is missing, copy `.env.example` to it. Copy the Project URL and publishable key from **Connect**. Get the separate server secret key from **Settings → API Keys**. Put the values into `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, and `SUPABASE_SECRET_KEY` respectively. Keep `NEXT_PUBLIC_MINDRAZE_BACKEND=true`. [Supabase API keys](https://supabase.com/docs/guides/getting-started/api-keys)
3. In **Authentication → URL Configuration**, set the Site URL to your app's origin and allow the exact `/login` and `/reset-password` URLs for each environment. For example, use `http://localhost:3000/login` and `http://localhost:3000/reset-password` for a local app on port 3000. [Supabase redirect URLs](https://supabase.com/docs/guides/auth/redirect-urls)
4. Run `node scripts/check-supabase.mjs` on Node.js 22 or later. It checks Auth, server access to the study schema, and whether the browser key is blocked from reading private study profiles. It prints no key values and makes no database writes.
5. Restart Next.js. Register a test student, sign in, enroll in a course, take a quiz, and check that the saved results appear after a reload.

## Set up the admin portal

### Apply the pending migrations

1. Open [MindRaze SQL Editor](https://supabase.com/dashboard/project/tgbvjhnmubikcvzmrgey/sql/new). Confirm you are in the same project as `NEXT_PUBLIC_SUPABASE_URL`.
2. Run this read-only check first.

   ```sql
   select to_regclass('public.study_profiles') as study_backend,
          to_regclass('public.study_course_overrides') as managed_catalog,
          to_regclass('public.study_admin_audit') as admin_audit;
   ```

3. On an existing MindRaze project with the study schema, if `managed_catalog` is null, open [the catalog migration](supabase/migrations/20261127132543_managed_course_catalog.sql), copy its full contents into a new SQL Editor query, and click **Run**. If `admin_audit` is null, repeat with [the audit and catalog compatibility migration](supabase/migrations/20261127160745_admin_audit_and_catalog_compatibility.sql). Run them in that order. On a fresh project, apply all migrations in timestamp order. If your team manages migration history through the Supabase CLI, apply pending migrations with the same CLI workflow.
4. Run the check again. Both admin table names should appear. Run the project's [Security Advisor](https://supabase.com/dashboard/project/tgbvjhnmubikcvzmrgey/advisors/security) and review any findings. [Supabase Advisors](https://supabase.com/docs/guides/observability/advisors)

Make sure existing projects also have the [Computer Science subject migration](supabase/migrations/20261126102643_computer_science_subject.sql). Run `node scripts/check-supabase.mjs --check-computer-science` with the target project's configuration to check both grades' quiz result constraints and the Notes Studio subject constraint. This option creates and removes a disposable account and sends no email. Then verify the corresponding flows through the hosted app.

### Create the first administrator

1. In MindRaze, register a separate staff-only email address using a unique password. Open its confirmation email and confirm the account.
2. In [Supabase Authentication → Users](https://supabase.com/dashboard/project/tgbvjhnmubikcvzmrgey/auth/users), find that exact account and copy its **User UID**.
3. In your project's SQL Editor, replace the example UID and email in this query with that account's values. Run the query once. It should return exactly one row with `app_role` set to `admin`.

   ```sql
   update auth.users
   set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
     || '{"role":"admin"}'::jsonb
   where id = '00000000-0000-0000-0000-000000000000'::uuid
     and lower(email) = lower('replace-with-staff-email@example.com')
     and email_confirmed_at is not null
   returning id, email, raw_app_meta_data->>'role' as app_role;
   ```

   If zero rows appear, check the UID, email and confirmation status before trying again. The role belongs in application metadata, which only trusted admins can edit. The supported Auth Admin API also accepts `app_metadata` for role assignment. [Supabase Auth Admin API](https://supabase.com/docs/reference/javascript/auth-admin-updateuserbyid)

4. Sign out of MindRaze and visit `/admin`. Sign in with the staff account. Choose **Set up an authenticator**, scan the QR code or choose **Enter a setup key instead**. Use **Copy setup key**, choose **Time based** in Google Authenticator, and paste only that key. Enter the app’s six-digit code in MindRaze. On later sign-ins, enter a fresh code to unlock the portal. Open **Students** and select a test student. Under **Courses**, edit an existing course or start a draft. Use a blank line between chapters, one topic per line, and indented subtopics. An outline image can be transcribed into the same editor for review.
5. In a separate browser session, sign in as a regular student and verify that `/admin` refuses access. In the SQL Editor, verify the staff actions are recorded.

   ```sql
   select actor_id, action, target, created_at
   from public.study_admin_audit
   order by created_at desc
   limit 20;
   ```

The Admin Overview shows the last 28 UTC days of saved chapter completions and curriculum quizzes, including staff practice. It counts each active account once and calculates accuracy from all graded questions in the reported activity. Open **Students** to view a specific student's course progress and quiz results.

Enable MFA separately on the [Supabase dashboard account](https://supabase.com/docs/guides/platform/multi-factor-authentication). In the project's Auth settings, make sure TOTP enrollment and verification are enabled. MindRaze verifies the current user through Supabase Auth, then requires an `aal2` session and a verified factor for every admin API request. Administrator sessions stay in memory, so use a fresh sign-in and code after reloading the tab. Keep an owner-only process for revoking a staff role and handling a lost authenticator. Remove the app metadata role and revoke existing sessions when staff leave. For a lost app factor, verify the staff member's identity and use the [trusted Auth Admin factor reset](https://supabase.com/docs/reference/javascript/auth-admin-deletefactor), then have them reenroll.

## Create a protected Vercel preview

1. Connect the **MindRaze AI** GitHub repository to the existing Vercel project, using **Next.js** and the repository root. Use Git-based builds for the full worksheet inventory. The 83 edited worksheets alone exceed Vercel Hobby’s 100 MB CLI source upload limit. Keep `launch-preview` separate from the production branch.
2. In Vercel project settings, open **Deployment Protection**. Enable **Vercel Authentication** with **Standard Protection** for previews. Add the required keys and model settings from `.env.example` under **Environment Variables → Preview**. Use synthetic accounts with a preview database for acceptance testing. Enter the Supabase and AI secrets directly in Vercel. Leave the Resend key in Supabase SMTP. Use a hosted provider URL.
3. Deploy the `launch-preview` branch and confirm the deployment is labeled **Preview** in Vercel. Copy the protected preview URL. In Supabase Authentication URL Configuration, add that exact origin with `/login` and `/reset-password`. If the project is used exclusively for testing, set its Site URL to the same preview origin. Use the same preview URL throughout testing.
4. In Vercel **Deployments**, open the preview and use **Share** to grant access. Prefer named recipients when available. Treat any shareable bypass link as private and revoke it when testing ends. Open the preview URL in a private browser to verify deployment protection is working.
5. Complete the acceptance tests below with test accounts. For the first student cohort, start with two or three students and approve their friends individually as the cohort grows. Disable public signup in the cohort’s Supabase project, issue named invitations, and verify that an invited student can finish setup and recover their password before sending further invitations.

See [Vercel Git deployments](https://vercel.com/docs/git), [Vercel limits](https://vercel.com/docs/limits), [Deployment Protection](https://vercel.com/docs/deployment-protection), and [preview shareable links](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/sharable-links).

### Acceptance tests for the team

| Tester | Flow | Expected result |
| --- | --- | --- |
| Student A, Class 9 | Register, confirm email, sign in, enroll, complete a chapter and take a quiz | Brand and preview links are correct. Progress and streak survive reload. |
| Student B, Class 10 | Register independently and open Courses, Progress, Notes Studio and `/admin` | Only their own data appears. Admin access is denied. Simply opening Dashboard earns no study day. |
| Student A | Reset password, sign in with the new password, ask the tutor a real exercise and a cross-subject question | Recovery opens the same preview. The tutor uses the supplied exercise, explains the answer and handles the educational follow-up. |
| Student B | Upload a handwritten PDF and a document or photo, review text, generate an exam-style set | Results retain evidence from the selected pages. Unclear text is flagged for review. |
| Staff | Sign in, verify an authenticator, check a test student, edit a draft course, sign out and sign in again | The portal stays locked until MFA. Student reads and course saves appear in the audit table. |

## Student launch checklist

- Run the test suite, production build and dependency audit. In the hosted Supabase project, run the Security and Performance Advisors, verify database migration permissions, and run the checks in `scripts/check-supabase.mjs`. Verify administrator MFA and access auditing before granting staff access.
- Configure the Vercel Production variables from `.env.example`. Use a hosted AI endpoint and check that the provider permits the intended school-age users and data. Keep the Supabase secret key and provider key server-only. Keep the Resend credential in Supabase.
- On a protected Vercel preview, test real signup, confirmation and password recovery. Use two student accounts plus a dedicated administrator. Check student account isolation, administrator denial, logout, device switching, and the mobile layout.
- In Textbook solutions, select a class, subject, chapter and exercise. Open the resulting URL in a signed-out browser, sign in, and confirm the same exercise and 2027 exam filter are restored.
- From the Tutor sidebar, try “Class 10 Physics, Chapter 10, Numerical 5”. Open the same numerical from Solutions and confirm both paths display the same source and printed page. Ask a follow-up about the working, then paste a different full problem and confirm the previous exercise clears. If the provider fails on an exact reviewed question, the Tutor displays the saved solution and identifies its source.
- Use representative images, handwritten PDFs and DOCX notes to test extraction, review and source-grounded questions. Test provider timeouts, upload limits and quota exhaustion. Submit an enrolled curriculum quiz, reload the dashboard, and confirm a new study day requires a saved chapter completion or quiz.
- For Notes Studio, reopen an uploaded PDF near the 3.5 MiB limit, review a full eight-page document with multilingual text, and verify a second student cannot open the original.
- For each Class 9 and 10 subject, have a reviewer compare the class, track, chapter and topic list, official exam exclusions, and representative generated lessons and quiz marking against the published PECTAA material. See [curriculum provenance and review](docs/curriculum/README.md).
- Review which data the app stores for students, who can access it, retention and deletion, consent requirements, and how to respond to account or content reports. Confirm backups, restore procedures and a support contact before accepting real student data.
- Use the Tutor's **Textbook exercise** action for published courses. Paste the exact question, numbers, and any diagram labels. For a photo, use Notes Studio to extract and review the text, then paste it into the Tutor. Compare answers with official marking guidance where available.
- The landing page, dashboard, and Subscription screen show the same Free, Study ($5), Practice Plus ($9), and Exam Prep ($15) offers. The Upgrade plan button shows a coming-soon message. Billing and paid entitlements are pending.
- For a staff presentation, sign in at `/admin` and verify the authenticator, then use the sidebar to open the student study tools in the same tab. That session gets at least 1,000 monthly uses per feature for tutor replies, uploads and generation. Provider quotas and upload size and page limits still apply.
- Check that an optional bio can be saved and cleared under Profile. It stays on the student's profile and is excluded from the tutor prompt.

### Performance and failure diagnosis

After a successful production build, start the local server with `npm run start`. In a second terminal run:

```sh
node scripts/check-load.mjs --users 10 --rounds 5
```

The loopback check measures the landing, sign-in and courses pages and verifies that signed-out requests cannot list notes. It reports p50, p95 and unexpected responses per endpoint. Use `--max-p95-ms` to set a latency budget. To include signed-in notes and course progress reads, set `MINDRAZE_LOAD_STUDENT_TOKEN` for that shell with a disposable account from an isolated development project. The check runs no AI jobs or writes. Use a separately controlled staging test to measure OCR capacity and a live deployment's latency.

Run the signed-in Notes Studio concurrency exercise from PowerShell:

```powershell
$env:MINDRAZE_OCR_TEST_CONCURRENCY = '12'
node --test --test-name-pattern='signed-in OCR concurrency' tests/study-backend.test.mjs
Remove-Item Env:MINDRAZE_OCR_TEST_CONCURRENCY
```

This runs the actual study route and image-only PDF renderer. Auth, the AI provider and storage use isolated test doubles. It checks upload, OCR dispatch, review, source-linked questions, reload, and separation between two synthetic identities. Measure hosted capacity with disposable identities, representative scanned notes and an isolated project behind a protected preview. Record expected response counts, failed requests, p95 extraction and generation time, and whether each result can be reopened.

For a Study API failure, copy the response's `X-Request-Id` header from the browser Network panel and search the deployed runtime logs for that ID or the `study_api_failure` event. Each event records the operation, HTTP status and duration. Student text and credentials stay out of that event. The response also includes `Server-Timing` for the route duration.

### Launch operations

| Responsibility | Owner and handoff |
| --- | --- |
| Student support and content reports | MindRaze administrators triage the request and use the private backup contact when primary coverage is unavailable. Keep the contact and access instructions in the team's private handover. |
| Account and data deletion | MindRaze administrators verify the requester through the account or another trusted channel. The authorized Supabase operator verifies the target UID, revokes its sessions, carries out the approved deletion, and checks that the associated study data is gone. Keep only a minimal request record. |
| Backups and recovery | MindRaze administrators coordinate recovery with the Supabase project owner. The owner checks backup availability and retention in the hosted dashboard and runs a restore drill in an isolated project before signing off. A production restore requires separate authorization. |

The Supabase project owner runs the hosted Security Advisor and records the findings and their resolution. A MindRaze administrator login grants access to the web app's admin screens. Project-level Advisor and restore permissions are managed in Supabase.

On the **Supabase Free plan**, take a manual logical database backup using the official CLI guide. The owner keeps the database connection string private and stores the export in encrypted storage outside the repository. A schema-only export does not capture student records. A Git or Vercel rollback restores app code and does not recover database records. [Free-plan backups](https://supabase.com/kb/faqs/platform/free-plan-backups) · [CLI backup and restore](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)

For the recovery drill, record the export time and use an isolated Supabase-compatible target, such as a fresh local Supabase instance. Use synthetic data for the initial rehearsal. Check restored schema, private grants, representative records, and which Auth and email settings must be reapplied. Record how long the restore takes. Supabase's dashboard restore to a new project requires an eligible paid plan. [Restore to a new project](https://supabase.com/docs/guides/platform/clone-project)

If the only hosted deployment is the production site, use the local OCR exercise for concurrency checks. Keep live verification to individual smoke tests with disposable accounts. The local exercise can support the pilot checks, and hosted capacity remains unmeasured until an isolated staging environment is available.

### Contact form delivery

The Contact form sends an individually addressed email to `info@velloxtech.com` and each verified MindRaze administrator. Recipients come from Supabase Auth's trusted app metadata, so granting or removing the administrator role updates routing automatically. Reports require at least 15 words. Guests provide a reply email and signed-in users use their verified account email. The email body and Reply-To field identify the reporter's address.

1. Verify `velloxtech.com` in Resend and confirm that `info@velloxtech.com` can receive email. The app sends from `noreply@velloxtech.com` and sets the verified account email as the reply address.
2. Create a separate Resend key with **Sending access** scoped to `velloxtech.com`. Set it as `MINDRAZE_SUPPORT_RESEND_KEY` in Vercel Production and redeploy. Set the same variable in `.env.local` for local testing if needed. Keep the Supabase confirmation and recovery SMTP configuration in Supabase.
3. After redeploying, open **Check report delivery** in the admin overview. Submit an approved test report from `/contact` and verify the Resend delivery event and each intended inbox.

Direct delivery accepts one distinct report per verified account or signed-out network address within each 30-minute window. If it is unavailable, the form keeps the report on screen and shows the support email. Use **Check report delivery** in the admin overview to verify the deployment recognizes the sending key and admin recipients. The report reference identifies the company inbox email in Resend. Vercel function logs associate that reference with the individual provider IDs for each delivery. Resend can show whether recipient servers accepted each email. Spam and inbox placement are controlled by those servers.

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

### Diagnose missing confirmation and recovery mail

Students can open **Resend confirmation** from Sign in, from an expired confirmation screen, or immediately after registration. A resend needs an existing unconfirmed signup. Password recovery requests a separate reset email. Both forms use the same-origin MindRaze API and show a neutral acknowledgement because the request alone cannot verify inbox delivery.

Confirmation links are single-use and also expire. Opening the MindRaze confirmation page leaves the token unused until the student clicks **Confirm email**. Supabase controls the time limit in **Authentication → Sign In / Providers → Email → Email OTP expiration**, which also affects password recovery and other authentication emails. If the current link is rejected as expired or used, **Resend confirmation** requests a fresh one. A student who has already confirmed can sign in. [Email token lifetime](https://supabase.com/docs/guides/auth/auth-email-passwordless) · [Email link prefetching](https://supabase.com/docs/guides/auth/auth-email-templates#email-prefetching)

1. Test with an approved mailbox and a disposable unconfirmed student account. Wait for the configured resend interval before requesting another confirmation. Check the inbox and spam folder, then open the newest link and confirm in MindRaze.
2. If MindRaze reports a failure, record the timestamp and the response's `X-Request-Id` in the Network panel. Search Vercel logs for `auth_email_failure` and compare the timestamp in Supabase Auth logs. A 429 indicates an Auth rate limit or cooldown. Check the actual project settings before changing those limits. [Supabase Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits)
3. If Auth accepted the request and the message is missing, check the SMTP provider's delivery or suppression records and verify the configured sender. If the message arrived and its link fails, check the hosted template and exact `/login` and `/reset-password` redirect URLs. Check that email click tracking is disabled for these one-time links. [Supabase production guidance](https://supabase.com/docs/guides/deployment/going-into-prod)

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
- **OCR review.** Upload up to eight ordered JPEG or PNG images, an eight-page PDF, or one DOCX file, up to 3.5 MiB in total before upload. Notes Studio warns as soon as the selected files exceed that limit. PDF extraction reads selectable text and sends scanned pages to the configured vision provider. Word text is presented in sections because DOCX pagination depends on the document renderer. The API stores originals privately. The review preview renders formulas. Use **Edit text** to correct the transcription and **Preview text** to compare it with the source before confirming.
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
