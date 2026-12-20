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

> **Important:** Backend and CRM have completed Foundation, Student Lifecycle, Fee Management, and Academic Operations milestones for **CRM staff** (`institute_auth`). Most **student-facing** (`/v1/student/*` and `/v1/auth/student/*`) APIs are **not yet implemented**. Do not build against CRM staff endpoints or invent student contracts.

| Core Feature | Backend Status | Verified Endpoints / Gap |
| --- | --- | --- |
| Student auth & institute context | **Missing** | `student_auth`, `student_auth_sessions` tables & `requireStudentAuth` middleware exist, but **no `/v1/auth/student/*` router** (credential issuance, login, refresh, logout, password reset, activation, multi-institute discovery/switch) and **no institute branding endpoint**. |
| Personalized student dashboard | **Missing** | No student dashboard aggregation endpoint. |
| Student profile & digital ID card | **Missing** | CRM-only (`/v1/institutes/:instituteId/students*`, ID cards). No student self-service read API. |
| Courses, batches & lecture schedules | **Missing** | CRM-only. No student-facing read APIs. |
| Academic calendar & holidays | **Missing** | CRM-only (`/v1/institutes/:instituteId/holidays`). No student-facing API. |
| Daily & lecture attendance history | **Missing** | CRM-only. No student-facing API. |
| Fees, installments & receipts | **Missing** | CRM-only (`/v1/institutes/:instituteId/fee-agreements*`, collections/receipts). No student-facing API. |
| Academic materials & resources | **Missing** | CRM-only. Binary file transfer is also blocked backend-side on shared file storage provider/policy. |
| Assignments, submissions & feedback | **Missing** | CRM-only. Binary file transfer is also blocked backend-side on shared file storage provider/policy. |
| Offline exam schedules & results | **Missing** | CRM-only. No student-facing schedule or official result API. |
| Online competitive MCQ exams | **Missing / Blocked** | Schema & CRM config/publishing exist, but **no student start/resume/save/submit APIs, attempt RPCs, official-result integration, or expiry scheduler** (`BE-20` status: `BLOCKED / NOT READY`). |
| Practice tests (discovery & review) | **Partial (Read Only)** | Available: `GET /v1/student/institutes/:instituteId/practice-tests`, `/practice-progress`, `/practice-tests/:examId/attempts`, `/practice-tests/:examId/attempts/:attemptId/review`. **Missing:** attempt start, save answer, submit, retry APIs. (`after_publication` visibility also has no practice publication flow.) |
| Exam results & answer review | **Partial (Practice Only)** | Practice review endpoint enforces `result_visibility` & `answer_visibility`. No formal offline/online competitive result review API for students. |
| Rankings, leaderboards & rewards | **Partial (Offline Finalized Only)** | Available: `GET /v1/student/institutes/:instituteId/exams/:examId/rankings` (`own_rank` and `full_leaderboard` capped at 100). Online competitive results cannot feed rankings yet. |
| Achievements & showcase consent | **Partial (Single-Profile Bug)** | Available: `GET /v1/student/achievements`, `POST /v1/student/achievements/:achievementId/consent`, `DELETE /v1/student/achievements/:achievementId/consent`, plus public showcase `GET /v1/public/institutes/:instituteIdentifier/achievements` & `/featured`. **Known defect:** `GET /v1/student/achievements` lacks `:instituteId` and uses `.maybeSingle()`, which breaks when a student links to multiple institutes. Photos disabled (`409 PUBLIC_PHOTO_STORAGE_UNAVAILABLE`). |
| Formal academic performance | **Missing** | CRM-only reporting (`BE-13`). Practice progress exists separately. |
| Student notifications | **Partial (Read/Mark-Read)** | Available: `GET /v1/student/notifications`, `/unread-count`, `PATCH /:notificationId/read`, `POST /read`, `POST /read-all`. Triggers exist for `practice_test_available`, `online_exam_published`, `exam_scheduled`, `results_published`. Reminders, cancel/reschedule, and practice completion notices are missing. |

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
