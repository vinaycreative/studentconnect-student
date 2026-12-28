import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  formatAnnouncementDate,
  formatAttachmentSize,
  getAnnouncementLabel,
  mergeUniqueAnnouncements,
  resolveNotificationActionLink,
} from "@/features/notifications/utils"

const ANNOUNCEMENT_ID = "9701edca-485d-4f90-8f80-d4a068273002"

describe("announcement helpers", () => {
  it("returns safe priority-based announcement labels without fabricating audience scope", () => {
    assert.equal(getAnnouncementLabel("normal"), "Announcement")
    assert.equal(getAnnouncementLabel("important"), "Important announcement")
  })

  it("formats publication dates concisely in the institute timezone", () => {
    assert.equal(
      formatAnnouncementDate("2026-12-28T10:00:00.000Z", "Asia/Kolkata"),
      "28 Dec 2026"
    )
    assert.equal(formatAnnouncementDate("invalid", "Asia/Kolkata"), "")
  })

  it("formats attachment byte sizes accurately", () => {
    assert.equal(formatAttachmentSize(512), "512 B")
    assert.equal(formatAttachmentSize(2048), "2.0 KB")
    assert.equal(formatAttachmentSize(48210), "47.1 KB")
    assert.equal(formatAttachmentSize(2 * 1024 * 1024), "2.0 MB")
  })

  it("deduplicates merged announcement pages while preserving order", () => {
    const existing = [{ id: "a" }, { id: "b" }]
    const incoming = [{ id: "b" }, { id: "c" }]
    assert.deepEqual(
      mergeUniqueAnnouncements(existing, incoming).map((x) => x.id),
      ["a", "b", "c"]
    )
    assert.equal(mergeUniqueAnnouncements(existing, []), existing)
  })
})

describe("announcement notification navigation", () => {
  it("resolves announcement_published to the detail route using validated resource_id", () => {
    const link = resolveNotificationActionLink({
      notification_type: "announcement_published",
      action_data: {
        resource_type: "announcement",
        resource_id: ANNOUNCEMENT_ID,
        action: "view",
      },
    })
    assert.deepEqual(link, {
      label: "Read announcement",
      href: `/announcements/${ANNOUNCEMENT_ID}`,
    })
  })

  it("resolves announcement_published using announcement_id field", () => {
    const link = resolveNotificationActionLink({
      notification_type: "announcement_published",
      action_data: { announcement_id: ANNOUNCEMENT_ID },
    })
    assert.deepEqual(link, {
      label: "Read announcement",
      href: `/announcements/${ANNOUNCEMENT_ID}`,
    })
  })

  it("falls back safely to /announcements when identifier is missing or invalid", () => {
    const link = resolveNotificationActionLink({
      notification_type: "announcement_published",
      action_data: {
        url: "https://evil.example.com/phishing",
        resource_type: "announcement",
        resource_id: "not-a-uuid",
      },
    })
    assert.deepEqual(link, {
      label: "View announcements",
      href: "/announcements",
    })
  })
})
