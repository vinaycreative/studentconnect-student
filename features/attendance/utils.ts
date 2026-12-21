import { normalizeHttpError } from "@/lib/http"
import {
  formatDateRange,
  formatInstituteDate,
  formatInstituteDateTime,
  formatInstituteTime,
  formatLectureTimeRange,
  formatPercentage,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import {
  getHolidaysForDate,
  getInstituteTodayIsoDate,
  getUniqueCourseOptions,
  isValidIsoDate,
} from "@/features/learn/utils"
import type { AttendanceRecord, AttendanceStatus } from "@/features/attendance/types"

export {
  formatDateRange,
  formatInstituteDate,
  formatInstituteDateTime,
  formatInstituteTime,
  formatLectureTimeRange,
  formatPercentage,
  getHolidaysForDate,
  getInstituteTodayIsoDate,
  getUniqueCourseOptions,
  isValidIsoDate,
  resolveSafeTimeZone,
}

const ISO_MONTH_PATTERN = /^(\d{4})-(\d{2})$/
const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

export const CALENDAR_WEEKDAYS = [
  "Mon",
  "Tue",
  "Wed",
  "Thu",
  "Fri",
  "Sat",
  "Sun",
] as const

export function formatAttendanceStatus(status: AttendanceStatus): {
  label: string
  shortLabel: string
  badgeVariant: "success" | "warning" | "error" | "info"
  dotClass: string
  cellClass: string
} {
  switch (status) {
    case "present":
      return {
        label: "Present",
        shortLabel: "P",
        badgeVariant: "success",
        dotClass: "bg-success",
        cellClass:
          "border-success/25 bg-success-soft/60 text-success-soft-foreground",
      }
    case "late":
      return {
        label: "Late",
        shortLabel: "L",
        badgeVariant: "warning",
        dotClass: "bg-warning",
        cellClass:
          "border-warning/30 bg-warning-soft/70 text-warning-soft-foreground",
      }
    case "absent":
      return {
        label: "Absent",
        shortLabel: "A",
        badgeVariant: "error",
        dotClass: "bg-error",
        cellClass: "border-error/25 bg-error-soft/60 text-error-soft-foreground",
      }
    case "excused":
      return {
        label: "Excused",
        shortLabel: "E",
        badgeVariant: "info",
        dotClass: "bg-info",
        cellClass: "border-info/25 bg-info-soft/60 text-info-soft-foreground",
      }
  }
}

export function isValidYearMonth(value: string | null | undefined): boolean {
  if (!value) {
    return false
  }
  const match = ISO_MONTH_PATTERN.exec(value)
  if (!match) {
    return false
  }
  const month = Number(match[2])
  return month >= 1 && month <= 12
}

export function getYearMonthFromIsoDate(isoDate: string): string {
  const match = ISO_DATE_PATTERN.exec(isoDate)
  if (match) {
    return `${match[1]}-${match[2]}`
  }
  return isoDate.slice(0, 7)
}

export function shiftYearMonth(yearMonth: string, deltaMonths: number): string {
  const match = ISO_MONTH_PATTERN.exec(yearMonth)
  if (!match) {
    return yearMonth
  }
  const year = Number(match[1])
  const monthIndex = Number(match[2]) - 1
  const date = new Date(Date.UTC(year, monthIndex + deltaMonths, 1))
  const nextYear = date.getUTCFullYear()
  const nextMonth = String(date.getUTCMonth() + 1).padStart(2, "0")
  return `${nextYear}-${nextMonth}`
}

export function getMonthDateRange(yearMonth: string): {
  from_date: string
  to_date: string
  daysInMonth: number
  year: number
  monthIndex: number
} {
  const match = ISO_MONTH_PATTERN.exec(yearMonth)
  const year = match ? Number(match[1]) : 1970
  const monthIndex = match ? Number(match[2]) - 1 : 0
  const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate()
  const monthStr = String(monthIndex + 1).padStart(2, "0")

  return {
    from_date: `${year}-${monthStr}-01`,
    to_date: `${year}-${monthStr}-${String(lastDay).padStart(2, "0")}`,
    daysInMonth: lastDay,
    year,
    monthIndex,
  }
}

export function formatMonthLabel(yearMonth: string): string {
  const match = ISO_MONTH_PATTERN.exec(yearMonth)
  if (!match) {
    return yearMonth
  }
  const utcDate = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1))
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    month: "long",
    year: "numeric",
  }).format(utcDate)
}

