import {
  AwardIcon,
  BellIcon,
  BookOpenIcon,
  CalendarCheck2Icon,
  CalendarClockIcon,
  CalendarIcon,
  CalendarX2Icon,
  CheckCircle2Icon,
  ClockIcon,
  FileTextIcon,
  GiftIcon,
  GraduationCapIcon,
  LayersIcon,
  ReceiptIcon,
  ShieldCheckIcon,
  TrophyIcon,
  UsersIcon,
  WalletIcon,
  type LucideIcon,
} from "lucide-react"

import { resolveSafeTimeZone } from "@/features/dashboard/utils"
import { isValidUuid } from "@/features/exams/attempt-utils"
import type { ExamBadgeVariant } from "@/features/exams/types"
import type {
  NotificationActionLink,
  NotificationDateGroup,
  StudentNotification,
} from "@/features/notifications/types"

export type NotificationCategoryOption = {
  value: string
  label: string
  entitlement?: "academic.enabled" | "fees.enabled"
}

/**
 * Exact notification_type values emitted & filtered by `student-notifications.routes.ts`.
 */
export const SUPPORTED_NOTIFICATION_TYPES: ReadonlyArray<NotificationCategoryOption> = [
  { value: "admission_confirmed", label: "Admission Confirmed" },
  { value: "batch_assignment_changed", label: "Batch Allocation" },
  { value: "announcement_published", label: "Announcements" },
  { value: "academic_material_published", label: "Academic Material", entitlement: "academic.enabled" },
  { value: "assignment_published", label: "Assignment Published", entitlement: "academic.enabled" },
  { value: "assignment_approaching", label: "Assignment Reminder", entitlement: "academic.enabled" },
  { value: "assignment_deadline_changed", label: "Assignment Deadline", entitlement: "academic.enabled" },
  { value: "assignment_evaluated", label: "Assignment Evaluated", entitlement: "academic.enabled" },
  { value: "absence_finalized", label: "Absence Finalized", entitlement: "academic.enabled" },
  { value: "attendance_corrected", label: "Attendance Updated", entitlement: "academic.enabled" },
  { value: "holiday_changed", label: "Holiday Update", entitlement: "academic.enabled" },
  { value: "lecture_cancelled", label: "Lecture Cancelled", entitlement: "academic.enabled" },
  { value: "lecture_rescheduled", label: "Lecture Rescheduled", entitlement: "academic.enabled" },
  { value: "exam_scheduled", label: "Exam Scheduled", entitlement: "academic.enabled" },
  { value: "exam_approaching", label: "Exam Reminder", entitlement: "academic.enabled" },
  { value: "online_exam_published", label: "Online Exam Published", entitlement: "academic.enabled" },
  { value: "exam_schedule_changed", label: "Exam Schedule Changed", entitlement: "academic.enabled" },
  { value: "exam_cancelled", label: "Exam Cancelled", entitlement: "academic.enabled" },
  { value: "practice_test_available", label: "Practice Test", entitlement: "academic.enabled" },
  { value: "results_published", label: "Results Published", entitlement: "academic.enabled" },
  { value: "results_corrected", label: "Result Updated", entitlement: "academic.enabled" },
  { value: "ranking_published", label: "Ranking Published", entitlement: "academic.enabled" },
  { value: "reward_updated", label: "Reward Updated", entitlement: "academic.enabled" },
  { value: "student_achievement_verified", label: "Achievement Verified", entitlement: "academic.enabled" },
  { value: "fee_agreement_available", label: "Fee Agreement", entitlement: "fees.enabled" },
  { value: "installment_due_date_changed", label: "Installment Due Date", entitlement: "fees.enabled" },
  { value: "installment_reminder_due", label: "Fee Reminder", entitlement: "fees.enabled" },
  { value: "payment_confirmed", label: "Payment Confirmed", entitlement: "fees.enabled" },
  { value: "receipt_available", label: "Receipt Available", entitlement: "fees.enabled" },
  { value: "fee_adjustment_applied", label: "Fee Adjustment", entitlement: "fees.enabled" },
  { value: "fee_refund_processed", label: "Refund Processed", entitlement: "fees.enabled" },
]

export function formatUnreadCountBadge(count: number | null | undefined): string | null {
  if (typeof count !== "number" || !Number.isFinite(count) || count <= 0) {
    return null
  }
  return count > 99 ? "99+" : String(Math.floor(count))
}

