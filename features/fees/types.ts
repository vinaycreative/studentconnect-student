import type { z } from "zod"

import type {
  additionalChargeSchema,
  adjustmentItemSchema,
  feeAgreementInstallmentSchema,
  feeAgreementSchema,
  feeCourseSummarySchema,
  feePaginationSchema,
  feeSummaryResponseSchema,
  installmentListItemSchema,
  paymentAllocationSchema,
  paymentItemSchema,
  receiptItemSchema,
  refundItemSchema,
} from "@/features/fees/schema"

export type FeePagination = z.infer<typeof feePaginationSchema>
export type FeeCourseSummary = z.infer<typeof feeCourseSummarySchema>
export type FeeSummaryData = z.infer<typeof feeSummaryResponseSchema>["data"]
export type AdditionalCharge = z.infer<typeof additionalChargeSchema>
export type FeeAgreementInstallment = z.infer<
  typeof feeAgreementInstallmentSchema
>
export type FeeAgreement = z.infer<typeof feeAgreementSchema>
export type InstallmentListItem = z.infer<typeof installmentListItemSchema>
export type PaymentAllocation = z.infer<typeof paymentAllocationSchema>
export type PaymentItem = z.infer<typeof paymentItemSchema>
export type ReceiptItem = z.infer<typeof receiptItemSchema>
export type AdjustmentItem = z.infer<typeof adjustmentItemSchema>
export type RefundItem = z.infer<typeof refundItemSchema>

export type FeeAgreementStatus = FeeAgreement["agreement_status"]

export type InstallmentStatusFilter =
  | "upcoming"
  | "due_today"
  | "overdue"
  | "paid"
  | "partially_paid"
  | "unpaid"

export type PaymentStatusFilter =
  | "pending"
  | "recorded"
  | "failed"
  | "voided"

export type PaginationParams = {
  limit?: number
  offset?: number
}

export type BaseFeeFilterParams = PaginationParams & {
  from_date?: string
  to_date?: string
  course_id?: string
  fee_agreement_id?: string
}

export type InstallmentFilterParams = BaseFeeFilterParams & {
  status?: InstallmentStatusFilter
}

export type PaymentFilterParams = BaseFeeFilterParams & {
  status?: PaymentStatusFilter
}

export type PaginatedList<T> = {
  items: T[]
  pagination: FeePagination
}
