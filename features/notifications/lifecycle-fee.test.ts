import assert from "node:assert/strict"
import { describe, it } from "node:test"
import {
  BookOpenIcon,
  CheckCircle2Icon,
  ReceiptIcon,
  UsersIcon,
  WalletIcon,
} from "lucide-react"

import {
  SUPPORTED_NOTIFICATION_TYPES,
  getNotificationVisualMeta,
  resolveNotificationActionLink,
} from "@/features/notifications/utils"

const COURSE_A = "11111111-1111-4111-8111-111111111111"
const BATCH_A = "22222222-2222-4222-8222-222222222222"
const AGREEMENT_A = "33333333-3333-4333-8333-333333333333"
const AGREEMENT_B = "44444444-4444-4444-8444-444444444444"
const RECEIPT_A = "55555555-5555-4555-8555-555555555555"

describe("lifecycle & financial notification metadata", () => {
  it("includes admission, batch, and fee reminder in filter categories", () => {
    const values = new Set(SUPPORTED_NOTIFICATION_TYPES.map((item) => item.value))
    assert.equal(values.has("admission_confirmed"), true)
    assert.equal(values.has("batch_assignment_changed"), true)
    assert.equal(values.has("installment_reminder_due"), true)
    assert.equal(values.has("payment_confirmed"), true)
    assert.equal(values.has("receipt_available"), true)
  })

  it("maps lifecycle and financial icons matching the reference", () => {
    assert.equal(getNotificationVisualMeta("admission_confirmed").icon, BookOpenIcon)
    assert.equal(getNotificationVisualMeta("batch_assignment_changed").icon, UsersIcon)
    assert.equal(getNotificationVisualMeta("installment_reminder_due").icon, WalletIcon)
    assert.equal(getNotificationVisualMeta("payment_confirmed").icon, CheckCircle2Icon)
    assert.equal(getNotificationVisualMeta("receipt_available").icon, ReceiptIcon)
  })
})

describe("lifecycle & financial contextual navigation", () => {
  it("resolves admission and batch events to exact course/batch routes or /learn", () => {
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "admission_confirmed",
        action_data: { resource_type: "course", resource_id: COURSE_A },
      }),
      { label: "View course", href: `/learn/courses/${COURSE_A}` }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "admission_confirmed",
        action_data: null,
      }),
      { label: "View course", href: "/learn" }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "batch_assignment_changed",
        action_data: { resource_type: "batch", resource_id: BATCH_A },
      }),
      { label: "View batch", href: `/learn/batches/${BATCH_A}` }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "batch_assignment_changed",
        action_data: { course_id: COURSE_A },
      }),
      { label: "View course", href: `/learn/courses/${COURSE_A}` }
    )
  })

  it("preserves distinct agreement IDs for multi-enrollment students", () => {
    const linkA = resolveNotificationActionLink({
      notification_type: "installment_reminder_due",
      action_data: { fee_agreement_id: AGREEMENT_A },
    })
    const linkB = resolveNotificationActionLink({
      notification_type: "installment_reminder_due",
      action_data: { agreement_id: AGREEMENT_B },
    })
    assert.deepEqual(linkA, {
      label: "View fees",
      href: `/fees/agreements/${AGREEMENT_A}`,
    })
    assert.deepEqual(linkB, {
      label: "View fees",
      href: `/fees/agreements/${AGREEMENT_B}`,
    })
  })

  it("falls back safely when financial identifiers are absent or malformed", () => {
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "installment_reminder_due",
        action_data: { agreement_id: "not-a-uuid" },
      }),
      { label: "View fees", href: "/fees/installments" }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "payment_confirmed",
        action_data: null,
      }),
      { label: "View payments", href: "/fees/payments" }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "payment_confirmed",
        action_data: { receipt_id: RECEIPT_A },
      }),
      { label: "View receipt", href: `/fees/receipts/${RECEIPT_A}` }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "receipt_available",
        action_data: { resource_type: "receipt", resource_id: RECEIPT_A },
      }),
      { label: "View receipt", href: `/fees/receipts/${RECEIPT_A}` }
    )
    assert.deepEqual(
      resolveNotificationActionLink({
        notification_type: "fee_adjustment_applied",
        action_data: null,
      }),
      { label: "View adjustments", href: "/fees/adjustments" }
    )
  })
})