export function getNotificationBellAriaLabel(
  unreadCount: number | null | undefined,
  options?: { isLoading?: boolean; isError?: boolean }
): string {
  if (options?.isError) {
    return "Notifications (unread count unavailable)"
  }
  if (options?.isLoading) {
    return "Notifications (loading unread count)"
  }
  const badge = formatUnreadCountBadge(unreadCount)
  if (!badge) {
    return "Notifications"
  }
  return `Notifications (${badge} unread)`
}

export function getNotificationVisualMeta(type: string): {
  label: string
  icon: LucideIcon
  tileClass: string
  badgeVariant: ExamBadgeVariant
} {
  switch (type) {
    case "admission_confirmed":
      return {
        label: "Admission",
        icon: BookOpenIcon,
        tileClass: "bg-info-soft text-info-soft-foreground",
        badgeVariant: "info",
      }
    case "batch_assignment_changed":
      return {
        label: "Batch Update",
        icon: UsersIcon,
        tileClass: "bg-surface-subtle text-foreground/80",
        badgeVariant: "secondary",
      }
    case "absence_finalized":
    case "attendance_corrected":
      return {
        label: "Attendance",
        icon: CalendarCheck2Icon,
        tileClass:
          type === "absence_finalized"
            ? "bg-warning-soft text-warning-soft-foreground"
            : "bg-info-soft text-info-soft-foreground",
        badgeVariant: type === "absence_finalized" ? "warning" : "info",
      }
    case "holiday_changed":
      return {
        label: "Holiday",
        icon: CalendarIcon,
        tileClass: "bg-info-soft text-info-soft-foreground",
        badgeVariant: "info",
      }
    case "announcement_published":
      return {
        label: "Announcement",
        icon: BellIcon,
        tileClass: "bg-primary-soft text-primary",
        badgeVariant: "default",
      }
    case "ranking_published":
      return {
        label: "Ranking",
        icon: TrophyIcon,
        tileClass: "bg-warning-soft text-warning-soft-foreground",
        badgeVariant: "warning",
      }
    case "reward_updated":
      return {
        label: "Reward",
        icon: GiftIcon,
        tileClass: "bg-warning-soft text-warning-soft-foreground",
        badgeVariant: "warning",
      }
    case "student_achievement_verified":
      return {
        label: "Achievement",
        icon: AwardIcon,
        tileClass: "bg-warning-soft text-warning-soft-foreground",
        badgeVariant: "success",
      }
    case "results_published":
    case "results_corrected":
      return {
        label: type === "results_corrected" ? "Result Updated" : "Results",
        icon: GraduationCapIcon,
        tileClass: "bg-success-soft text-success-soft-foreground",
        badgeVariant: "success",
      }
    case "assignment_published":
    case "assignment_deadline_changed":
    case "assignment_approaching":
    case "assignment_evaluated":
      return {
        label:
          type === "assignment_evaluated"
            ? "Assignment Evaluated"
            : type === "assignment_deadline_changed"
              ? "Deadline Update"
              : type === "assignment_approaching"
                ? "Assignment Due"
                : "Assignment",
        icon: type === "assignment_approaching" ? ClockIcon : FileTextIcon,
        tileClass:
          type === "assignment_approaching"
            ? "bg-warning-soft text-warning-soft-foreground"
            : "bg-purple-soft text-purple-soft-foreground",
        badgeVariant: type === "assignment_approaching" ? "warning" : "default",
      }
    case "academic_material_published":
      return {
        label: "Material",
        icon: BookOpenIcon,
        tileClass: "bg-teal-soft text-teal-soft-foreground",
        badgeVariant: "info",
      }
    case "lecture_cancelled":
    case "lecture_rescheduled":
      return {
        label: type === "lecture_cancelled" ? "Lecture Cancelled" : "Lecture Update",
        icon:
          type === "lecture_cancelled" ? CalendarX2Icon : CalendarClockIcon,
        tileClass:
          type === "lecture_cancelled"
            ? "bg-error-soft text-error-soft-foreground"
            : "bg-teal-soft text-teal-soft-foreground",
        badgeVariant: type === "lecture_cancelled" ? "error" : "info",
      }
    case "exam_scheduled":
    case "exam_approaching":
    case "online_exam_published":
    case "exam_schedule_changed":
    case "exam_cancelled":
      return {
        label:
          type === "exam_cancelled"
            ? "Exam Cancelled"
            : type === "online_exam_published"
              ? "Online Exam"
              : type === "exam_approaching"
                ? "Exam Reminder"
                : type === "exam_schedule_changed"
                  ? "Exam Rescheduled"
                  : "Examination",
        icon:
          type === "exam_approaching"
            ? ClockIcon
            : type === "exam_schedule_changed"
              ? CalendarClockIcon
              : type === "exam_cancelled"
                ? CalendarX2Icon
                : FileTextIcon,
        tileClass:
          type === "exam_approaching"
            ? "bg-warning-soft text-warning-soft-foreground"
            : type === "exam_cancelled"
              ? "bg-error-soft text-error-soft-foreground"
              : type === "exam_schedule_changed"
                ? "bg-info-soft text-info-soft-foreground"
                : "bg-surface-subtle text-foreground/80",
        badgeVariant:
          type === "exam_cancelled"
            ? "error"
            : type === "exam_approaching"
              ? "warning"
              : "info",
      }
    case "practice_test_available":
      return {
        label: "Practice Test",
        icon: LayersIcon,
        tileClass: "bg-primary-soft text-primary",
        badgeVariant: "default",
      }
    case "fee_agreement_available":
    case "installment_due_date_changed":
    case "installment_reminder_due":
    case "payment_confirmed":
    case "receipt_available":
    case "fee_adjustment_applied":
    case "fee_refund_processed":
      return {
        label:
          type === "receipt_available"
            ? "Receipt"
            : type === "payment_confirmed"
              ? "Payment"
              : type === "installment_reminder_due"
                ? "Fee Reminder"
                : "Fees",
        icon:
          type === "payment_confirmed"
            ? CheckCircle2Icon
            : type === "receipt_available"
              ? ReceiptIcon
              : WalletIcon,
        tileClass:
          type === "payment_confirmed"
            ? "bg-success-soft text-success-soft-foreground"
            : type === "installment_reminder_due"
              ? "bg-warning-soft text-warning-soft-foreground"
              : "bg-primary-soft text-primary",
        badgeVariant:
          type === "payment_confirmed"
            ? "success"
            : type === "installment_reminder_due"
              ? "warning"
              : "secondary",
      }
    default:
      if (/security|login|password|account/i.test(type)) {
        return {
          label: "Security",
          icon: ShieldCheckIcon,
          tileClass: "bg-info-soft text-info-soft-foreground",
          badgeVariant: "info",
        }
      }
      return {
        label: type
          .replace(/_/g, " ")
          .replace(/\b\w/g, (char) => char.toUpperCase()),
        icon: BellIcon,
        tileClass: "bg-surface-subtle text-muted-foreground",
        badgeVariant: "secondary",
      }
  }
}

