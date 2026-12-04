# MindRaze AI development guide

This guide explains what MindRaze does, how its code fits together, and what the team learned while building it. It is written for a reader who can use a website but is new to web development. The timeline starts with the earliest Git commit and includes reported problems from the project discussion. The [README](../README.md) contains setup and release commands. The [curriculum review](curriculum/README.md) records textbook and examination evidence in detail.

## What the project does

MindRaze supports Punjab Board Class 9 and Class 10 study in Mathematics, English, Physics, Chemistry, Biology and Computer Science. A student can choose a course, work through an exercise, ask for an explanation, take a quiz and see saved progress. The syllabus defines the material. A student's check-in and practice results help the tutor adjust the explanation and difficulty.

Notes Studio is the second major workflow. A student uploads photos, a PDF or a Word document. MindRaze extracts the text and gives the student a chance to correct it. It generates questions and model answers from the selected reviewed pages. Each saved item includes the passage that supports the answer.

The website uses three layers:

1. **Browser.** Displays the pages, holds temporary interaction state, and sends the student's request.
2. **Next.js server on Vercel.** Checks who sent the request, validates inputs, and decides whether to read the database or call an AI model.
3. **Supabase and the AI provider.** Supabase manages accounts and stores private study records in PostgreSQL. The AI provider runs the model for tutoring, vision transcription and question generation. The browser does not receive either service's private key.

## Technology stack

| Technology | What it does here |
| --- | --- |
| **Node.js and npm** | Node.js runs the server and development scripts. npm installs the dependencies listed in [package.json](../package.json). The lockfile records the exact resolved packages. |
| **Next.js App Router** | Maps files to pages and API endpoints. For example, `src/app/notes/page.tsx` appears at `/notes`. Vercel serves the build and executes the server routes. |
| **React and TypeScript** | React builds screens from reusable components. TypeScript describes values such as a quiz or study note and catches mismatched types during development. Server validation still checks what actually arrives over the network. |
| **CSS and interface libraries** | [Global CSS](../src/app/globals.css) contains layout, responsive rules, motion and light/dark styles. Lucide provides icons. KaTeX renders mathematical notation. |
| **Supabase Auth, PostgreSQL and PostgREST** | Auth verifies accounts and sessions. PostgreSQL stores structured data. PostgREST is the HTTPS interface the Next.js server uses to read rows and call database functions. SQL migrations record database changes in order. |
| **AI provider via an OpenAI-compatible API** | [The server provider client](../src/lib/server/provider.ts) calls the configured text and vision models. An OpenAI-compatible request format lets the deployment target another compatible provider, including the Cloudflare configuration checked during the pilot. |
| **PDF.js, canvas and Mammoth** | PDF.js reads PDF text and renders scanned pages. Canvas prepares raster images for OCR. Mammoth extracts text from Word files. OCR means optical character recognition, or turning an image of writing into editable text. |
| **Git, GitHub, Vercel, Resend** | Git records changes, GitHub hosts the repository, Vercel deploys the website, and Resend handles support mail delivery. Supabase Auth manages the confirmation and recovery flows using its configured SMTP service. |

See [.env.example](../.env.example) for configuration names. The active deployed study API is the Next.js and Supabase path. The repository keeps configuration for an optional alternative study API.

## Where to find the code

