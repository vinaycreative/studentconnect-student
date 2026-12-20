# Rankings, Rewards & Achievements

**Status:** `PARTIAL` (read/consent/public endpoints mounted, **but blocked by student auth AND concrete backend defects documented below**)

**Backend Source:**
- `src/modules/academic/exam-attempts/exam-rankings.routes.ts`
- `src/modules/academic/achievements/achievements.routes.ts`
- `src/modules/academic/academic.helper.ts`
- `supabase/migrations/20261217200006_be18_exam_rankings_rewards.sql`
- `supabase/migrations/20261217200010_be19_student_achievements.sql`
- `supabase/migrations/20261217200011_be19_achievement_consent_evidence_hardening.sql`

---

## 1. Student Exam Rankings & Leaderboard

`GET /v1/student/institutes/:instituteId/exams/:examId/rankings`

- **Auth:** `requireStudentAuth`
- **Data Client:** `adminDb()` (bypasses RLS after server-side ownership checks)
- **Authorization Rules:**
  - Active student profile matching `(auth_id, institute_id, status='active')`.
  - Exam must exist in `:instituteId`, have `results_published_at IS NOT NULL`, and `ranking_visibility !== 'private'`.
  - Student must have at least one roster row in `academic_student_exam_results` for `:examId`.
  - Only finalized rankings (`academic_exam_rankings.status = 'finalized'`) are returned. Preliminary rankings are never exposed.
- **Response (`200`):**
  ```json
  {
    "data": {
      "exam": { "id": "uuid", "name": "string" },
      "own_rankings": [
        {
          "rank": 1,
          "obtained_marks": 95,
          "maximum_marks": 100,
          "percentage": 95,
          "batch_id": "uuid | null",
          "branch_id": "uuid | null",
          "ranking": {
            "id": "uuid",
            "scope_type": "batch | branch | institute",
            "batch_id": "uuid | null",
            "branch_id": "uuid | null",
            "participant_count": 42,
            "version": 1,
            "finalized_at": "iso-datetime",
            "status": "finalized"
          },
          "rewards": [
            {
              "ranking_entry_id": "uuid",
              "status": "pending | confirmed | distributed",
              "academic_exam_rewards": {
                "name": "string",
                "description": "string | null",
                "value_amount": 5000,
                "currency": "INR | null",
                "scope_type": "batch | branch | institute"
              }
            }
          ]
        }
      ],
      "leaderboard": [
        {
          "rank": 1,
          "obtained_marks": 95,
          "maximum_marks": 100,
          "percentage": 95,
          "students": {
            "id": "uuid",
            "first_name": "string",
            "last_name": "string",
            "photo_url": "string | null"
          }
        }
      ]
    }
  }
  ```
  - `leaderboard` is **omitted** when `ranking_visibility === 'own_rank'`.
  - When `ranking_visibility === 'full_leaderboard'`, `leaderboard` returns up to `100` entries across the student's finalized ranking scope IDs (ordered by `rank, student_id`).
  - Cancelled reward awards (`status = 'cancelled'`) are excluded.
- **Errors:** `400 VALIDATION_ERROR`, `401`, `404 STUDENT_PROFILE_NOT_FOUND`, `404 RANKING_NOT_FOUND`, `500 STUDENT_LOOKUP_FAILED`.
- **Notes / Risks:**
  - `leaderboard` includes `students.photo_url` even though public/revocable student photo storage is unresolved.
  - `leaderboard` returns student names across the cohort without checking BE-19 public showcase consent (gated only by `ranking_visibility === 'full_leaderboard'`).
  - Online competitive exams cannot produce finalized rankings until official result integration exists.
  - Subject-level ranking breakdowns are not implemented.

---

## 2. Student Achievement History

`GET /v1/student/achievements`

- **Auth:** `requireStudentAuth`
- **Data Client:** `adminDb()` for profile lookup, then `userDb(accessToken)` for achievements query.
- **Query Parameters (strict Zod schema):**
  - `limit`: int `1..100` (default `30`)
  - `offset`: int `>= 0` (default `0`)
- **Intended Response (`200`):**
  ```json
  {
    "data": {
      "achievements": [
        {
          "id": "uuid",
          "category": "exam_rank | reward_recognition",
          "status": "verified | approved | published | unpublished | invalidated",
          "verified_at": "iso-datetime",
          "approved_at": "iso-datetime | null",
          "published_at": "iso-datetime | null",
          "unpublished_at": "iso-datetime | null",
          "invalidated_at": "iso-datetime | null",
          "invalidation_reason": "string | null",
          "public_display": {},
          "created_at": "iso-datetime",
          "academic_exam_ranking_entries": {
            "rank": 1,
            "obtained_marks": 95,
            "maximum_marks": 100,
            "percentage": 95,
            "batch_id": "uuid | null",
            "branch_id": "uuid | null",
            "academic_exam_rankings": {
              "scope_type": "batch | branch | institute",
              "version": 1,
              "status": "finalized",
              "finalized_at": "iso-datetime",
              "academic_exams": { "id": "uuid", "name": "string" }
            }
          },
          "student_achievement_consents": [
            {
              "status": "active | withdrawn",
              "permitted_fields": ["name", "exam", "rank"],
              "granted_at": "iso-datetime",
              "withdrawn_at": "iso-datetime | null"
            }
          ]
        }
      ]
    },
    "pagination": { "total": 1, "limit": 30, "offset": 0 }
  }
  ```

### Critical Backend Defects Confirmed

