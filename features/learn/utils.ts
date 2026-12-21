import { normalizeHttpError } from "@/lib/http"
import {
  formatDateRange,
  formatInstituteDate,
  formatInstituteTime,
  formatLectureStatus,
  formatLectureTimeRange,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import type {
  FacultyAssignment,
  HolidayItem,
  LectureItem,
  StudentEnrollment,
} from "@/features/learn/types"

export {
  formatDateRange,
  formatInstituteDate,
  formatInstituteTime,
  formatLectureStatus,
  formatLectureTimeRange,
  resolveSafeTimeZone,
}

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const CLOCK_TIME_PATTERN = /^(\d{1,2}):(\d{2})(?::(\d{2}))?/

export const DAY_OF_WEEK_LABELS: Record<number, string> = {
  0: "Sunday",
  1: "Monday",
  2: "Tuesday",
  3: "Wednesday",
  4: "Thursday",
  5: "Friday",
  6: "Saturday",
}

export const DAY_OF_WEEK_SHORT_LABELS: Record<number, string> = {
  0: "Sun",
  1: "Mon",
  2: "Tue",
  3: "Wed",
  4: "Thu",
  5: "Fri",
  6: "Sat",
}

/** Display order Monday -> Sunday for weekly timetable grouping. */
export const WEEKDAY_DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const

export function formatDayOfWeek(dayOfWeek: number): string {
  return DAY_OF_WEEK_LABELS[dayOfWeek] ?? `Day ${dayOfWeek}`
}

export function formatDayOfWeekShort(dayOfWeek: number): string {
  return DAY_OF_WEEK_SHORT_LABELS[dayOfWeek] ?? `D${dayOfWeek}`
}

/**
 * Returns the institute-local current date as `YYYY-MM-DD`.
 */
export function getInstituteTodayIsoDate(
  timeZone: string,
  now: Date = new Date()
): string {
  const safeTz = resolveSafeTimeZone(timeZone)
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now)
  const year = parts.find((part) => part.type === "year")?.value ?? "1970"
  const month = parts.find((part) => part.type === "month")?.value ?? "01"
  const day = parts.find((part) => part.type === "day")?.value ?? "01"
  return `${year}-${month}-${day}`
}

/**
 * Extracts the institute-local `YYYY-MM-DD` date from a full ISO timestamp.
 */
export function getInstituteIsoDateFromTimestamp(
  isoTimestamp: string,
  timeZone: string
): string | null {
  const dateOnlyMatch = ISO_DATE_PATTERN.exec(isoTimestamp)
  if (dateOnlyMatch) {
    return isoTimestamp
  }
  const timestamp = Date.parse(isoTimestamp)
  if (Number.isNaN(timestamp)) {
    return null
  }
  return getInstituteTodayIsoDate(timeZone, new Date(timestamp))
}

export function isValidIsoDate(value: string | null | undefined): boolean {
  if (!value) {
    return false
  }
  const match = ISO_DATE_PATTERN.exec(value)
  if (!match) {
    return false
  }
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function addIsoDays(isoDate: string, days: number): string {
  const match = ISO_DATE_PATTERN.exec(isoDate)
  if (!match) {
    return isoDate
  }
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  )
  date.setUTCDate(date.getUTCDate() + days)
  return formatUtcDateToIso(date)
}

function formatUtcDateToIso(date: Date): string {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, "0")
  const day = String(date.getUTCDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

/**
 * Returns the Monday–Sunday week range containing `anchorIsoDate`.
 */
export function getIsoWeekRange(anchorIsoDate: string): {
  from_date: string
  to_date: string
  days: string[]
} {
  const match = ISO_DATE_PATTERN.exec(anchorIsoDate)
  const date = match
    ? new Date(
        Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
      )
    : new Date()
  const utcDay = date.getUTCDay() // 0 Sun .. 6 Sat
  const offsetToMonday = utcDay === 0 ? -6 : 1 - utcDay
  const monday = new Date(date.getTime())
  monday.setUTCDate(monday.getUTCDate() + offsetToMonday)

  const days: string[] = []
  for (let i = 0; i < 7; i += 1) {
    const current = new Date(monday.getTime())
    current.setUTCDate(monday.getUTCDate() + i)
    days.push(formatUtcDateToIso(current))
  }

  return {
    from_date: days[0]!,
    to_date: days[6]!,
    days,
  }
}

export function getDayOfWeekFromIsoDate(isoDate: string): number | null {
  const match = ISO_DATE_PATTERN.exec(isoDate)
  if (!match) {
    return null
  }
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  )
  return date.getUTCDay()
}

/**
 * Formats a time-only string (`HH:mm` or `HH:mm:ss`) into 12-hour readable time
 * without applying any local browser timezone offset.
 */
export function formatClockTime(timeValue: string | null | undefined): string {
  if (!timeValue) {
    return "TBD"
  }
  const match = CLOCK_TIME_PATTERN.exec(timeValue.trim())
  if (!match) {
    return timeValue
  }
  const hours = Number(match[1])
  const minutes = match[2]
  if (!Number.isFinite(hours) || hours < 0 || hours > 23) {
    return timeValue
  }
  const period = hours >= 12 ? "PM" : "AM"
  const displayHour = hours % 12 === 0 ? 12 : hours % 12
  return `${displayHour}:${minutes} ${period}`
}

export function formatClockTimeRange(
  startTime: string | null | undefined,
  endTime: string | null | undefined
): string {
  if (!startTime && !endTime) {
    return "Time TBD"
  }
  if (startTime && endTime) {
    return `${formatClockTime(startTime)} – ${formatClockTime(endTime)}`
  }
  return formatClockTime(startTime ?? endTime)
}

