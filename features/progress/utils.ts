import { normalizeHttpError } from "@/lib/http"
import type { ExamBadgeVariant } from "@/features/exams/types"
import type { AchievementConsentField } from "@/features/progress/types"

export const CONSENT_FIELD_LABELS: Record<
  AchievementConsentField,
  { label: string; description: string }
> = {
  name: { label: "Student Name", description: "Your display name" },
  exam: { label: "Examination Title", description: "Name of the examination" },
  rank: { label: "Rank & Scope", description: "Your qualifying rank position" },
  marks: { label: "Marks Obtained", description: "Obtained and maximum marks" },
  percentage: { label: "Score Percentage", description: "Your exam percentage" },
  achievement_date: {
    label: "Achievement Date",
    description: "Date the achievement was earned",
  },
  course: { label: "Course", description: "Associated course name" },
  batch: { label: "Batch", description: "Associated batch name" },
  reward: { label: "Reward Description", description: "Title/details of reward" },
  headline: { label: "Headline", description: "Institute showcase headline" },
}

export function formatRankingScopeLabel(scopeType: string): string {
  switch (scopeType) {
    case "batch":
      return "Batch Ranking"
    case "branch":
      return "Branch Ranking"
    case "institute":
      return "Institute Ranking"
    default:
      return scopeType
        .replace(/_/g, " ")
        .replace(/\b\w/g, (char) => char.toUpperCase())
  }
}

export function getRewardStatusMeta(status: string): {
  label: string
  variant: ExamBadgeVariant
} {
  switch (status.toLowerCase()) {
    case "distributed":
      return { label: "Distributed", variant: "success" }
    case "confirmed":
      return { label: "Confirmed", variant: "info" }
    case "pending":
    case "awarded":
      return { label: "Pending", variant: "warning" }
    case "cancelled":
    case "withdrawn":
      return { label: "Withdrawn", variant: "secondary" }
    default:
      return {
        label: status
          .replace(/_/g, " ")
          .replace(/\b\w/g, (char) => char.toUpperCase()),
        variant: "secondary",
      }
  }
}

export function getAchievementPublicationMeta(status: string): {
  label: string
  variant: ExamBadgeVariant
  isPublic: boolean
} {
  switch (status.toLowerCase()) {
    case "published":
      return { label: "Public", variant: "success", isPublic: true }
    case "unpublished":
      return { label: "Unpublished", variant: "secondary", isPublic: false }
    case "invalidated":
      return { label: "Withdrawn", variant: "error", isPublic: false }
    default:
      return { label: "Private", variant: "secondary", isPublic: false }
  }
}

export function getAchievementStatusMeta(status: string): {
  label: string
  variant: ExamBadgeVariant
} {
  switch (status.toLowerCase()) {
    case "published":
      return { label: "Published", variant: "success" }
    case "approved":
      return { label: "Approved", variant: "info" }
    case "verified":
    case "earned":
      return { label: "Earned", variant: "success" }
    case "unpublished":
      return { label: "Unpublished", variant: "secondary" }
    case "invalidated":
      return { label: "Withdrawn", variant: "error" }
    default:
      return {
        label: status
          .replace(/_/g, " ")
          .replace(/\b\w/g, (char) => char.toUpperCase()),
        variant: "secondary",
      }
  }
}

export function getConsentStatusMeta(status: string): {
  label: string
  variant: ExamBadgeVariant
  isActive: boolean
} {
  switch (status.toLowerCase()) {
    case "active":
    case "granted":
      return { label: "Consent Given", variant: "success", isActive: true }
    case "withdrawn":
      return { label: "Consent Withdrawn", variant: "warning", isActive: false }
    default:
      return { label: "Not Granted", variant: "secondary", isActive: false }
  }
}

export function formatRewardValue(
  amount: number | null | undefined,
  currency: string | null | undefined
): string | null {
  if (amount === null || amount === undefined || !Number.isFinite(amount)) {
    return null
  }
  const code = currency?.trim().toUpperCase()
  if (code) {
    try {
      return new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: code,
        maximumFractionDigits: Number.isInteger(amount) ? 0 : 2,
      }).format(amount)
    } catch {
      return `${code} ${amount}`
    }
  }
  return String(amount)
}

export function mapProgressError(error: unknown): {
  title: string
  message: string
  retryable: boolean
  notFound?: boolean
} {
  const normalized = normalizeHttpError(error)
  if (
    normalized.status === 404 ||
    normalized.code === "RANKING_NOT_FOUND" ||
    normalized.code === "RANKING_NOT_FINALIZED" ||
    normalized.code === "ACHIEVEMENT_NOT_FOUND"
  ) {
    return {
      title: "Not available yet",
      message:
        normalized.code === "RANKING_NOT_FINALIZED"
          ? "Rankings for this examination have not been finalized yet."
          : "This record is not currently available under your account or selected institute.",
      retryable: false,
      notFound: true,
    }
  }

  if (normalized.status === 403) {
    return {
      title: "Access restricted",
      message:
        normalized.message ||
        "You do not have permission to perform this action right now.",
      retryable: false,
    }
  }

  if (normalized.status === 409) {
    return {
      title: "Conflict detected",
      message:
        normalized.message ||
        "The requested update conflicts with the current record state.",
      retryable: false,
    }
  }

  return {
    title: "Unable to load data",
    message:
      normalized.message || "Something went wrong while loading this section.",
    retryable: true,
  }
}
