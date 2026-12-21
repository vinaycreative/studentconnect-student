# Project

## What are we building?

**StudentConnect — Student Portal** (`studentconnect-student`) is the independent, mobile-first, multi-tenant Next.js web application for students enrolled in coaching institutes, tuition classes, and educational organizations on the StudentConnect SaaS platform.

It operates alongside two sibling frontend applications connected to a centralized backend (`studentconnect-backend`):

- **CRM (`studentconnect-crm`)** — Institute administration and academic management.
- **Student Portal (`studentconnect-student`)** — Student-facing learning, self-service, and progress tracking (this repository).
- **Landing Page** — Public institute websites.

## What problem does it solve?

Students enrolled in one or more courses (and potentially multiple institutes) need a single, simple, mobile-friendly place to check schedules, attendance, fees/receipts, study materials, assignments, exams, results, and rankings without depending on institute staff for routine lookups or using an administrative CRM interface.

## Who is it for?

Primary users are **enrolled students** accessing their academic, financial, and learning data for their institute(s) from mobile phones (primary) and desktop browsers.

## Core user outcome

A student can securely sign in, view their active institute context (with institute-specific branding), navigate across all of their simultaneous course enrollments, complete online learning/assessment activities, review official results separately from practice performance, and track their academic progress, fees, rewards, and notifications.

## Core features

1. **Student authentication and institute context** — Student login/session lifecycle, multi-institute selection (where a global student identity links to profiles in multiple institutes), and institute-specific branding.
2. **Personalized student dashboard** — Snapshot of upcoming lectures, attendance, pending assignments, fee dues, active exams/practice tests, recent results, and unread notifications.
3. **Student profile and digital ID card** — Read-only personal/guardian/enrollment profile and digital student ID card display (barcode/QR consistent with backend ID card records).
4. **Courses, batches and lecture schedules** — Multi-enrollment course/batch views and upcoming lecture timetable.
5. **Academic calendar and holidays** — Upcoming academic events and institute/branch holidays.
6. **Daily and lecture attendance history** — Reception/daily and lecture-wise attendance records and summaries.
7. **Fees, installments and payment receipts** — Fee agreements, installment status, payment history, and printable/viewable receipts.
8. **Academic materials and learning resources** — Access to published course/batch/subject study materials and resources.
9. **Assignments, submissions and teacher feedback** — View assignments, submit work, and review grades/teacher feedback.
10. **Offline examination schedules and results** — Upcoming offline exam schedules and published official results.
11. **Online competitive MCQ examinations** — Timed competitive MCQ attempt engine with server-enforced availability, deadlines, and official result integration.
12. **Practice tests with repeated attempts and immediate feedback** — Practice test discovery, repeated attempts, immediate/policy-gated scoring, and answer review with explanations.
13. **Examination results and answer review** — Policy-gated score breakdown and answer/explanation review.
14. **Rankings, leaderboards, rewards and achievements** — Finalized exam rankings (respecting `private` / `own_rank` / `full_leaderboard` visibility), allocated rewards, personal achievement history, and public showcase consent management.
15. **Academic performance and learning progress** — Formal academic performance metrics kept strictly separate from practice test progress/accuracy.
16. **Student notifications** — In-app notification inbox, unread badge count, and mark-read actions.

## Backend API Availability Audit (Verified `studentconnect-backend` @ `f6a01a4`, branch `dev`)

> **Important:** CRM staff endpoints use separate institute authentication and are not Student Portal contracts. Student-facing API availability is verified on backend `dev` at `2e40330` and indexed in [`docs/api/README.md`](./api/README.md); frontend integration status is tracked separately.