function readUuidField(
  actionData: Record<string, unknown> | null | undefined,
  keys: string[]
): string | null {
  if (!actionData || typeof actionData !== "object") return null
  for (const key of keys) {
    const val = actionData[key]
    if (typeof val === "string" && isValidUuid(val)) return val
  }
  return null
}

/**
 * Resolves safe internal Student Portal navigation targets strictly from
 * backend `notification_type` and validated UUID fields in `action_data`.
 * Never returns external URLs or unvalidated dynamic paths.
 */
export function resolveNotificationActionLink(
  notification: Pick<StudentNotification, "notification_type" | "action_data">
): NotificationActionLink | null {
  const type = notification.notification_type
  const data = notification.action_data

  const examId =
    readUuidField(data, ["exam_id"]) ??
    (data?.resource_type === "academic_exam" || data?.resource_type === "exam"
      ? readUuidField(data, ["resource_id"])
      : null)
  const assignmentId =
    readUuidField(data, ["assignment_id"]) ??
    (data?.resource_type === "assignment" ||
    data?.resource_type === "academic_assignment"
      ? readUuidField(data, ["resource_id"])
      : null)
  const materialId =
    readUuidField(data, ["material_id"]) ??
    (data?.resource_type === "academic_material" ||
    data?.resource_type === "material"
      ? readUuidField(data, ["resource_id"])
      : null)
  const achievementId =
    readUuidField(data, ["achievement_id"]) ??
    (data?.resource_type === "achievement" ||
    data?.resource_type === "student_achievement"
      ? readUuidField(data, ["resource_id"])
      : null)
  const practiceTestId =
    readUuidField(data, ["practice_test_id", "exam_id"]) ??
    (data?.resource_type === "practice_test"
      ? readUuidField(data, ["resource_id"])
      : null)
  const courseId =
    readUuidField(data, ["course_id"]) ??
    (data?.resource_type === "course"
      ? readUuidField(data, ["resource_id"])
      : null)
  const batchId =
    readUuidField(data, ["batch_id"]) ??
    (data?.resource_type === "batch"
      ? readUuidField(data, ["resource_id"])
      : null)
  const agreementId =
    readUuidField(data, ["agreement_id", "fee_agreement_id"]) ??
    (data?.resource_type === "fee_agreement"
      ? readUuidField(data, ["resource_id"])
      : null)
  const receiptId =
    readUuidField(data, ["receipt_id"]) ??
    (data?.resource_type === "receipt"
      ? readUuidField(data, ["resource_id"])
      : null)
  const announcementId =
    readUuidField(data, ["announcement_id"]) ??
    (data?.resource_type === "announcement"
      ? readUuidField(data, ["resource_id"])
      : null)

  switch (type) {
    case "admission_confirmed":
      return courseId
        ? {
            label: "View course",
            href: `/learn/courses/${encodeURIComponent(courseId)}`,
          }
        : { label: "View course", href: "/learn" }
    case "batch_assignment_changed":
      return batchId
        ? {
            label: "View batch",
            href: `/learn/batches/${encodeURIComponent(batchId)}`,
          }
        : courseId
          ? {
              label: "View course",
              href: `/learn/courses/${encodeURIComponent(courseId)}`,
            }
          : { label: "View course", href: "/learn" }
    case "announcement_published":
      return announcementId
        ? {
            label: "Read announcement",
            href: `/announcements/${encodeURIComponent(announcementId)}`,
          }
        : { label: "View announcements", href: "/announcements" }
    case "ranking_published":
      return examId
        ? {
            label: "View ranking",
            href: `/progress/rankings/${encodeURIComponent(examId)}`,
            secondaryLabel: "View result",
            secondaryHref: `/exams/results/${encodeURIComponent(examId)}`,
          }
        : { label: "View rankings", href: "/progress/rankings" }
    case "reward_updated":
      return { label: "View rewards", href: "/progress/rewards" }
    case "student_achievement_verified":
      return achievementId
        ? {
            label: "View achievement",
            href: `/progress/achievements/${encodeURIComponent(achievementId)}`,
          }
        : { label: "View achievements", href: "/progress/rewards?tab=achievements" }
    case "results_published":
    case "results_corrected":
      return examId
        ? {
            label: "View result",
            href: `/exams/results/${encodeURIComponent(examId)}`,
          }
        : { label: "View results", href: "/exams/results" }
    case "practice_test_available":
      return practiceTestId
        ? {
            label: "Open practice test",
            href: `/exams/practice/${encodeURIComponent(practiceTestId)}`,
          }
        : { label: "Practice tests", href: "/exams/practice" }
    case "exam_scheduled":
    case "exam_approaching":
    case "online_exam_published":
    case "exam_schedule_changed":
    case "exam_cancelled":
      return examId
        ? {
            label: "View examination",
            href: `/exams/${encodeURIComponent(examId)}`,
          }
        : { label: "View examinations", href: "/exams" }
    case "assignment_published":
    case "assignment_deadline_changed":
    case "assignment_approaching":
    case "assignment_evaluated":
      return assignmentId
        ? {
            label:
              type === "assignment_evaluated"
                ? "View feedback"
                : "View assignment",
            href: `/learn/assignments/${encodeURIComponent(assignmentId)}`,
          }
        : { label: "View assignment", href: "/learn/assignments" }
    case "academic_material_published":
      return materialId
        ? {
            label: "Open material",
            href: `/learn/materials/${encodeURIComponent(materialId)}`,
          }
        : { label: "View materials", href: "/learn/materials" }
    case "absence_finalized":
    case "attendance_corrected":
      return { label: "View attendance", href: "/learn/attendance" }
    case "holiday_changed":
    case "lecture_cancelled":
    case "lecture_rescheduled":
      return { label: "View timetable", href: "/learn/schedule" }
    case "fee_agreement_available":
      return agreementId
        ? {
            label: "View fees",
            href: `/fees/agreements/${encodeURIComponent(agreementId)}`,
          }
        : { label: "View fees", href: "/fees" }
    case "installment_due_date_changed":
    case "installment_reminder_due":
      return agreementId
        ? {
            label: "View fees",
            href: `/fees/agreements/${encodeURIComponent(agreementId)}`,
          }
        : { label: "View fees", href: "/fees/installments" }
    case "payment_confirmed":
      return receiptId
        ? {
            label: "View receipt",
            href: `/fees/receipts/${encodeURIComponent(receiptId)}`,
          }
        : { label: "View payments", href: "/fees/payments" }
    case "receipt_available":
      return receiptId
        ? {
            label: "View receipt",
            href: `/fees/receipts/${encodeURIComponent(receiptId)}`,
          }
        : { label: "View receipts", href: "/fees/receipts" }
    case "fee_adjustment_applied":
    case "fee_refund_processed":
      return { label: "View adjustments", href: "/fees/adjustments" }
    default:
      return null
  }
}

