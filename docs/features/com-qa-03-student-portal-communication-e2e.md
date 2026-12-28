# COM-QA-03 — Student Portal Communication E2E Verification

**Date:** 2026-12-28  
**Scope:** Authenticated Student Portal communication checks against the local backend. No backend or CRM changes.

## Overall status: PARTIAL

Live authenticated checks passed for the notification center, notification bell, announcements empty state, personal preference save/persistence, and holiday notification navigation. Automated communication tests, lint, typecheck, and production build passed. The full requested matrix could not be completed: the local account exposed only two read notifications and no announcements, authentication became rate limited during the session, and there was no second authorized student account for isolation checks.

No frontend defect was confirmed, so no application code was changed. The live Fee Reminder filter outcome is recorded as an integration discrepancy requiring backend evidence before assigning ownership.

## Environment and authentication

- Student Portal: `http://localhost:3001`.
- Backend: `http://localhost:4000`; local health endpoint responded successfully.
- Signed in with the user-provided local student account. The authenticated session showed the student in Bright Academy. Credentials are intentionally omitted.
- Initial session was revoked; sign-in succeeded. Later requests showed “Too many session requests,” preventing completion of responsive and multi-account checks.
- No real email, external delivery, or purchase was triggered.

## Live workflow matrix

| Workflow | Result | Evidence / limitation |
| --- | --- | --- |
| Notification center list | PASS | Loaded two live backend records; both displayed as read and unread count was zero. |
| Bell and unread count | PASS | Bell showed “All caught up”; mark-all-read action was disabled at unread count zero. |
| Read/unread actions | PARTIAL | No unread records were available, so a read mutation and mark-all-read mutation could not be exercised. Existing automated API tests cover the request and cache behavior. |
| Category filter | PARTIAL | `Holiday Update` returned the live holiday record. `Fee Reminder` returned an empty state while an unfiltered fee reminder row was visible. The raw response fields were not retained, so this does not establish whether the mismatch is frontend or backend. |
| Notification details/context navigation | PASS | The holiday row’s `View timetable` action opened `/learn/schedule` and showed the holiday date. The API contract has no standalone notification-detail endpoint. |
| Announcements | PASS | Authenticated list returned the supported empty state, “No announcements yet.” No controlled announcement existed for detail/attachment checks. |
| Personal preferences | PASS | Live settings loaded. Announcement category was switched off and saved; reload showed it persisted. It was switched back on and save confirmation appeared. A subsequent reload of the restored value was blocked by session rate limiting. |
| Mandatory preferences and channel availability | PASS | Required account/security and institute updates were non-editable. In-app was available; external channels were shown unavailable by policy/preference. |
| Event rendering | PARTIAL | Live holiday and fee records rendered. Broader event mappings are covered by the automated navigation/metadata tests; no live admission, attendance, examination, result, or announcement fixtures were available. |
| Dashboard communication | PARTIAL | Home rendered, but “Upcoming Activities & Results” showed a section fetch error. It is not a communication widget and no evidence linked it to communication APIs. |
| Responsive layout | NOT VERIFIED | Session rate limiting interrupted the check before mobile viewport review. |
| Student isolation / institute switching | NOT VERIFIED | Only one authorized student session was available. Automated query-key and active-institute guard tests passed; no cross-account live claim is made. |
| Error and session-expiry behavior | PARTIAL | The browser displayed the app’s session request rate-limit screen and a manual sign-in option. Full expiration/recovery behavior was not exercised. |

## Automated verification

- Communication-specific tests: **54 passed, 0 failed**, across **21 suites** and **9 files** using a temporary `tsx` runner (`npm exec`; no dependency was added).
- `npm run lint`: passed, zero errors.
- `npm run typecheck`: passed, zero errors.
- `npm run build`: passed; Next.js generated all 57 static pages.
- The package does not define an all-project `test` script. The existing communication test files were run directly.

## Defects and follow-up

- **Confirmed frontend defects:** None.
- **Backend defects:** None confirmed. The Fee Reminder filter discrepancy needs a captured authenticated response (including `notification_type`, `category`, and request query) to determine ownership. No backend code was changed.
- The home dashboard Upcoming Activities & Results fetch error should be separately triaged if it reproduces after session recovery; it is outside the communication module based on the rendered section.

## Outstanding verification

1. Re-run authenticated checks after the local session rate limit clears.
2. Verify read/unread actions with a controlled unread notification and test unread-count refresh.
3. Capture raw live response and request for Fee Reminder filtering.
4. Verify announcement detail/attachment with a controlled published announcement.
5. Verify responsive layouts, institute switching, and cross-student isolation with authorized fixtures/accounts.
6. Verify live event rendering for admissions, fee payment/reminder, attendance, academic scheduling, examinations/results, and institute announcements where fixtures exist.

## Recommended next task

Resolve the live Fee Reminder filter discrepancy with a captured response/request pair, then rerun the remaining authenticated checks using controlled student and announcement fixtures.