| Core Feature | Backend Status | Verified Endpoints / Gap |
| --- | --- | --- |
| Student auth & institute context | **Backend API ready** | Login, activation, refresh, logout, password recovery, sessions, institute discovery and selected-institute context are mounted. |
| Personalized student dashboard | **Backend API ready; frontend integration required** | Bounded institute-scoped dashboard aggregate; announcements explicitly unsupported. |
| Student profile & digital ID card | **Backend API ready; frontend integration required** | Institute-scoped read APIs for profile and active card; see `docs/api/student-institute-apis.md`. |
| Courses, batches & lecture schedules | **Backend API ready; frontend integration required** | Institute-scoped course, batch, recurring timetable, actual lecture and holiday reads. |
| Academic calendar & holidays | **Backend API ready; frontend integration required** | Institute and eligible branch holidays via Student API. |
| Daily & lecture attendance history | **Backend API ready; frontend integration required** | Summary and paginated daily/lecture history. |
| Fees, installments & receipts | **Backend API ready; frontend integration required** | Read-only summaries, agreements, installments, payments and receipts; no student payment collection or receipt file download. |
| Academic materials & resources | **Backend API ready; frontend integration required** | Published targeted materials and authorized short-lived private attachment links. |
| Assignments, submissions & feedback | **Backend API ready; frontend integration required** | Discovery/detail, own submission lifecycle, private uploads and visible evaluation feedback. |
| Offline exam schedules & results | **Backend API ready; frontend integration required** | Eligible exam discovery/details and published/visible official results. |
| Online competitive exams | **Backend API ready; frontend integration required** | Student exam discovery, details, start/resume, question snapshot, answer save, submit, results and policy-gated review are available. Practice uses separate routes. |
| Practice tests | **Backend API ready; frontend integration required** | Discovery, progress, history, start/resume, question delivery, answer save, submit/scoring, retry and review are available. Practice scores remain separate from official results. |
| Exam results & answer review | **Backend API ready; frontend integration required** | Published offline results and visibility-gated competitive results/review; practice review is a separate contract. |
| Rankings, leaderboards & rewards | **Backend API ready; frontend integration required** | Published finalized batch/branch/institute ranking views and own reward history. Existing tie policy remains authoritative. |
| Achievements & showcase consent | **Backend API ready; frontend integration required** | Multi-institute private history/detail, grant/withdraw consent and public allowlisted showcase. Restricted-context consent withdrawal remains supported. |
| Formal academic performance | **Backend API ready; frontend integration required** | Student-scoped overview and course/subject details; practice metrics remain separate. |
| Student notifications | **Backend API ready; frontend integration correction required** | List/count/read operations accept institute filters and apply access/expiration rules before pagination/count. Pass the active institute ID for selected-institute UX. |

## Scope

### In scope

- Independent Next.js App Router frontend in `studentconnect-student`.
- Mobile-first, responsive, Light/Dark/System-capable UI with institute-specific branding support.
- Strict separation between Student Portal and CRM (`student_auth` boundary only).
- Support for multiple simultaneous course enrollments and multi-institute student identity linking.
- Strict separation between formal examination results and practice performance in navigation, state, types, and UI.
- Typed, Zod-validated integration with real `studentconnect-backend` contracts as endpoints become available.
- Verification of all features against live student-facing API contracts before claiming completion.

### Out of scope

- **CRM administrative functionality** — Student admission, enquiry management, fee collection, attendance marking, exam creation, grading, role/member/branch management, and institute setup belong exclusively in `studentconnect-crm`.
- **Public institute marketing website** — Belongs in the Landing Page application.
- **Backend implementation inside this repo** — `studentconnect-backend` is the centralized backend source of truth; missing student APIs must be built there.
- **Online fee payment gateway checkout** — Not requested and not implemented in the backend.
- **Public student achievement photos** — Disabled backend-side (`409 PUBLIC_PHOTO_STORAGE_UNAVAILABLE`) pending revocable object storage.
- **Direct Supabase client database queries from the browser** — All API access flows through `studentconnect-backend` via `lib/http.ts`.

## Product constraints

- Mobile-first, responsive, touch-friendly, and simple to navigate for students.
- One application serving multiple institutes with institute-specific branding (once branding contract exists).
- Support multiple simultaneous course enrollments per student within an institute, and one global `student_auth` identity linked to multiple institutes (`uq_students_institute_auth_id`).
- Secure student-specific data access: backend enforces identity from student-scoped bearer JWT; callers must never pass an arbitrary `student_id`.
- Centralized backend (`studentconnect-backend`) is the sole source of truth for data, eligibility, timing, evaluation, grading, visibility, and consent rules.
- Formal examination results and practice test performance must remain strictly separated (never blended into a single score/average/ranking).
- Keep `studentconnect-student` fully independent from `studentconnect-crm` (no shared runtime imports or monorepo coupling).
- Do not duplicate or spoof CRM staff APIs for student views.

## Success criteria

- [ ] Foundation setup (Stage 2) and design system (Stage 3) are completed and `STATE.md` reaches `PROJECT READY`.
- [ ] Backend exposes `/v1/auth/student/*` token issuance and institute branding/context contract so authenticated portal flows can run end-to-end.
- [ ] Students can authenticate, maintain session state, and switch/resolve institute context securely across all portal screens.
- [ ] Every implemented core feature uses verified, Zod-validated backend student API contracts with zero direct CRM endpoint reuse or Axios calls from components.
- [ ] Formal examination results and practice test performance are visually and structurally separated across navigation, analytics, and data caches.
- [ ] All portal views are verified mobile-first (responsive), theme-compatible (Light/Dark/System), accessible, and pass typecheck, lint, and production build.
