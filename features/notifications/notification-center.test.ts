import assert from "node:assert/strict"
import { describe, it } from "node:test"

import type { StudentNotification } from "@/features/notifications/types"
import {
  formatNotificationRelativeTime,
  groupNotificationsByDate,
  mergeUniqueNotifications,
} from "@/features/notifications/utils"

function makeNotification(
  id: string,
  createdAt: string
): StudentNotification {
  return {
    id,
    institute_id: "8b05f173-9738-4dc7-bd91-6ed5bb3f010a",
    notification_type: "payment_confirmed",
    category: "payment_confirmed",
    title: `Title ${id}`,
    message: `Message ${id}`,
    action_data: null,
    read_at: null,
    created_at: createdAt,
    expires_at: null,
  }
}

describe("mergeUniqueNotifications", () => {
  it("appends incoming items while preserving order and preventing duplicates", () => {
    const a = makeNotification("11111111-1111-4111-8111-111111111111", "2026-12-28T10:00:00.000Z")
    const b = makeNotification("22222222-2222-4222-8222-222222222222", "2026-12-28T09:00:00.000Z")
    const c = makeNotification("33333333-3333-4333-8333-333333333333", "2026-12-27T09:00:00.000Z")

    const merged = mergeUniqueNotifications([a, b], [b, c])
    assert.deepEqual(
      merged.map((item) => item.id),
      [a.id, b.id, c.id]
    )
  })

  it("returns the same array reference when incoming page is empty", () => {
    const existing = [
      makeNotification("11111111-1111-4111-8111-111111111111", "2026-12-28T10:00:00.000Z"),
    ]
    assert.equal(mergeUniqueNotifications(existing, []), existing)
  })
})

describe("groupNotificationsByDate", () => {
  it("groups notifications into Today, Yesterday, and Earlier without dropping items", () => {
    const now = new Date()
    const yesterday = new Date(now.getTime() - 86_400_000)
    const earlier = new Date(now.getTime() - 5 * 86_400_000)

    const items = [
      makeNotification("11111111-1111-4111-8111-111111111111", now.toISOString()),
      makeNotification("22222222-2222-4222-8222-222222222222", yesterday.toISOString()),
      makeNotification("33333333-3333-4333-8333-333333333333", earlier.toISOString()),
    ]

    const groups = groupNotificationsByDate(items, "Asia/Kolkata")
    assert.deepEqual(
      groups.map((g) => g.label),
      ["Today", "Yesterday", "Earlier"]
    )
    assert.equal(
      groups.reduce((sum, g) => sum + g.items.length, 0),
      items.length
    )
  })
})

describe("formatNotificationRelativeTime", () => {
  it("formats Today as relative minutes/hours and Earlier as days ago", () => {
    const nowMs = new Date("2026-12-28T12:00:00.000Z").getTime()
    assert.equal(
      formatNotificationRelativeTime(
        new Date(nowMs - 10 * 60_000).toISOString(),
        "Asia/Kolkata",
        nowMs
      ),
      "10 minutes ago"
    )
    assert.equal(
      formatNotificationRelativeTime(
        new Date(nowMs - 60 * 60_000).toISOString(),
        "Asia/Kolkata",
        nowMs
      ),
      "1 hour ago"
    )
    assert.equal(
      formatNotificationRelativeTime(
        new Date(nowMs - 2 * 86_400_000).toISOString(),
        "Asia/Kolkata",
        nowMs
      ),
      "2 days ago"
    )
  })
})
