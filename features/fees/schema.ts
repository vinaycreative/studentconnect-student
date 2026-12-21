import { z } from "zod"

/**
 * Backend returns decimal amounts as fixed strings (e.g. "1200.00"), though
 * some Postgres/JSON paths may supply numbers. Preserve numeric strings without
 * rounding or recalculating balances.
 */
const moneySchema = z.union([z.string(), z.number()]).transform((v) => String(v))

const paginationSchema = z.object({
  total: z.number(),
  limit: z.number(),
  offset: z.number(),
})

const courseRefSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
})

const branchRefSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
})

const feeAgreementRefSchema = z.object({
  id: z.string(),
  currency: z.string(),
  course: courseRefSchema.nullable(),
})

const feeAgreementCourseRefSchema = z.object({
  id: z.string(),
  course: courseRefSchema.nullable(),
})

// 1. GET /fee-summary
export const feeCourseSummarySchema = z.object({
  course: courseRefSchema,
  currency: z.string(),
  total_agreed_fees: moneySchema,
  effective_fee_amount: moneySchema,
  effective_adjustment_amount: moneySchema,
  total_paid_amount: moneySchema,
  outstanding_balance: moneySchema,
  overdue_amount: moneySchema,
  upcoming_installment_amount: moneySchema,
  upcoming_installment_due_date: z.string().nullable(),
})

export const feeSummaryResponseSchema = z.object({
  data: z.object({
    currency: z.string().nullable(),
    total_agreed_fees: moneySchema,
    effective_fee_amount: moneySchema,
    total_paid_amount: moneySchema,
    outstanding_balance: moneySchema,
    overdue_amount: moneySchema,
    upcoming_installment_amount: moneySchema,
    upcoming_installment_due_date: z.string().nullable(),
    course_summaries: z.array(feeCourseSummarySchema),
  }),
})

// 2. Fee Agreements & Installments
export const additionalChargeSchema = z.object({
  name: z.string().nullable(),
  amount: moneySchema,
})

export const feeAgreementInstallmentSchema = z.object({
  id: z.string(),
  installment_number: z.number(),
  name: z.string().nullable().optional(),
  amount: moneySchema,
  due_date: z.string(),
  paid_amount: moneySchema,
  remaining_amount: moneySchema,
  payment_status: z.string(),
  due_status: z.string(),
  schedule_status: z.enum(["effective", "superseded"]),
})

export const feeAgreementSchema = z.object({
  id: z.string(),
  currency: z.string(),
  base_amount: moneySchema,
  discount_type: z.string().nullable().optional(),
  discount_value: moneySchema.nullable().optional(),
  discount_amount: moneySchema,
  scholarship_amount: moneySchema,
  additional_charges: z.array(additionalChargeSchema),
  agreed_amount: moneySchema,
  effective_adjustment_amount: moneySchema,
  effective_amount: moneySchema,
  agreement_status: z.enum(["paid", "overdue", "partially_paid", "unpaid"]),
  agreed_at: z.string(),
  enrollment: z.object({
    id: z.string(),
    enrollment_code: z.string(),
    status: z.string(),
    course: courseRefSchema.nullable(),
    branch: branchRefSchema.nullable(),
  }),
  financial_summary: z.object({
    paid_amount: moneySchema,
    outstanding_balance: moneySchema,
    overdue_amount: moneySchema,
    unallocated_credit: moneySchema,
    next_due_date: z.string().nullable(),
  }),
  installments: z.array(feeAgreementInstallmentSchema),
})

export const feeAgreementsResponseSchema = z.object({
  data: z.object({
    agreements: z.array(feeAgreementSchema),
  }),
  pagination: paginationSchema,
})

export const feeAgreementDetailResponseSchema = z.object({
  data: z.object({
    agreement: feeAgreementSchema,
  }),
})

// 3. Installments
export const installmentListItemSchema = feeAgreementInstallmentSchema.extend({
  fee_agreement: feeAgreementRefSchema,
})

