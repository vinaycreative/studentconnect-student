# SP-09 — Academic Materials & Resources

**Status:** Implemented (Connected to SP-BE-10 academic materials and SP-BE-11 private file download contracts; live authenticated student verification pending signed-in student session)
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`), SP-06 (`docs/features/courses-batches-schedule.md`)
**API Contract Source:** [`docs/api/student-institute-apis.md`](../api/student-institute-apis.md)

## Overview

Implements the read-only, mobile-first student Academic Materials & Resources module integrated into the existing **Learn** navigation section and **Course Details** view. Reuses `lib/http.ts`, shared section-state components (`DashboardSectionSkeleton`, `DashboardSectionEmpty`, `DashboardSectionError`), `components/ui/` primitives, and existing Learn hooks/utilities. Zero mock data, zero CRM endpoints, zero custom document rendering engines, and zero permanent public storage URLs.

## Routes (all gated by `academic.enabled`, `export const instant = false`)

| Route | Component | Purpose |
| --- | --- | --- |
| `/learn/materials` | `MaterialsLibraryView` | Published academic materials library with debounced keyword search, course/subject/resource-type filters, backend pagination, defensive ID deduplication, and empty/error/skeleton states. Syncs initial course/subject filters with `?course=` and `?subject=` query params. |
| `/learn/materials/[materialId]` | `MaterialDetailView` | Full material metadata (title, description, type, courses, subject, batches, branches, published date, author), safe external/video resource links (`http:`/`https:` only), attachment list (supporting single or multiple attachments with file type and size), and authorized inline preview / download modal. |
| `/learn/courses/[courseId]` | `CourseMaterialsSection` | Embedded course-scoped materials panel inside SP-06 `CourseDetailView` reusing the shared `useStudentAcademicMaterials` hook and `MaterialCard` component. Subject rows link to `/learn/materials?course=<courseId>&subject=<subjectId>`. |

## API Endpoints Integrated

- `GET /v1/student/institutes/:instituteId/academic-materials` (`course_id`, `subject_id`, `batch_id`, `resource_type`, `search`, `limit`, `offset`)
- `GET /v1/student/institutes/:instituteId/academic-materials/:materialId`
- `GET /v1/student/institutes/:instituteId/academic-files/:fileId/download?type=material&id=<materialId>`

## Backend Contract Notes & Limitations

- Publication date range filtering (`from_date`/`to_date`) and alternate server-side sorting parameters are **not** accepted by the mounted SP-BE-10 route; the backend always sorts newest-published first (`published_at DESC, id ASC`). The UI displays this order explicitly and avoids sending unsupported query parameters.
- Each material record in the current backend schema references a single `file_id`, so `attachments` currently returns 0–1 items. The frontend renders `attachments` as an array to support multiple attachments without changes.
- Private files in `academic-private-files` return short-lived signed URLs expiring in 60 seconds with download disposition. For PDF and text/CSV previews, the modal fetches bytes via the signed URL into an ephemeral in-memory blob/string (revoked on close, unmount, or institute switch) with a graceful fallback to authorized download if browser/CORS policy blocks inline preview.

## State, Caching & Security Rules

- Query keys nest under `["student", "institute-scoped", authId ?? "anonymous", instituteId, "materials", ...]` and include filter parameters so `selectInstitute()` and logout automatically cancel and purge cached material data.
- Signed file URLs are **never** stored in TanStack Query cache, Zustand, `localStorage`, or `sessionStorage`. They are managed transiently in component memory via `useAcademicFileAccess(instituteId)`, refreshed when expired (with a 5-second safety buffer), and cleared/aborted immediately on institute change or unmount.
- `MaterialsLibraryView` remounts its inner filter state keyed by `activeInstituteId`, and `MaterialDetailView` scopes any active preview selection to `activeInstituteId` so switching institutes never leaks stale materials, filters, or file previews.
- External resource links are validated to allow only `http:` and `https:` protocols and open with `target="_blank" rel="noopener noreferrer"`.