export type CalendarDayCell = {
  isoDate: string
  dayNumber: number
  inCurrentMonth: boolean
}

/**
 * Builds a Monday-first calendar grid containing all days of `yearMonth`
 * plus leading/trailing blank cells to fill complete 7-column weeks.
 */
export function buildMonthCalendarGrid(yearMonth: string): Array<CalendarDayCell | null> {
  const { year, monthIndex, daysInMonth } = getMonthDateRange(yearMonth)
  const firstDayUtc = new Date(Date.UTC(year, monthIndex, 1)).getUTCDay()
  // Convert Sun=0..Sat=6 -> Mon=0..Sun=6
  const leadingEmpty = firstDayUtc === 0 ? 6 : firstDayUtc - 1

  const cells: Array<CalendarDayCell | null> = []
  for (let i = 0; i < leadingEmpty; i += 1) {
    cells.push(null)
  }

  const monthStr = String(monthIndex + 1).padStart(2, "0")
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dayStr = String(day).padStart(2, "0")
    cells.push({
      isoDate: `${year}-${monthStr}-${dayStr}`,
      dayNumber: day,
      inCurrentMonth: true,
    })
  }

  while (cells.length % 7 !== 0) {
    cells.push(null)
  }

  return cells
}

export function groupRecordsByDate(
  records: AttendanceRecord[]
): Map<string, AttendanceRecord[]> {
  const map = new Map<string, AttendanceRecord[]>()
  for (const record of records) {
    const existing = map.get(record.attendance_date)
    if (existing) {
      existing.push(record)
    } else {
      map.set(record.attendance_date, [record])
    }
  }
  return map
}

export function formatVisitStatus(status: string): string {
  switch (status.toLowerCase()) {
    case "checked_in":
      return "Checked in"
    case "checked_out":
      return "Checked out"
    case "active":
      return "Active"
    case "completed":
      return "Completed"
    default:
      return status.replace(/_/g, " ")
  }
}

export function mapAttendanceError(error: unknown): {
  title: string
  message: string
  retryable: boolean
  forbidden?: boolean
} {
  const normalized = normalizeHttpError(error)

  if (normalized.status === 403) {
    return {
      title: "Attendance access unavailable",
      message:
        "You do not currently have access to attendance records for the selected institute.",
      retryable: false,
      forbidden: true,
    }
  }

  if (normalized.status === 400 && normalized.code === "VALIDATION_ERROR") {
    return {
      title: "Invalid filter range",
      message:
        "Please make sure the start date is on or before the end date and try again.",
      retryable: false,
    }
  }

  switch (normalized.code) {
    case "STUDENT_ATTENDANCE_LOOKUP_FAILED":
      return {
        title: "Could not load attendance",
        message:
          "Your attendance records are temporarily unavailable. Please try again.",
        retryable: true,
      }
    case "RATE_LIMIT_EXCEEDED":
      return {
        title: "Too many requests",
        message: "Please wait a moment before refreshing attendance.",
        retryable: true,
      }
    default:
      if (normalized.status === 404) {
        return {
          title: "Attendance unavailable",
          message:
            "Attendance records could not be found for the selected institute.",
          retryable: false,
        }
      }
      return {
        title: "Unable to load attendance",
        message:
          "Something went wrong while fetching your attendance data. Please try again.",
        retryable: true,
      }
  }
}