| Area | Starting point and responsibility |
| --- | --- |
| **Page frame and navigation** | [layout.tsx](../src/app/layout.tsx) assembles the site. [shell.tsx](../src/components/shell.tsx) provides the workspace navigation and gate. [workspace-navigation.ts](../src/lib/workspace-navigation.ts) preserves safe internal destinations through sign-in. |
| **Session and shared browser state** | [workspace.tsx](../src/components/workspace.tsx) manages the signed-in session, course catalog and saved workspace state. [services.ts](../src/lib/services.ts) connects browser actions to Auth and the study API. [study.ts](../src/lib/study.ts) defines shared objects such as courses, attempts and notes. |
| **Student pages** | [src/app](../src/app) contains the landing page, signup, sign-in, recovery, dashboard, courses, tutor, solutions, practice, progress, Notes Studio, profile, settings, help, subscription and contact pages. [src/components](../src/components) contains the reusable pieces those screens share. |
| **Study API** | [Study route handler](../src/app/api/%5B...service%5D/route.ts) picks the operation based on the URL. [database.ts](../src/lib/server/database.ts) verifies sessions, limits request bodies, calls Supabase, and reserves AI usage. Signup has a dedicated [route](../src/app/api/auth/signup/route.ts), and reports use the [contact route](../src/app/api/contact/route.ts). |
| **Courses, tutor and quizzes** | [learning.ts](../src/lib/server/learning.ts) handles enrollment, progress, tutoring context, quiz generation and marking. [personalization.ts](../src/lib/personalization.ts) interprets recent evidence. [topic-quiz.ts](../src/lib/server/topic-quiz.ts) creates protected quiz tickets so solutions do not need to be sent before submission. [streak.ts](../src/lib/streak.ts) counts qualifying study activity. |
| **Curriculum and worked answers** | [punjab-outline.json](../src/lib/punjab-outline.json) keeps ordered chapters and topics. [punjab-exams.ts](../src/lib/punjab-exams.ts) applies confirmed examination rules. [book-solutions.ts](../src/lib/book-solutions.ts) connects course and chapter IDs to the subject-specific worked answers and exam materials in the same directory. [solution-documents.ts](../src/lib/solution-documents.ts) identifies worksheet files. |
| **Notes Studio** | [Notes page](../src/app/notes/page.tsx) handles upload, review and study-set display. [notes.ts](../src/lib/notes.ts) holds shared limits, image preparation and source-text helpers. [note-service.ts](../src/lib/server/note-service.ts) handles private originals, OCR, review and source-checked generation. |
| **Administration** | [Admin page](../src/app/admin/page.tsx) is the staff interface. [admin.ts](../src/lib/server/admin.ts) supplies activity, student listings, and audited student details. [course-catalog.ts](../src/lib/server/course-catalog.ts) handles catalog overrides and publication. [admin-mfa.tsx](../src/components/admin-mfa.tsx) guides authenticator enrollment and verification. |
| **Data and operations** | [supabase/migrations](../supabase/migrations) defines the database. [supabase/templates](../supabase/templates) contains Auth email templates. [scripts](../scripts) contains curriculum tooling and operational checks. [tests/study-backend.test.mjs](../tests/study-backend.test.mjs) exercises the real route and study rules with controlled dependencies. |

### Follow one request through the code

**A student generates a question from a scanned PDF.**

1. The Notes page checks the upload size and sends the original file to the server.
2. The study API checks the student's session. The note service checks the file, reserves usage and reads the PDF. A readable text layer can be used directly. Scanned pages are rendered as images and sent for transcription.
3. The original is saved privately, and the student compares it with the extracted text. Confirming review saves a new revision. A revision is the version of the note the student approved.
4. The student picks pages and a format. The service selects readable passages from those pages, asks the model for questions and checks the proposed answers and citations against the passages. The saved set retains the note and revision it used.
5. On screen, the student sees the answer and can open its evidence excerpt. If the note is edited and reviewed again, the old sets and linked attempts are removed because their evidence may have changed.

**A student takes a topic quiz.** The Practice screen sends the selected subject, chapters or topics and question format. The server checks those selections against the published curriculum, uses recent evidence where available and issues the questions with a protected ticket. It grades the submitted answers and stores the attempt with a submission ID. A retry can use the same submission ID to avoid saving twice. A saved attempt can then influence future practice and progress.

**An administrator opens a student record.** The browser submits the request with a session token. Supabase verifies the token, then the route checks the trusted administrator role and authenticator verification. The server fetches the selected record and writes an audit entry. Student pages are restricted to the owner of the data. A role check in the browser would only hide the screen, so the API enforces the same rule independently.

## Development history and issues resolved

Git short hashes below identify commits in this repository. Several commits were recorded together on December 3 after earlier project work.

