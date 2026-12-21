# SP-08 — Fees, Installments & Receipts

**Status:** Implemented (Frontend SP-08 connected to SP-BE-09 student financial endpoints)
**Builds on:** SP-02 (`docs/features/student-auth-institute-context.md`), SP-03 (`docs/features/application-shell-navigation.md`), SP-04 (`docs/features/student-dashboard.md`), SP-05 (`docs/features/student-profile-id-card.md`)
**API Contract Source:** [`docs/api/student-institute-apis.md`](../api/student-institute-apis.md)

## Overview

Implements the read-only, mobile-first Student Fees, Installments & Receipts module under `/fees`, gated by `fees.enabled` without adding an extra primary navigation tab. All financial totals, balances, overdue amounts, and statuses come directly from authoritative SP-BE-09 backend calculations.

## Routes (all gated by `fees.enabled`, `export const instant = false`)

| Route | Component | Purpose |
| --- | --- | --- |
| `/fees` | `FeesOverviewView` | Authoritative summary totals (`total_agreed_fees`, `effective_fee_amount`, `total_paid_amount`, `outstanding_balance`, `overdue_amount`), upcoming installment highlight, course-wise currency-grouped fee summaries, and individual fee agreements list. |
| `/fees/agreements/[agreementId]` | `FeeAgreementDetailView` | Full course-wise fee agreement breakdown (base fee, discount type/value/amount, scholarship, itemized additional charges, agreed fees, net effective adjustments, effective amount, paid, outstanding, overdue, unallocated credit, next due date) plus active and superseded installments. |
| `/fees/installments` | `InstallmentsView` | Filterable, paginated installment schedule supporting `course_id`, `fee_agreement_id`, `status` (`overdue`, `due_today`, `upcoming`, `partially_paid`, `unpaid`, `paid`), and ordered `from_date`–`to_date` filters. Clearly distinguishes effective and superseded installments. |
| `/fees/payments` | `PaymentsView` | Filterable, paginated payment history (`recorded`, `pending`, `failed`, `voided`) with allocations, `payment_code`, method, date, and receipt links. |
| `/fees/receipts` | `ReceiptsView` | Paginated list of issued and voided receipt snapshots, with `?receipt_number=` highlight when navigated from Payments. |
| `/fees/receipts/[receiptId]` | `ReceiptDetailView` | Official read-only backend receipt snapshot (institute, branch, student, enrollment/course, payment details, receipt number, issued date in institute timezone, issued/voided status). |
| `/fees/adjustments` | `AdjustmentsRefundsView` | Tabbed read-only view of student-visible fee adjustments (with direction and reversal badge) and refunds linked to the corresponding fee agreement and course, with course/agreement/date filters and pagination. |

## API Endpoints Integrated

- `GET /v1/student/institutes/:instituteId/fee-summary`
- `GET /v1/student/institutes/:instituteId/fee-agreements`
- `GET /v1/student/institutes/:instituteId/fee-agreements/:agreementId`
- `GET /v1/student/institutes/:instituteId/installments`
- `GET /v1/student/institutes/:instituteId/payments`
- `GET /v1/student/institutes/:instituteId/receipts`
- `GET /v1/student/institutes/:instituteId/receipts/:receiptId`
- `GET /v1/student/institutes/:instituteId/adjustments`
- `GET /v1/student/institutes/:instituteId/refunds`

## Key Contract Notes & Limitations

- **No receipt download endpoint:** SP-BE-09 does not provide a student receipt file-download or signed-URL endpoint. The UI displays the official allowlisted backend snapshot only and does not invent download links or call CRM endpoints.
- **No transaction references:** Student payment projections omit `transaction_reference`, staff notes, payment credentials, and audit actor fields. The UI displays `payment_code` instead.
- **Currency on adjustments and refunds:** Backend omits `currency` inside adjustment and refund `fee_agreement` refs, so the UI resolves currency from loaded `useFeeAgreements` records without assuming a default currency.
- **Receipt link from payments:** Payment rows include `receipt.receipt_number` without `receipt.id`, so payment receipt links route to `/fees/receipts?receipt_number=...` and highlight the matching receipt.
- **Installment `name` nullability:** `installment.name` is nullable in the backend repository (`InstallmentRecord`), handled in `features/fees/schema.ts`.
- **Institute-scoped caching:** All query keys nest under `["student", "institute-scoped", authId ?? "anonymous", instituteId, "fees", ...]` so institute switching and logout automatically cancel and purge stale financial data.
- **Navigation integration:** Reuses the existing 5-tab navigation shell; linked from dashboard `FeeOverviewCard`, dashboard `QuickActionsCard` (`fees.enabled`), and `/profile` (`fees.enabled`). Switching institutes while on `/fees/*` redirects to `/home` if the target institute lacks `fees.enabled`.
