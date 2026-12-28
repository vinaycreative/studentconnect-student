import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  CalendarClockIcon,
  CalendarX2Icon,
  ClockIcon,
  FileTextIcon,
  GraduationCapIcon,
} from "lucide-react"

import {
  SUPPORTED_NOTIFICATION_TYPES,
  getNotificationVisualMeta,
  resolveNotificationActionLink,
} from "@/features/notifications/utils"

const EXAM_A = "11111111-1111-4111-8111-111111111111"
const EXAM_B = "22222222-2222-4222-8222-222222222222"

describe("examination & result notification metadata", () => {
  it("includes exam_approaching and results_corrected in filter categories", () => {
    const values = new Set(SUPPORTED_NOTIFICATION_TYPES.map((item) => item.value))
    assert.equal(values.has("exam_scheduled"), true)
    assert.equal(values.has("exam_approaching"), true)
    assert.equal(values.has("exam_schedule_changed"), true)
    assert.equal(values.has("exam_cancelled"), true)
    assert.equal(values.has("results_published"), true)
    assert.equal(values.has("results_corrected"), true)
  })

  it("maps examination and result icons matching the reference", () => {
    assert.equal(getNotificationVisualMeta("exam_scheduled").icon, FileTextIcon)
    assert.equal(getNotificationVisualMeta("exam_approaching").icon, ClockIcon)
    assert.equal(getNotificationVisualMeta("exam_schedule_changed").icon, CalendarClockIcon)
    assert.equal(getNotificationVisualMeta("exam_cancelled").icon, CalendarX2Icon)
    assert.equal(getNotificationVisualMeta("results_published").icon, GraduationCapIcon)
    assert.equal(getNotificationVisualMeta("results_corrected").icon, GraduationCapIcon)
  })
})

describe("examination & result contextual navigation", () => {
  it("resolves academic_exam resource_id and exam_id to exact detail routes", () => {
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "exam_approaching",
        action_data: { resource_type: "academic_exam", resource_id: EXAM_A, action: "view" },
      }),
      { label: "View examination", href: `/exams/${EXAM_A}` }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "exam_schedule_changed",
        action_data: { resource_type: "academic_exam", resource_id: EXAM_B },
      }),
      { label: "View examination", href: `/exams/${EXAM_B}` }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "results_published",
        action_data: { resource_type: "academic_exam", resource_id: EXAM_A },
      }),
      { label: "View result", href: `/exams/results/${EXAM_A}` }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "results_corrected",
        action_data: { exam_id: EXAM_B },
      }),
      { label: "View result", href: `/exams/results/${EXAM_B}` }
    )
  })

  it("falls back safely to module list routes when identifiers are absent or malformed", () => {
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "exam_scheduled",
        action_data: null,
      }),
      { label: "View examinations", href: "/exams" }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "exam_cancelled",
        action_data: { resource_type: "academic_exam", resource_id: "invalid" },
      }),
      { label: "View examinations", href: "/exams" }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "results_corrected",
        action_data: { resource_type: "academic_exam", resource_id: "invalid" },
      }),
      { label: "View results", href: "/exams/results" }
    )
  })
})