function localDayKey(iso: string, timeZone: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: resolveSafeTimeZone(timeZone),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date)
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ""
  return `${get("year")}-${get("month")}-${get("day")}`
}

export function getAnnouncementLabel(priority: "normal" | "important"): string {
  return priority === "important" ? "Important announcement" : "Announcement"
}

export function formatAnnouncementDate(iso: string, timeZone: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: resolveSafeTimeZone(timeZone),
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date)
}

export function formatAttachmentSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return ""
  if (bytes < 1024) return `${bytes} B`
  const kb = bytes / 1024
  if (kb < 1024) return `${kb.toFixed(kb >= 100 ? 0 : 1)} KB`
  return `${(kb / 1024).toFixed(1)} MB`
}

export function mergeUniqueAnnouncements<T extends { id: string }>(
  existing: T[],
  incoming: T[]
): T[] {
  if (incoming.length === 0) return existing
  const seen = new Set(existing.map((item) => item.id))
  const merged = [...existing]
  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id)
      merged.push(item)
    }
  }
  return merged
}

export function mergeUniqueNotifications(
  existing: StudentNotification[],
  incoming: StudentNotification[]
): StudentNotification[] {
  if (incoming.length === 0) return existing
  const seen = new Set(existing.map((item) => item.id))
  const merged = [...existing]
  for (const item of incoming) {
    if (!seen.has(item.id)) {
      seen.add(item.id)
      merged.push(item)
    }
  }
  return merged
}

