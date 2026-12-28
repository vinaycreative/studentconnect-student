import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  BookOpenIcon,
  CalendarCheck2Icon,
  CalendarClockIcon,
  CalendarX2Icon,
  ClockIcon,
  FileTextIcon,
} from "lucide-react"

import {
  SUPPORTED_NOTIFICATION_TYPES,
  getNotificationVisualMeta,
  resolveNotificationActionLink,
} from "@/features/notifications/utils"

const ASSIGNMENT_A = "11111111-1111-4111-8111-111111111111"
const MATERIAL_A = "22222222-2222-4222-8222-222222222222"

describe("academic & assignment notification metadata", () => {
  it("includes attendance, holiday, and assignment reminder in filter categories", () => {
    const values = new Set(SUPPORTED_NOTIFICATION_TYPES.map((item) => item.value))
    assert.equal(values.has("absence_finalized"), true)
    assert.equal(values.has("attendance_corrected"), true)
    assert.equal(values.has("holiday_changed"), true)
    assert.equal(values.has("assignment_approaching"), true)
    assert.equal(values.has("lecture_rescheduled"), true)
    assert.equal(values.has("lecture_cancelled"), true)
  })

  it("maps academic & assignment icons matching the reference", () => {
    assert.equal(getNotificationVisualMeta("assignment_published").icon, FileTextIcon)
    assert.equal(getNotificationVisualMeta("assignment_approaching").icon, ClockIcon)
    assert.equal(getNotificationVisualMeta("lecture_rescheduled").icon, CalendarClockIcon)
    assert.equal(getNotificationVisualMeta("lecture_cancelled").icon, CalendarX2Icon)
    assert.equal(getNotificationVisualMeta("attendance_corrected").icon, CalendarCheck2Icon)
    assert.equal(getNotificationVisualMeta("academic_material_published").icon, BookOpenIcon)
  })
})

describe("academic & assignment contextual navigation", () => {
  it("resolves assignment events using assignment_id or resource_id with safe fallbacks", () => {
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "assignment_published",
        action_data: { assignment_id: ASSIGNMENT_A },
      }),
      { label: "View assignment", href: `/learn/assignments/${ASSIGNMENT_A}` }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "assignment_approaching",
        action_data: { resource_type: "assignment", resource_id: ASSIGNMENT_A },
      }),
      { label: "View assignment", href: `/learn/assignments/${ASSIGNMENT_A}` }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "assignment_evaluated",
        action_data: { assignment_id: ASSIGNMENT_A },
      }),
      { label: "View feedback", href: `/learn/assignments/${ASSIGNMENT_A}` }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "assignment_deadline_changed",
        action_data: { assignment_id: "invalid" },
      }),
      { label: "View assignment", href: "/learn/assignments" }
    )
  })

  it("resolves timetable, holiday, attendance, and material events safely", () => {
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "lecture_rescheduled",
        action_data: { resource_type: "academic_lecture", resource_id: MATERIAL_A },
      }),
      { label: "View timetable", href: "/learn/schedule" }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "lecture_cancelled",
        action_data: null,
      }),
      { label: "View timetable", href: "/learn/schedule" }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "holiday_changed",
        action_data: null,
      }),
      { label: "View timetable", href: "/learn/schedule" }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "absence_finalized",
        action_data: null,
      }),
      { label: "View attendance", href: "/learn/attendance" }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "attendance_corrected",
        action_data: null,
      }),
      { label: "View attendance", href: "/learn/attendance" }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "academic_material_published",
        action_data: { resource_type: "academic_material", resource_id: MATERIAL_A },
      }),
      { label: "Open material", href: `/learn/materials/${MATERIAL_A}` }
    )
  })
})
