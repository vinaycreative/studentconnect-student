import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  STUDENT_PREFERENCE_CATEGORIES,
  STUDENT_PREFERENCE_CHANNELS,
  buildPreferenceDraft,
  computePreferencesPatch,
  formatEffectiveAvailabilityReason,
} from "@/features/notifications/preferences-utils"
import { communicationPreferencesPatchSchema } from "@/features/notifications/schema"

describe("notification preference helpers", () => {
  it("exposes only documented student-facing channels and categories", () => {
    assert.deepEqual(
      STUDENT_PREFERENCE_CHANNELS.map((c) => c.key),
      ["in_app", "email", "sms", "whatsapp"]
    )
    assert.deepEqual(
      STUDENT_PREFERENCE_CATEGORIES.map((c) => c.key),
      ["student", "academic", "attendance", "exam", "fees", "announcement"]
    )
  })

  it("treats unset flags as enabled and explicit false as disabled", () => {
    const draft = buildPreferenceDraft({
      version: 1,
      updated_at: null,
      channels: { email: false },
      categories: { announcement: false },
    })

    assert.equal(draft.channels.in_app, true)
    assert.equal(draft.channels.email, false)
    assert.equal(draft.categories.fees, true)
    assert.equal(draft.categories.announcement, false)
  })

  it("computes minimal valid diff patch and returns null when unchanged", () => {
    const baseline = buildPreferenceDraft({
      version: 1,
      updated_at: null,
      channels: {},
      categories: {},
    })
    assert.equal(computePreferencesPatch(baseline, baseline), null)

    const edited = {
      channels: { ...baseline.channels, email: false },
      categories: { ...baseline.categories, fees: false },
    }
    const patch = computePreferencesPatch(baseline, edited)
    assert.deepEqual(patch, {
      channels: { email: false },
      categories: { fees: false },
    })
    assert.equal(communicationPreferencesPatchSchema.safeParse(patch).success, true)
  })

  it("formats effective channel availability reasons clearly", () => {
    assert.equal(formatEffectiveAvailabilityReason("available", null), "Available")
    assert.equal(
      formatEffectiveAvailabilityReason("deferred", "quiet_hours"),
      "Deferred by quiet hours"
    )
    assert.equal(
      formatEffectiveAvailabilityReason("unavailable", "external_delivery_unavailable"),
      "Unavailable (institute/platform gate)"
    )
    assert.equal(
      formatEffectiveAvailabilityReason("unavailable", "consent_unavailable"),
      "Consent required"
    )
  })
})
