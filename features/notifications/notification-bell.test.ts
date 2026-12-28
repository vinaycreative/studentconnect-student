import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  BellIcon,
  BookOpenIcon,
  CalendarCheck2Icon,
  ClipboardCheckIcon,
  WalletIcon,
} from "lucide-react"

import {
  formatUnreadCountBadge,
  getNotificationBellAriaLabel,
  getNotificationVisualMeta,
  resolveNotificationActionLink,
} from "@/features/notifications/utils"

describe("formatUnreadCountBadge", () => {
  it("hides badge for zero, negative, null, undefined, or non-finite values", () => {
    assert.equal(formatUnreadCountBadge(0), null)
    assert.equal(formatUnreadCountBadge(-2), null)
    assert.equal(formatUnreadCountBadge(null), null)
    assert.equal(formatUnreadCountBadge(undefined), null)
    assert.equal(formatUnreadCountBadge(Number.NaN), null)
  })

  it("renders exact counts from 1 to 99", () => {
    assert.equal(formatUnreadCountBadge(1), "1")
    assert.equal(formatUnreadCountBadge(9), "9")
    assert.equal(formatUnreadCountBadge(10), "10")
    assert.equal(formatUnreadCountBadge(99), "99")
  })

  it("renders 99+ when count exceeds 99", () => {
    assert.equal(formatUnreadCountBadge(100), "99+")
    assert.equal(formatUnreadCountBadge(250), "99+")
  })
})

describe("getNotificationBellAriaLabel", () => {
  it("describes loading and error states without claiming zero unread", () => {
    assert.equal(
      getNotificationBellAriaLabel(0, { isLoading: true }),
      "Notifications (loading unread count)"
    )
    assert.equal(
      getNotificationBellAriaLabel(0, { isError: true }),
      "Notifications (unread count unavailable)"
    )
  })

  it("includes exact or overflow unread count when available", () => {
    assert.equal(getNotificationBellAriaLabel(0), "Notifications")
    assert.equal(
      getNotificationBellAriaLabel(5),
      "Notifications (5 unread)"
    )
    assert.equal(
      getNotificationBellAriaLabel(120),
      "Notifications (99+ unread)"
    )
  })
})

describe("getNotificationVisualMeta", () => {
  it("maps newly documented COM-SP-01 student event types to appropriate icons", () => {
    assert.equal(getNotificationVisualMeta("admission_confirmed").icon, BookOpenIcon)
    assert.equal(getNotificationVisualMeta("absence_finalized").icon, CalendarCheck2Icon)
    assert.equal(getNotificationVisualMeta("installment_reminder_due").icon, WalletIcon)
    assert.equal(getNotificationVisualMeta("results_corrected").icon, ClipboardCheckIcon)
    assert.equal(getNotificationVisualMeta("announcement_published").icon, BellIcon)
  })

  it("falls back to generic BellIcon for unknown or unsupported categories", () => {
    const unknown = getNotificationVisualMeta("some_future_event_type")
    assert.equal(unknown.icon, BellIcon)
    assert.equal(unknown.label, "Some Future Event Type")
  })
})

describe("resolveNotificationActionLink", () => {
  it("never returns arbitrary external URLs from payload action_data", () => {
    const result = resolveNotificationActionLink({
      notification_type: "announcement_published",
      action_data: {
        url: "https://evil.example.com/phishing",
        href: "javascript:alert(1)",
      },
    })
    assert.deepEqual(result, {
      label: "View announcements",
      href: "/announcements",
    })
  })
})