| Stage | Issue and why it mattered | What changed |
| --- | --- | --- |
| **Nov 24–26 · first workspace** | The initial project was a Next.js starter. It needed student screens, real accounts and study records that survive closing the browser. On Windows, PowerShell also blocked the `npm.ps1` launcher during local testing. | Added navigation, student tools and a Supabase-backed study API. The local Windows workaround is `npm.cmd run dev`. Commits `675872d`, `6b2fe1e`. |
| **Nov 26 · early Notes Studio** | OCR sometimes returned an unreadable-page message or asked students to type the page themselves. A scanned PDF can look readable to a person while containing no copyable text. | Added PDF rendering and vision transcription for scanned pages, original retention and review. Generation uses reviewed passages and stores supporting excerpts. Commit `2f09983`. |
| **Nov 27–28 · pilot setup and staff access** | Staff tools needed their own permissions. The authenticator app rejected the setup key, and the QR needed to agree with the manual key. | Added a protected preview workflow, server-side admin and MFA checks, and a locally generated QR and normalized Base32 manual key from the same enrollment. Commits `90a3d26`, `08f97e2`, `bfb9eae`. |
| **Nov 28–Dec 3 · curriculum and Solutions** | Chapter titles and topic lists varied by edition. Some answers lacked working, and an exam filter must distinguish a deleted item from a complete topic. | Published course- and edition-specific outlines and Solutions references. Added worked steps, formulas and units, checked question numbering and mapped confirmed PECTAA exclusions separately from full textbook study. One Physics practice item also needed a unit correction. Commits `f92f574`, `fdda102`, `ad7d075`, `c851c88`, `8bd3484`. |
| **Dec 3 · tutor and upload reliability** | Tutor replies could be incomplete or reject legitimate applied study questions. Raw math notation was difficult to read. Large uploads needed a clear warning. | Improved educational routing and exercise context, rendered math in shared components, and bounded uploads with an explicit size message. Commit `920da46`. |
| **Dec 3 · student and staff separation** | Production still showed the demo entry point, and staff needed a useful view of student activity. | Kept the demo local, added staff activity and student reporting, and presented upgrade choices with a coming-soon action. Commits `373524c`, `773a24a`. |
| **Dec 3 · GitHub and Vercel deployment** | During the rollout, the user reported seeing another GitHub identity and being unsure which Vercel URL students should use. A commit's author, the repository that receives the commit and the deployed website are separate settings. | Verified later pushes went to `nauman017/mindraze-ai` and confirmed changes on [the main student URL](https://mindraze-ai.vercel.app/). Individual deployment URLs identify their own builds. Use the main production URL in handovers. |
| **Dec 3 · signup, contact and mobile** | A tester saw “failed to fetch” during signup. Contact originally opened an email draft. Reports needed a traceable reference and verified recipients. Help links broke at very narrow screen widths. | Routed signup through the app origin. Added a validated submitted support form with provider delivery references, verified-admin copies and reply details. Adjusted narrow-screen auth links. Commits `686ab9a` through `c0bf122`. |
| **Dec 3 · Computer Science saves** | The hosted database still had an older list of allowed subjects. It rejected Computer Science quiz results and notes even when the web page accepted the subject. | Added a targeted database probe. The project owner ran the subject migration. A live retest confirmed both grades' quiz results and Computer Science notes saved and reloaded. Commit `373a85f` and [migration](../supabase/migrations/20261126102643_computer_science_subject.sql). |
| **Dec 3 · long answers from notes** | A long-answer question may need several related sentences. Splitting the source too early can leave the generator unable to verify a complete answer. | Kept related paragraphs together and improved the insufficient-evidence message. The hosted test generated a binary-search explanation and cited the passage supporting each step. Commit `6eb4e0b`. |
| **Dec 3 · performance and diagnosis** | Unexpected Study API failures were hard to match to a specific request. There was no repeatable concurrency baseline. Opening a multi-page document also requested the same original once per page. | Added request IDs, structured failure events and server timing, plus a bounded local load script. Extraction review now displays one original-document link for a PDF or Word file and keeps each extracted page independently reviewable. See the verification and release status below. |

## Testing and release status

