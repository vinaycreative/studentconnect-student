"use client"

import { useQuery } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import {
  getAdjustments,
  getFeeAgreementDetail,
  getFeeAgreements,
  getFeeSummary,
  getInstallments,
  getPayments,
  getReceiptDetail,
  getReceipts,
  getRefunds,
} from "@/features/fees/api"
import { feesQueryKeys } from "@/features/fees/query-keys"
import type {
  BaseFeeFilterParams,
  InstallmentFilterParams,
  PaginationParams,
  PaymentFilterParams,
} from "@/features/fees/types"

const FEES_STALE_TIME = 30_000

function isValidDateRange(filters?: {
  from_date?: string
  to_date?: string
}): boolean {
  return (
    !filters?.from_date ||
    !filters?.to_date ||
    filters.from_date <= filters.to_date
  )
}

export function useFeeSummary(
  instituteId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? feesQueryKeys.summary(authId, instituteId)
      : ["student", "institute-scoped", authId ?? "anonymous", "none", "fees", "summary"],
    queryFn: ({ signal }) => getFeeSummary(instituteId!, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: FEES_STALE_TIME,
    retry: 1,
  })
}

export function useFeeAgreements(
  instituteId: string | null | undefined,
  params?: PaginationParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? feesQueryKeys.agreements(authId, instituteId, params)
      : ["student", "institute-scoped", authId ?? "anonymous", "none", "fees", "agreements"],
    queryFn: ({ signal }) => getFeeAgreements(instituteId!, params, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: FEES_STALE_TIME,
    retry: 1,
  })
}

export function useFeeAgreementDetail(
  instituteId: string | null | undefined,
  agreementId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && agreementId
        ? feesQueryKeys.agreementDetail(authId, instituteId, agreementId)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "fees",
            "agreements",
            agreementId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getFeeAgreementDetail(instituteId!, agreementId!, signal),
    enabled:
      isAuthenticated &&
      Boolean(instituteId) &&
      Boolean(agreementId) &&
      enabled,
    staleTime: FEES_STALE_TIME,
    retry: false,
  })
}

export function useInstallments(
  instituteId: string | null | undefined,
  filters?: InstallmentFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()
  const validRange = isValidDateRange(filters)

  return useQuery({
    queryKey: instituteId
      ? feesQueryKeys.installments(authId, instituteId, filters)
      : ["student", "institute-scoped", authId ?? "anonymous", "none", "fees", "installments"],
    queryFn: ({ signal }) => getInstallments(instituteId!, filters, signal),
    enabled: isAuthenticated && Boolean(instituteId) && validRange && enabled,
    staleTime: FEES_STALE_TIME,
    retry: 1,
  })
}

export function usePayments(
  instituteId: string | null | undefined,
  filters?: PaymentFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()
  const validRange = isValidDateRange(filters)

  return useQuery({
    queryKey: instituteId
      ? feesQueryKeys.payments(authId, instituteId, filters)
      : ["student", "institute-scoped", authId ?? "anonymous", "none", "fees", "payments"],
    queryFn: ({ signal }) => getPayments(instituteId!, filters, signal),
    enabled: isAuthenticated && Boolean(instituteId) && validRange && enabled,
    staleTime: FEES_STALE_TIME,
    retry: 1,
  })
}

export function useReceipts(
  instituteId: string | null | undefined,
  params?: PaginationParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? feesQueryKeys.receipts(authId, instituteId, params)
      : ["student", "institute-scoped", authId ?? "anonymous", "none", "fees", "receipts"],
    queryFn: ({ signal }) => getReceipts(instituteId!, params, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: FEES_STALE_TIME,
    retry: 1,
  })
}

export function useReceiptDetail(
  instituteId: string | null | undefined,
  receiptId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && receiptId
        ? feesQueryKeys.receiptDetail(authId, instituteId, receiptId)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "fees",
            "receipts",
            receiptId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getReceiptDetail(instituteId!, receiptId!, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && Boolean(receiptId) && enabled,
    staleTime: FEES_STALE_TIME,
    retry: false,
  })
}

export function useAdjustments(
  instituteId: string | null | undefined,
  filters?: BaseFeeFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()
  const validRange = isValidDateRange(filters)

  return useQuery({
    queryKey: instituteId
      ? feesQueryKeys.adjustments(authId, instituteId, filters)
      : ["student", "institute-scoped", authId ?? "anonymous", "none", "fees", "adjustments"],
    queryFn: ({ signal }) => getAdjustments(instituteId!, filters, signal),
    enabled: isAuthenticated && Boolean(instituteId) && validRange && enabled,
    staleTime: FEES_STALE_TIME,
    retry: 1,
  })
}

export function useRefunds(
  instituteId: string | null | undefined,
  filters?: BaseFeeFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()
  const validRange = isValidDateRange(filters)

  return useQuery({
    queryKey: instituteId
      ? feesQueryKeys.refunds(authId, instituteId, filters)
      : ["student", "institute-scoped", authId ?? "anonymous", "none", "fees", "refunds"],
    queryFn: ({ signal }) => getRefunds(instituteId!, filters, signal),
    enabled: isAuthenticated && Boolean(instituteId) && validRange && enabled,
    staleTime: FEES_STALE_TIME,
    retry: 1,
  })
}