export function groupNotificationsByDate(
  items: StudentNotification[],
  timeZone: string
): NotificationDateGroup[] {
  const tz = resolveSafeTimeZone(timeZone)
  const now = new Date()
  const todayKey = localDayKey(now.toISOString(), tz)
  const yesterdayKey = localDayKey(
    new Date(now.getTime() - 86_400_000).toISOString(),
    tz
  )

  const today: StudentNotification[] = []
  const yesterday: StudentNotification[] = []
  const earlier: StudentNotification[] = []

  for (const item of items) {
    const key = localDayKey(item.created_at, tz)
    if (key === todayKey) today.push(item)
    else if (key === yesterdayKey) yesterday.push(item)
    else earlier.push(item)
  }

  const groups: NotificationDateGroup[] = []
  if (today.length) groups.push({ label: "Today", items: today })
  if (yesterday.length) groups.push({ label: "Yesterday", items: yesterday })
  if (earlier.length) groups.push({ label: "Earlier", items: earlier })
  return groups
}

export function formatNotificationRelativeTime(
  iso: string,
  timeZone: string,
  nowMs: number = Date.now()
): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  const tz = resolveSafeTimeZone(timeZone)
  const diffSec = Math.max(0, Math.floor((nowMs - date.getTime()) / 1000))
  const todayKey = localDayKey(new Date(nowMs).toISOString(), tz)
  const yesterdayKey = localDayKey(
    new Date(nowMs - 86_400_000).toISOString(),
    tz
  )
  const itemKey = localDayKey(iso, tz)

  if (itemKey === todayKey) {
    if (diffSec < 60) return "Just now"
    const mins = Math.floor(diffSec / 60)
    if (mins < 60) return `${mins} ${mins === 1 ? "minute" : "minutes"} ago`
    const hrs = Math.floor(mins / 60)
    return `${hrs} ${hrs === 1 ? "hour" : "hours"} ago`
  }

  if (itemKey === yesterdayKey) {
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: tz,
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    })
      .format(date)
      .replace(/\bam\b/i, "AM")
      .replace(/\bpm\b/i, "PM")
  }

  const days = Math.floor(diffSec / 86_400)
  if (days >= 2 && days <= 6) {
    return `${days} days ago`
  }

  return new Intl.DateTimeFormat("en-IN", {
    timeZone: tz,
    day: "numeric",
    month: "short",
  }).format(date)
}

export function formatNotificationShortTime(
  iso: string,
  timeZone: string
): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ""
  const tz = resolveSafeTimeZone(timeZone)
  const now = new Date()
  const todayKey = localDayKey(now.toISOString(), tz)
  const yesterdayKey = localDayKey(
    new Date(now.getTime() - 86_400_000).toISOString(),
    tz
  )
  const itemKey = localDayKey(iso, tz)
  const timeStr = new Intl.DateTimeFormat("en-IN", {
    timeZone: tz,
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .replace(/\bam\b/i, "AM")
    .replace(/\bpm\b/i, "PM")

  if (itemKey === todayKey) return timeStr
  if (itemKey === yesterdayKey) return `Yesterday, ${timeStr}`
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: tz,
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  })
    .format(date)
    .replace(/\bam\b/i, "AM")
    .replace(/\bpm\b/i, "PM")
}
