import { http } from "@/lib/http"
import {
  adjustmentsResponseSchema,
  feeAgreementDetailResponseSchema,
  feeAgreementsResponseSchema,
  feeSummaryResponseSchema,
  installmentsResponseSchema,
  paymentsResponseSchema,
  receiptDetailResponseSchema,
  receiptsResponseSchema,
  refundsResponseSchema,
} from "@/features/fees/schema"
import type {
  AdjustmentItem,
  BaseFeeFilterParams,
  FeeAgreement,
  FeeSummaryData,
  InstallmentFilterParams,
  InstallmentListItem,
  PaginatedList,
  PaginationParams,
  PaymentFilterParams,
  PaymentItem,
  ReceiptItem,
  RefundItem,
} from "@/features/fees/types"

export const DEFAULT_FEES_PAGE_LIMIT = 20
export const DEFAULT_AGREEMENTS_PAGE_LIMIT = 50

function buildBaseParams(
  filters?: BaseFeeFilterParams,
  defaultLimit = DEFAULT_FEES_PAGE_LIMIT
): Record<string, string | number> {
  const params: Record<string, string | number> = {
    limit: filters?.limit ?? defaultLimit,
    offset: filters?.offset ?? 0,
  }
  if (filters?.from_date) {
    params.from_date = filters.from_date
  }
  if (filters?.to_date) {
    params.to_date = filters.to_date
  }
  if (filters?.course_id) {
    params.course_id = filters.course_id
  }
  if (filters?.fee_agreement_id) {
    params.fee_agreement_id = filters.fee_agreement_id
  }
  return params
}

export async function getFeeSummary(
  instituteId: string,
  signal?: AbortSignal
): Promise<FeeSummaryData> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/fee-summary`,
    { instituteId, signal }
  )
  return feeSummaryResponseSchema.parse(response.data).data
}

export async function getFeeAgreements(
  instituteId: string,
  params?: PaginationParams,
  signal?: AbortSignal
): Promise<PaginatedList<FeeAgreement>> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/fee-agreements`,
    {
      params: {
        limit: params?.limit ?? DEFAULT_AGREEMENTS_PAGE_LIMIT,
        offset: params?.offset ?? 0,
      },
      instituteId,
      signal,
    }
  )
  const parsed = feeAgreementsResponseSchema.parse(response.data)
  return {
    items: parsed.data.agreements,
    pagination: parsed.pagination,
  }
}

export async function getFeeAgreementDetail(
  instituteId: string,
  agreementId: string,
  signal?: AbortSignal
): Promise<FeeAgreement> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/fee-agreements/${encodeURIComponent(agreementId)}`,
    { instituteId, signal }
  )
  return feeAgreementDetailResponseSchema.parse(response.data).data.agreement
}

export async function getInstallments(
  instituteId: string,
  filters?: InstallmentFilterParams,
  signal?: AbortSignal
): Promise<PaginatedList<InstallmentListItem>> {
  const params = buildBaseParams(filters)
  if (filters?.status) {
    params.status = filters.status
  }
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/installments`,
    { params, instituteId, signal }
  )
  const parsed = installmentsResponseSchema.parse(response.data)
  return {
    items: parsed.data.installments,
    pagination: parsed.pagination,
  }
}

export async function getPayments(
  instituteId: string,
  filters?: PaymentFilterParams,
  signal?: AbortSignal
): Promise<PaginatedList<PaymentItem>> {
  const params = buildBaseParams(filters)
  if (filters?.status) {
    params.status = filters.status
  }
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/payments`,
    { params, instituteId, signal }
  )
  const parsed = paymentsResponseSchema.parse(response.data)
  return {
    items: parsed.data.payments,
    pagination: parsed.pagination,
  }
}

export async function getReceipts(
  instituteId: string,
  params?: PaginationParams,
  signal?: AbortSignal
): Promise<PaginatedList<ReceiptItem>> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/receipts`,
    {
      params: {
        limit: params?.limit ?? DEFAULT_FEES_PAGE_LIMIT,
        offset: params?.offset ?? 0,
      },
      instituteId,
      signal,
    }
  )
  const parsed = receiptsResponseSchema.parse(response.data)
  return {
    items: parsed.data.receipts,
    pagination: parsed.pagination,
  }
}

export async function getReceiptDetail(
  instituteId: string,
  receiptId: string,
  signal?: AbortSignal
): Promise<ReceiptItem> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/receipts/${encodeURIComponent(receiptId)}`,
    { instituteId, signal }
  )
  return receiptDetailResponseSchema.parse(response.data).data.receipt
}

export async function getAdjustments(
  instituteId: string,
  filters?: BaseFeeFilterParams,
  signal?: AbortSignal
): Promise<PaginatedList<AdjustmentItem>> {
  const params = buildBaseParams(filters)
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/adjustments`,
    { params, instituteId, signal }
  )
  const parsed = adjustmentsResponseSchema.parse(response.data)
  return {
    items: parsed.data.adjustments,
    pagination: parsed.pagination,
  }
}

export async function getRefunds(
  instituteId: string,
  filters?: BaseFeeFilterParams,
  signal?: AbortSignal
): Promise<PaginatedList<RefundItem>> {
  const params = buildBaseParams(filters)
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/refunds`,
    { params, instituteId, signal }
  )
  const parsed = refundsResponseSchema.parse(response.data)
  return {
    items: parsed.data.refunds,
    pagination: parsed.pagination,
  }
}
