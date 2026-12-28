import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  SUPPORTED_NOTIFICATION_TYPES,
  resolveNotificationActionLink,
} from "@/features/notifications/utils"

const SAMPLE_ID = "8b05f173-9738-4dc7-bd91-6ed5bb3f010a"

describe("COM-SP-09 unified contextual navigation matrix", () => {
  it("resolves every supported notification type to a safe internal route", () => {
    for (const option of SUPPORTED_NOTIFICATION_TYPES) {
      const link = resolveNotificationActionLink({
        notification_type: option.value,
        action_data: {
          resource_id: SAMPLE_ID,
          exam_id: SAMPLE_ID,
          assignment_id: SAMPLE_ID,
          material_id: SAMPLE_ID,
          achievement_id: SAMPLE_ID,
          course_id: SAMPLE_ID,
          batch_id: SAMPLE_ID,
          agreement_id: SAMPLE_ID,
          receipt_id: SAMPLE_ID,
          announcement_id: SAMPLE_ID,
          practice_test_id: SAMPLE_ID,
        },
      })
      assert.ok(link, `Expected route for ${option.value}`)
      assert.equal(link.href.startsWith("/"), true, `Route must be internal for ${option.value}`)
      assert.equal(link.href.includes("://"), false, `Route must not be external for ${option.value}`)
      assert.equal(/javascript:/i.test(link.href), false)
    }
  })

  it("returns null for unknown event types instead of redirecting to dashboard", () => {
    assert.equal(
      resolveNotificationActionLink({
        notification_type: "unknown_future_event",
        action_data: { url: "https://evil.example.com" },
      }),
      null
    )
  })

  it("resolves ranking, reward, achievement, and practice test events accurately", () => {
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "ranking_published",
        action_data: { exam_id: SAMPLE_ID },
      }),
      {
        label: "View ranking",
        href: `/progress/rankings/${SAMPLE_ID}`,
        secondaryLabel: "View result",
        secondaryHref: `/exams/results/${SAMPLE_ID}`,
      }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "reward_updated",
        action_data: null,
      }),
      { label: "View rewards", href: "/progress/rewards" }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "student_achievement_verified",
        action_data: { resource_type: "achievement", resource_id: SAMPLE_ID },
      }),
      {
        label: "View achievement",
        href: `/progress/achievements/${SAMPLE_ID}`,
      }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "practice_test_available",
        action_data: { resource_type: "practice_test", resource_id: SAMPLE_ID },
      }),
      {
        label: "Open practice test",
        href: `/exams/practice/${SAMPLE_ID}`,
      }
    )
  })
})