1. **Multi-institute breakage:** Route omits `:instituteId` and executes `.from('students').select('id,institute_id').eq('auth_id', authId).eq('status', 'active').maybeSingle()`. If a student belongs to 2+ institutes, PostgREST throws `PGRST116` and the endpoint fails with `500 ACHIEVEMENT_HISTORY_FAILED`.
2. **RLS `!inner` join returns empty results:** Query uses `userDb(accessToken)` with `!inner` joins on `academic_exam_ranking_entries`, `academic_exam_rankings`, and `academic_exams`. Only `student_achievements` and `student_achievement_consents` have student `SELECT` RLS policies — the three joined tables only have staff policies (`private.can_access_academic_exam`). Real student JWTs will therefore receive `achievements: []` (`total: 0`).

---

## 3. Student Achievement Consent (Grant & Withdraw)

### Grant Student Consent

`POST /v1/student/achievements/:achievementId/consent`

- **Auth:** `requireStudentAuth`
- **Data Client:** `userDb(accessToken).rpc('record_student_achievement_consent', ...)`
- **Body (strict Zod schema):**
  ```json
  {
    "fields": ["name", "exam", "rank", "marks", "percentage", "achievement_date", "course", "batch", "reward", "headline"]
  }
  ```
  - `fields`: non-empty array; only the 10 values above are allowed (`photo` is excluded from student consent).
- **RPC Rules (`20261217200010_be19_student_achievements.sql`):**
  - Verifies achievement belongs to a `students` row where `auth_id = auth.uid()`.
  - Rejects minors or unknown DOB (`date_of_birth IS NULL OR date_of_birth > current_date - 18 years`) with `GUARDIAN_CONSENT_REQUIRED`.
  - Requires achievement `status IN ('verified', 'approved', 'unpublished')`.
  - Rejects if an active consent already exists (`ACHIEVEMENT_CONSENT_ALREADY_ACTIVE`).
- **Response (`201`):**
  ```json
  {
    "data": {
      "consent": {
        "consent_id": "uuid",
        "status": "active",
        "permitted_fields": ["name", "exam", "rank"],
        "granted_at": "iso-datetime"
      }
    }
  }
  ```

### Withdraw Student Consent

`DELETE /v1/student/achievements/:achievementId/consent`

- **Auth:** `requireStudentAuth`
- **Data Client:** `userDb(accessToken).rpc('withdraw_student_achievement_consent', ...)`
- **Body (strict Zod schema, optional):** `{ "reason": "string (max 1000)" }`
- **RPC Rules (`20261217200011_be19_achievement_consent_evidence_hardening.sql`):**
  - Only student-granted active consents can be withdrawn here; guardian-granted consents raise `GUARDIAN_WITHDRAWAL_REQUIRES_INSTITUTE_REVIEW`.
  - Automatically unpublishes the achievement (`status = 'unpublished'`, clears `public_display`, sets `is_featured = false`) and records an immutable audit event.
- **Response (`200`):**
  ```json
  {
    "data": {
      "consent": {
        "achievement_id": "uuid",
        "consent_status": "withdrawn",
        "public_access_revoked": true
      }
    }
  }
  ```

### Backend Error-Mapping Defect

Both consent routes pass RPC errors to `mapAcademicPgError`, which does **not** map `STUDENT_ACCESS_DENIED`, `GUARDIAN_CONSENT_REQUIRED`, `ACHIEVEMENT_NOT_FOUND`, `ACHIEVEMENT_NOT_CONSENTABLE`, `ACHIEVEMENT_CONSENT_FIELDS_INVALID`, `ACHIEVEMENT_CONSENT_ALREADY_ACTIVE`, `ACTIVE_CONSENT_NOT_FOUND`, or `GUARDIAN_WITHDRAWAL_REQUIRES_INSTITUTE_REVIEW`. All of these currently fall through to **`500 INTERNAL_ERROR`**.

---

## 4. Public Topper Showcase (Unauthenticated)

- `GET /v1/public/institutes/:instituteIdentifier/achievements`
- `GET /v1/public/institutes/:instituteIdentifier/achievements/featured`
- **Auth:** None (public RPC `get_public_student_achievements` granted to `anon, service_role`).
- **Rate Limit:** `60` requests / `60s` per IP + lowercased `:instituteIdentifier` (`429 RATE_LIMIT_EXCEEDED`).
- **Response Headers:** `Cache-Control: no-store`.
- **Params:** `:instituteIdentifier` — trimmed string `1..180` matching active institute `slug` or `code` (case-insensitive).
- **Query (strict Zod schema):**
  - `exam_id`: optional UUID
  - `limit`: int `1..50` (default `30`)
  - `offset`: int `>= 0` (default `0`)
- **Response (`200`):** Note pagination fields are inside `data` (not top-level `pagination`):
  ```json
  {
    "data": {
      "achievements": [
        {
          "student_name": "string",
          "exam_name": "string",
          "rank": 1,
          "scope": "batch | branch | institute",
          "obtained_marks": 95,
          "maximum_marks": 100,
          "percentage": 95,
          "achievement_date": "YYYY-MM-DD",
          "course_name": "string",
          "batch_name": "string",
          "reward_description": "string",
          "headline": "string",
          "is_featured": true
        }
      ],
      "total": 1,
      "limit": 30,
      "offset": 0
    }
  }
  ```
  - Only consented allowlisted fields are present in each snapshot. `photo` is never published.
  - Excludes practice exams, cancelled exams, unpublished results, non-finalized rankings, withdrawn consents, and records outside `[publish_starts_at, publish_ends_at)`.
- **Defect:** `INSTITUTE_NOT_FOUND` and `PUBLIC_PAGINATION_INVALID` are not mapped in `mapAcademicPgError` → currently return `500 INTERNAL_ERROR`.