export const installmentsResponseSchema = z.object({
  data: z.object({
    installments: z.array(installmentListItemSchema),
  }),
  pagination: paginationSchema,
})

// 4. Payments (no transaction_reference returned by student endpoint)
export const paymentAllocationSchema = z.object({
  id: z.string(),
  installment_id: z.string().nullable(),
  amount: moneySchema,
  entry_type: z.string(),
  created_at: z.string(),
})

export const paymentReceiptRefSchema = z.object({
  receipt_number: z.string(),
  status: z.enum(["issued", "voided"]),
  issued_at: z.string(),
})

export const paymentItemSchema = z.object({
  id: z.string(),
  payment_code: z.string(),
  amount: moneySchema,
  payment_method: z.string(),
  payment_date: z.string(),
  status: z.string(),
  fee_agreement: feeAgreementRefSchema,
  allocations: z.array(paymentAllocationSchema),
  receipt: paymentReceiptRefSchema.nullable(),
})

export const paymentsResponseSchema = z.object({
  data: z.object({
    payments: z.array(paymentItemSchema),
  }),
  pagination: paginationSchema,
})

// 5. Receipts (allowlisted snapshot only; no file download URL exists)
const receiptSnapshotSchema = z
  .object({
    institute: z
      .object({
        id: z.string().nullable().optional(),
        name: z.string().nullable().optional(),
        code: z.string().nullable().optional(),
        branding: z
          .object({
            logo_url: z.string().nullable().optional(),
          })
          .nullable()
          .optional(),
      })
      .nullable()
      .optional(),
    branch: z
      .object({
        id: z.string().nullable().optional(),
        name: z.string().nullable().optional(),
        code: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
    student: z
      .object({
        id: z.string().nullable().optional(),
        code: z.string().nullable().optional(),
        name: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
    enrollment: z
      .object({
        id: z.string().nullable().optional(),
        code: z.string().nullable().optional(),
        course_id: z.string().nullable().optional(),
        course_name: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
    payment: z
      .object({
        id: z.string().nullable().optional(),
        code: z.string().nullable().optional(),
        amount: moneySchema.nullable().optional(),
        method: z.string().nullable().optional(),
        payment_date: z.string().nullable().optional(),
        currency: z.string().nullable().optional(),
      })
      .nullable()
      .optional(),
  })
  .nullable()

export const receiptItemSchema = z.object({
  id: z.string(),
  receipt_number: z.string(),
  status: z.enum(["issued", "voided"]),
  issued_at: z.string(),
  snapshot: receiptSnapshotSchema,
  payment: z.object({
    id: z.string(),
    payment_code: z.string(),
    payment_date: z.string(),
    amount: moneySchema,
    payment_method: z.string(),
  }),
  fee_agreement: feeAgreementRefSchema,
})

export const receiptsResponseSchema = z.object({
  data: z.object({
    receipts: z.array(receiptItemSchema),
  }),
  pagination: paginationSchema,
})

export const receiptDetailResponseSchema = z.object({
  data: z.object({
    receipt: receiptItemSchema,
  }),
})

// 6. Adjustments
export const adjustmentItemSchema = z.object({
  id: z.string(),
  adjustment_type: z.string(),
  direction: z.string(),
  amount: moneySchema,
  effective_date: z.string(),
  reverses_adjustment_id: z.string().nullable(),
  fee_agreement: feeAgreementCourseRefSchema,
})

export const adjustmentsResponseSchema = z.object({
  data: z.object({
    adjustments: z.array(adjustmentItemSchema),
  }),
  pagination: paginationSchema,
})

// 7. Refunds
export const refundItemSchema = z.object({
  id: z.string(),
  refund_code: z.string(),
  amount: moneySchema,
  refund_method: z.string(),
  refund_date: z.string(),
  payment_id: z.string().nullable(),
  fee_agreement: feeAgreementCourseRefSchema,
})

export const refundsResponseSchema = z.object({
  data: z.object({
    refunds: z.array(refundItemSchema),
  }),
  pagination: paginationSchema,
})

export { paginationSchema as feePaginationSchema }