**Dec 4 · Activation and recovery.** Signup used MindRaze's server, but the resend and recovery forms called Supabase directly from the browser. Resend was also available only immediately after signup. A student returning with an expired link had no persistent resend entry point. MindRaze now has a public confirmation resend page, and both email requests go through the app server. The server uses a fixed return path, gives a neutral acknowledgement, and records a request ID for cooldowns and failures. Browser tests at 320px and 1200px verified the expired-link route, keyboard navigation, the cooldown message and the reset request with stubbed responses. A local request also verified same-origin checking for the numeric loopback address. The build, targeted lint and 86 automated tests passed. The [account mail runbook](../README.md#diagnose-missing-confirmation-and-recovery-mail) explains how to trace a missing message.

Hosted Auth accepted one approved test signup and one resend after the cooldown. The account's confirmation timestamp advanced after resend. Inbox arrival and opening the link require confirmation from the mailbox owner.

**Confirmation-link recovery.** A student reported that a received email link was unusable. Supabase confirmation links support one successful use and have a time limit that also applies to recovery emails. Opening MindRaze's confirmation page leaves the token unused. When Supabase reports an expired or used token, the page now removes the token from the address bar and offers resend as the primary action. Temporary verification failures still allow a retry. Desktop and mobile browser checks passed with simulated Supabase responses. The hosted expiry setting is unchanged. [Email troubleshooting](../README.md#diagnose-missing-confirmation-and-recovery-mail)

The release review also tightened same-origin checks for local account email requests. Next.js can rewrite a loopback address to `localhost` in the server's request URL. The app now checks the browser's actual host in that case. A regression test verifies that both local addresses work and that a request sent from one address to the other is rejected.

