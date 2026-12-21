import type {
  BaseFeeFilterParams,
  InstallmentFilterParams,
  PaginationParams,
  PaymentFilterParams,
} from "@/features/fees/types"

/**
 * All Fees query keys nest under
 * `["student", "institute-scoped", authId, instituteId]`
 * so `selectInstitute()` and logout automatically cancel and purge them.
 */
export const feesQueryKeys = {
  root: (authId: string | null, instituteId: string) =>
    [
      "student",
      "institute-scoped",
      authId ?? "anonymous",
      instituteId,
      "fees",
    ] as const,

  summary: (authId: string | null, instituteId: string) =>
    [...feesQueryKeys.root(authId, instituteId), "summary"] as const,

  agreements: (
    authId: string | null,
    instituteId: string,
    params?: PaginationParams
  ) =>
    [
      ...feesQueryKeys.root(authId, instituteId),
      "agreements",
      {
        limit: params?.limit ?? 50,
        offset: params?.offset ?? 0,
      },
    ] as const,

  agreementDetail: (
    authId: string | null,
    instituteId: string,
    agreementId: string
  ) =>
    [
      ...feesQueryKeys.root(authId, instituteId),
      "agreements",
      agreementId,
    ] as const,

  installments: (
    authId: string | null,
    instituteId: string,
    filters?: InstallmentFilterParams
  ) =>
    [
      ...feesQueryKeys.root(authId, instituteId),
      "installments",
      {
        from_date: filters?.from_date ?? null,
        to_date: filters?.to_date ?? null,
        course_id: filters?.course_id ?? null,
        fee_agreement_id: filters?.fee_agreement_id ?? null,
        status: filters?.status ?? null,
        limit: filters?.limit ?? 50,
        offset: filters?.offset ?? 0,
      },
    ] as const,

  payments: (
    authId: string | null,
    instituteId: string,
    filters?: PaymentFilterParams
  ) =>
    [
      ...feesQueryKeys.root(authId, instituteId),
      "payments",
      {
        from_date: filters?.from_date ?? null,
        to_date: filters?.to_date ?? null,
        course_id: filters?.course_id ?? null,
        fee_agreement_id: filters?.fee_agreement_id ?? null,
        status: filters?.status ?? null,
        limit: filters?.limit ?? 50,
        offset: filters?.offset ?? 0,
      },
    ] as const,

  receipts: (
    authId: string | null,
    instituteId: string,
    params?: PaginationParams
  ) =>
    [
      ...feesQueryKeys.root(authId, instituteId),
      "receipts",
      {
        limit: params?.limit ?? 50,
        offset: params?.offset ?? 0,
      },
    ] as const,

  receiptDetail: (
    authId: string | null,
    instituteId: string,
    receiptId: string
  ) =>
    [
      ...feesQueryKeys.root(authId, instituteId),
      "receipts",
      receiptId,
    ] as const,

  adjustments: (
    authId: string | null,
    instituteId: string,
    filters?: BaseFeeFilterParams
  ) =>
    [
      ...feesQueryKeys.root(authId, instituteId),
      "adjustments",
      {
        from_date: filters?.from_date ?? null,
        to_date: filters?.to_date ?? null,
        course_id: filters?.course_id ?? null,
        fee_agreement_id: filters?.fee_agreement_id ?? null,
        limit: filters?.limit ?? 50,
        offset: filters?.offset ?? 0,
      },
    ] as const,

  refunds: (
    authId: string | null,
    instituteId: string,
    filters?: BaseFeeFilterParams
  ) =>
    [
      ...feesQueryKeys.root(authId, instituteId),
      "refunds",
      {
        from_date: filters?.from_date ?? null,
        to_date: filters?.to_date ?? null,
        course_id: filters?.course_id ?? null,
        fee_agreement_id: filters?.fee_agreement_id ?? null,
        limit: filters?.limit ?? 50,
        offset: filters?.offset ?? 0,
      },
    ] as const,
} as const