export function formatCourseDuration(
  value: number | null | undefined,
  unit: string | null | undefined
): string | null {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return null
  }
  const normalizedUnit = (unit ?? "").trim().toLowerCase()
  if (!normalizedUnit) {
    return `${value}`
  }
  const singular = normalizedUnit.endsWith("s")
    ? normalizedUnit.slice(0, -1)
    : normalizedUnit
  const label = value === 1 ? singular : `${singular}s`
  return `${value} ${label}`
}

export function formatEnrollmentStatus(status: string): {
  label: string
  variant: "success" | "warning" | "info" | "error" | "secondary"
} {
  switch (status.toLowerCase()) {
    case "active":
      return { label: "Active", variant: "success" }
    case "on_hold":
      return { label: "On hold", variant: "warning" }
    case "completed":
    case "graduated":
      return { label: status.replace(/_/g, " "), variant: "info" }
    case "dropped":
    case "withdrawn":
    case "cancelled":
    case "terminated":
      return { label: status.replace(/_/g, " "), variant: "error" }
    default:
      return { label: status.replace(/_/g, " "), variant: "secondary" }
  }
}

export function formatRecordStatus(status: string | null | undefined): {
  label: string
  variant: "success" | "warning" | "info" | "error" | "secondary"
} {
  const value = (status ?? "").toLowerCase()
  switch (value) {
    case "active":
    case "published":
    case "ongoing":
      return { label: value.replace(/_/g, " "), variant: "success" }
    case "inactive":
    case "archived":
    case "paused":
    case "on_hold":
      return { label: value.replace(/_/g, " "), variant: "warning" }
    case "completed":
    case "ended":
      return { label: value.replace(/_/g, " "), variant: "info" }
    case "cancelled":
      return { label: "Cancelled", variant: "error" }
    default:
      return {
        label: value ? value.replace(/_/g, " ") : "Unknown",
        variant: "secondary",
      }
  }
}

export type BatchAssignmentPhase = "current" | "upcoming" | "historical"

export function getBatchAssignmentPhase(
  startDate: string,
  endDate: string | null | undefined,
  todayIso: string
): BatchAssignmentPhase {
  if (startDate > todayIso) {
    return "upcoming"
  }
  if (endDate && endDate < todayIso) {
    return "historical"
  }
  return "current"
}

export function formatBatchAssignmentPhase(phase: BatchAssignmentPhase): {
  label: string
  variant: "success" | "info" | "secondary"
} {
  switch (phase) {
    case "current":
      return { label: "Current", variant: "success" }
    case "upcoming":
      return { label: "Upcoming", variant: "info" }
    case "historical":
      return { label: "Historical", variant: "secondary" }
  }
}

export function isDateInHoliday(isoDate: string, holiday: HolidayItem): boolean {
  return isoDate >= holiday.start_date && isoDate <= holiday.end_date
}

export function getHolidaysForDate(
  isoDate: string,
  holidays: HolidayItem[]
): HolidayItem[] {
  return holidays.filter((holiday) => isDateInHoliday(isoDate, holiday))
}

export function groupLecturesByDate(
  lectures: LectureItem[],
  timeZone: string
): Array<{ date: string; lectures: LectureItem[] }> {
  const buckets = new Map<string, LectureItem[]>()
  for (const lecture of lectures) {
    const dateKey =
      getInstituteIsoDateFromTimestamp(lecture.starts_at, timeZone) ??
      lecture.starts_at.slice(0, 10)
    const list = buckets.get(dateKey)
    if (list) {
      list.push(lecture)
    } else {
      buckets.set(dateKey, [lecture])
    }
  }

  return [...buckets.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, items]) => ({
      date,
      lectures: [...items].sort(
        (a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at)
      ),
    }))
}

export function getUniqueCourseOptions(
  enrollments: StudentEnrollment[]
): Array<{ id: string; code: string; name: string }> {
  const map = new Map<string, { id: string; code: string; name: string }>()
  for (const enrollment of enrollments) {
    if (enrollment.course) {
      map.set(enrollment.course.id, {
        id: enrollment.course.id,
        code: enrollment.course.code,
        name: enrollment.course.name,
      })
    }
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export function getUniqueFaculty(
  facultyList: FacultyAssignment[]
): FacultyAssignment[] {
  const seen = new Map<string, FacultyAssignment>()
  for (const item of facultyList) {
    const key = `${item.id}:${item.subject_id ?? "general"}`
    if (!seen.has(key)) {
      seen.set(key, item)
    }
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name))
}

export function mapLearnError(error: unknown): {
  title: string
  message: string
  retryable: boolean
  notFound?: boolean
  forbidden?: boolean
} {
  const normalized = normalizeHttpError(error)

  if (normalized.status === 404) {
    return {
      title: "Not found",
      message:
        normalized.message ||
        "This course or batch is not available under your current institute profile.",
      retryable: false,
      notFound: true,
    }
  }

  if (normalized.status === 403) {
    return {
      title: "Academic access unavailable",
      message:
        "You do not currently have access to this academic information for the selected institute.",
      retryable: false,
      forbidden: true,
    }
  }

  if (normalized.status === 400 && normalized.code === "VALIDATION_ERROR") {
    return {
      title: "Invalid filter range",
      message:
        "Please check that the start date is on or before the end date and try again.",
      retryable: false,
    }
  }

  switch (normalized.code) {
    case "RATE_LIMIT_EXCEEDED":
      return {
        title: "Too many requests",
        message: "Please wait a moment before refreshing.",
        retryable: true,
      }
    default:
      return {
        title: "Unable to load academic data",
        message:
          "Something went wrong while fetching this information. Please try again.",
        retryable: true,
      }
  }
}
