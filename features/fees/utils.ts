import { normalizeHttpError } from "@/lib/http"
import type {
  FeeAgreement,
  FeeAgreementStatus,
} from "@/features/fees/types"

export {
  formatInstituteDate,
  formatInstituteDateTime,
  formatMoney,
  parseMoneyAmount,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function isValidIsoDate(value: string | null | undefined): boolean {
  return Boolean(value && ISO_DATE_PATTERN.test(value))
}

export type BadgeVariant =
  | "default"
  | "info"
  | "warning"
  | "success"
  | "error"
  | "secondary"

export function getAgreementStatusMeta(status: FeeAgreementStatus): {
  label: string
  variant: BadgeVariant
} {
  switch (status) {
    case "paid":
      return { label: "Paid", variant: "success" }
    case "overdue":
      return { label: "Overdue", variant: "error" }
    case "partially_paid":
      return { label: "Partially Paid", variant: "warning" }
    case "unpaid":
      return { label: "Unpaid", variant: "info" }
    default:
      return { label: status, variant: "secondary" }
  }
}

export function getInstallmentPaymentStatusMeta(status: string): {
  label: string
  variant: BadgeVariant
} {
  switch (status) {
    case "paid":
      return { label: "Paid", variant: "success" }
    case "partially_paid":
      return { label: "Partially Paid", variant: "warning" }
    case "unpaid":
      return { label: "Unpaid", variant: "secondary" }
    default:
      return { label: formatLabel(status), variant: "secondary" }
  }
}

export function getInstallmentDueStatusMeta(
  dueStatus: string,
  paymentStatus: string
): {
  label: string
  variant: BadgeVariant
} {
  if (paymentStatus === "paid") {
    return { label: "Settled", variant: "success" }
  }
  switch (dueStatus) {
    case "overdue":
      return { label: "Overdue", variant: "error" }
    case "due_today":
      return { label: "Due Today", variant: "warning" }
    case "upcoming":
      return { label: "Upcoming", variant: "info" }
    default:
      return { label: formatLabel(dueStatus), variant: "secondary" }
  }
}

export function getPaymentStatusMeta(status: string): {
  label: string
  variant: BadgeVariant
} {
  switch (status) {
    case "recorded":
      return { label: "Recorded", variant: "success" }
    case "pending":
      return { label: "Pending", variant: "warning" }
    case "failed":
      return { label: "Failed", variant: "error" }
    case "voided":
      return { label: "Voided", variant: "error" }
    default:
      return { label: formatLabel(status), variant: "secondary" }
  }
}

export function getReceiptStatusMeta(status: "issued" | "voided"): {
  label: string
  variant: BadgeVariant
} {
  switch (status) {
    case "issued":
      return { label: "Issued", variant: "success" }
    case "voided":
      return { label: "Voided", variant: "error" }
  }
}

export function getAdjustmentDirectionMeta(direction: string): {
  label: string
  sign: string
  variant: BadgeVariant
} {
  switch (direction.toLowerCase()) {
    case "increase":
      return { label: "Increase", sign: "+", variant: "warning" }
    case "decrease":
      return { label: "Decrease", sign: "−", variant: "success" }
    default:
      return { label: formatLabel(direction), sign: "", variant: "secondary" }
  }
}

export function formatLabel(raw: string | null | undefined): string {
  if (!raw) {
    return "—"
  }
  return raw
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export function formatPaymentMethod(method: string | null | undefined): string {
  if (!method) {
    return "—"
  }
  switch (method.toLowerCase()) {
    case "upi":
      return "UPI"
    case "neft":
      return "NEFT"
    case "rtgs":
      return "RTGS"
    case "imps":
      return "IMPS"
    case "bank_transfer":
      return "Bank Transfer"
    case "credit_card":
      return "Credit Card"
    case "debit_card":
      return "Debit Card"
    case "card":
      return "Card"
    case "cash":
      return "Cash"
    case "cheque":
      return "Cheque"
    case "dd":
      return "Demand Draft"
    case "online":
      return "Online"
    default:
      return formatLabel(method)
  }
}

export function buildCurrencyByAgreementMap(
  agreements: FeeAgreement[]
): Map<string, string> {
  const map = new Map<string, string>()
  for (const agreement of agreements) {
    map.set(agreement.id, agreement.currency)
  }
  return map
}

export function getUniqueCourseOptionsFromAgreements(
  agreements: FeeAgreement[]
): Array<{ id: string; code: string; name: string }> {
  const map = new Map<string, { id: string; code: string; name: string }>()
  for (const agreement of agreements) {
    const course = agreement.enrollment.course
    if (course && !map.has(course.id)) {
      map.set(course.id, course)
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export function mapFeesError(error: unknown): {
  title: string
  message: string
  retryable: boolean
} {
  const normalized = normalizeHttpError(error)

  switch (normalized.code) {
    case "STUDENT_FEE_AGREEMENT_NOT_FOUND":
      return {
        title: "Fee agreement not found",
        message:
          "This fee agreement does not exist or is not accessible for your student profile.",
        retryable: false,
      }
    case "STUDENT_RECEIPT_NOT_FOUND":
      return {
        title: "Receipt not found",
        message:
          "This receipt does not exist or is not accessible for your student profile.",
        retryable: false,
      }
    case "STUDENT_FEES_LOOKUP_FAILED":
      return {
        title: "Could not load financial records",
        message:
          "Your fee records are temporarily unavailable. Please try again.",
        retryable: true,
      }
    case "VALIDATION_ERROR":
      return {
        title: "Invalid filter criteria",
        message:
          "Please verify your selected date range or filters and try again.",
        retryable: false,
      }
    case "RATE_LIMIT_EXCEEDED":
      return {
        title: "Too many requests",
        message: "Please wait a moment before refreshing.",
        retryable: true,
      }
    default:
      if (normalized.status === 403) {
        return {
          title: "Fees & Billing unavailable",
          message:
            "You do not currently have access to financial records for the selected institute.",
          retryable: false,
        }
      }
      if (normalized.status === 404) {
        return {
          title: "Record not found",
          message: "This financial record is not available right now.",
          retryable: false,
        }
      }
      return {
        title: "Unable to load fee data",
        message:
          "Something went wrong while fetching your financial records. Please retry.",
        retryable: true,
      }
  }
}