**Dec 4 · Launch review.** The source check found 16 additional Class 9 Biology exclusions in the official notice, including boxes, tables and chapter summaries. The exam filter now hides those entries while preserving the core topics. The numbered exercise exclusions were checked separately. A live Notes Studio smoke test also exposed a verifier response that caused question generation to fail after OCR. The local fix accepts only approvals for known candidate IDs and discards unrelated IDs and explicit rejections. [Biology source review](curriculum/README.md#2027-exam-review)

| Launch check | Evidence |
| --- | --- |
| Build and test suite | The production build and 87 automated checks passed. Repository lint reported zero errors and five warnings. npm reported zero known vulnerabilities in production dependencies. |
| Browser asset security check | The two configured server secrets did not appear in the built browser assets. No private environment file was tracked by Git. |
| Routing and responsive behavior | Headless Chrome at 320px dark and 1280px light preserved the selected Solutions exercise and 2027 filter through a simulated sign-in. The filter could then be toggled. |
| Public production routes and worksheets | Five public pages and all 83 Mathematics worksheet endpoints responded. Two sample partial reads returned the expected PDF signature. |
| Production study and isolation | Two disposable students verified enrollment, saved chapter progress, repeat completion, saved quiz history, and separation of records. Student access to administration and access to the other student's original upload were denied. The test accounts were removed. |
| Database and AI | The hosted schema check passed for private table access and Computer Science writes. The configured model passed the 12 sample marking scenarios, one per published course, with controlled study storage. |
| Notes Studio repair | The local production build used the live Supabase and AI services to extract a synthetic JPEG, confirm its text, generate an MCQ and a short answer, and reload both sets. The answers matched the cited excerpts. The disposable account was removed. |
| Local load check | 500 requests across 25 workers completed with all expected responses. The p95 across the four routes was 97–167 ms. This measured public pages and a signed-out denial on localhost. |

The previously approved mailbox test account was still unconfirmed when checked for this review. The connected Supabase account could not run the hosted Advisors, and an isolated restore and authenticated staging load run remain open. The full independent textbook answer and 2027 scope review across all subjects also remains open.

**How to read performance and security reports.** A database index is comparable to the index at the back of a textbook. It helps the database find matching rows without reading the whole table. Pagination loads a long list in batches. A cache keeps a reusable response, and private study responses stay out of shared caches. An N+1 pattern happens when loading a list triggers a second request for every item in it. A durable queue stores pending jobs so a worker can continue after the original web request ends. Authentication checks who someone is. Authorization checks which records and actions that person may access.

- **Local automated checks.** The suite covers successful and denied API requests, quiz marking and retries, note extraction and source checks, MFA, progress and curriculum references. Use the [README commands](../README.md#study-api) to rerun checks.
- **Local performance baseline.** The signed-out run handled 500 requests with 25 concurrent test workers. All responses matched expectations. Route p95 ranged from 73 to 86 ms for that run. p95 is the time within which 95 percent of requests finished. These figures cover a local build serving public routes and an expected signed-out denial.
- **Hosted pilot checks.** The live site accepted Computer Science quiz results for both grades, and Notes Studio saved a Computer Science note. Separate live tests covered a JPEG, a two-page raster PDF, a Word file, selected-page MCQs and written answers, and denial of access to a different student's original. Test files and accounts were synthetic.
- **Content review.** A chapter appearing in Solutions establishes availability. Independent checking of every final answer and every exam exclusion is a separate task. Use the [review record](curriculum/README.md) for verified portions and open items.
- **Outstanding operations.** Confirm real confirmation, recovery and support-mail arrival, finish the hosted Security Advisor and backup restore drill with a project owner, and measure authenticated workflows and OCR in isolated staging. Automatic failure alerts, a durable OCR queue and full Notes and History pagination are open. Subscription buttons are available as a preview and payment processing remains pending.
- **Performance verification.** Headless Chrome with mocked student data confirmed a single original request for a three-page PDF and a two-section Word file. Two uploaded photos still loaded separately, and all extracted text previews were visible at desktop and mobile widths. The release combines that fix with request diagnostics, account-email recovery, Notes Studio verification and the Biology scope updates. Check the GitHub deployment status and the [main website](https://mindraze-ai.vercel.app/) for the live build.

### Reliability work to complete

**Dec 4 · Follow-up review.** Compared the Class 10 Biology exercise exclusions for all ten chapters with the official notice. Reviewed 51 end-exercise entries across Chapters 1 and 2, expanded the stomach solution, and listed five Respiratory System side boxes so exam mode excludes them. The remaining course-by-course answer review is still open. [Curriculum evidence](curriculum/README.md#2027-exam-review)

Added a signed-in OCR concurrency exercise using the real study handler and scanned-PDF renderer with isolated test doubles for authentication, AI and storage. Twelve simultaneous workflows passed through OCR, review, generation and reload. Each synthetic identity was denied access to the other identity's originals. The full suite now has 89 passing checks. Hosted timings and backup recovery are still unverified. The connected account could not access the MindRaze Advisors, and it listed no authorized MindRaze staging project. [Test commands and recovery drill](../README.md#performance-and-failure-diagnosis)

The owner confirmed that MindRaze uses Supabase Free and that the production Vercel site is the only deployed environment. The recovery plan now uses a private manual database export and an isolated local restore rehearsal. The current launch checks use local OCR concurrency tests and individual live smoke tests. A production backup has yet to be exported and a restore has yet to be verified. [Free-plan recovery steps](../README.md#launch-operations)

| Work | Completion evidence |
| --- | --- |
| Alerting | A controlled server failure in staging produces a single notification with a request ID. The team can locate the event without exposing study data. |
| Hosted performance baseline | An isolated preview run records concurrent accounts, p95, error rates and OCR duration. Measure public pages, authenticated reads and the AI workflow separately so slow model calls can be distinguished from slow database queries. |
| Durable OCR processing | A queued upload can finish after the student closes the page. Reopening Notes Studio shows the real job state. Retries do not duplicate the note or consume usage twice. |
| Long libraries | Older notes and quiz attempts remain accessible beyond the current caps. Each page loads a bounded amount of data, keeps a consistent order and never mixes students. |
| Database and abuse controls | Use hosted query plans to verify the busiest queries use suitable indexes. Validate server quotas and short-window protection for expensive public and signed-in routes in staging. |
| Operations sign-off | The project owner records Security Advisor findings and demonstrates restoring an isolated copy. Pilot testers confirm messages arrive and verify the representative textbook and study workflows. |

## How to keep this guide current

Update this guide in the same change as any material feature, bug fix, architecture change, data migration, integration, security change or operational finding. Add the issue in everyday language, why it happened when known, what changed, what was tested, and whether it was verified locally, in staging, or on the live site. Update the code map when responsibility moves. Put detailed commands in the [README](../README.md) and subject-specific evidence in the [curriculum record](curriculum/README.md), then link to them here. If the cause or verification is unknown, record that clearly.
