# SP-12 — Online Examination Attempt Interface

**Status:** Implemented (Connected to SP-BE-14 competitive examination attempt APIs)
**Builds on:** SP-11 (`docs/features/examination-discovery.md`), SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`)
**API Contract Source:** [`docs/api/student-examinations.md`](../api/student-examinations.md)

## Overview

Implements the complete online competitive examination attempt experience using existing Student Portal architecture, `lib/http.ts`, `@base-ui/react` dialogs, TanStack Query institute-scoped caching, and semantic CSS variables (`app/globals.css`).

## Routes & Components

| Surface | Path | Purpose |
| --- | --- | --- |
| Start / Resume Modal | `features/exams/components/exam-start-dialog.tsx` | Pre-attempt confirmation dialog (and responsive mobile view) displaying instructions, total questions, max marks, duration, marking scheme, attempt limits, enrollment selector (when multiple eligible enrollments exist), and duplicate-click guard. |
| Dedicated Attempt Workspace | `/exams/[examId]/attempt` (`app/(app)/exams/[examId]/attempt/page.tsx`) | Distraction-free layout (sidebar/app-header/bottom-nav suppressed in `StudentAppShell` while preserving auth, institute restoration, branding, and transition safety). Supports single-correct and multiple-correct MCQ, serialized optimistic-version autosave, server-authoritative countdown, offline preservation/retry, BroadcastChannel cross-tab sync, mark-for-review (backend-persisted), question palette (desktop sidebar + mobile drawer), review-and-submit dialog, automatic expiration reconciliation, and completion screen. |
| Completion Screen | `features/exams/components/exam-completion-view.tsx` | Submission / expiration confirmation with timestamp, status, and backend-gated score (`attempt.result` only; `finalization` payload ignored). |

## Backend Endpoints Integrated

- `POST /v1/student/institutes/:instituteId/exams/:examId/attempts` (optional strict `{ enrollment_id }`)
- `GET /v1/student/institutes/:instituteId/exams/:examId/attempts/:attemptId`
- `PUT /v1/student/institutes/:instituteId/exams/:examId/attempts/:attemptId/answers/:questionId` (`{ expected_version, selected_option_ids, marked_for_review }`)
- `POST /v1/student/institutes/:instituteId/exams/:examId/attempts/:attemptId/submit` (no body)

## Security & Confidentiality Rules

- Zod schemas strip private keys (`correct`, `correct_option_ids`, `correct_answer`, `correct_answers`, `is_correct`, `answer_key`, `explanation`, `solution`) from question/option JSON and ignore `negative_marks`, `correct_option_ids`, and `explanation` on active attempts as well as outer `finalization` score payloads.
- Score is displayed strictly from backend-gated `data.attempt.result`.
- Safe content extraction renders plain text + validated `http:`/`https:`/relative `/` image URLs only (no `dangerouslySetInnerHTML`).
- No question content or answer selections are written to `localStorage`; cross-tab sync uses lightweight `BroadcastChannel` notifications containing opaque IDs/versions only.
- All query keys nest under `examsQueryKeys.root(authId, instituteId)` so institute switches and logout purge cached attempt state immediately.

## Verification Notes

- Verified via `npm run typecheck`, `npm run lint`, and `npm run build`.
- Live backend E2E verification against published competitive exams and student accounts requires running backend + local Supabase credentials (documented honestly in completion report).
