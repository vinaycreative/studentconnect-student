import type {
  CommunicationChannel,
  CommunicationPreferences,
  CommunicationPreferencesPatch,
  StudentPreferenceCategoryKey,
} from "@/features/notifications/types"

export const STUDENT_PREFERENCE_CHANNELS: ReadonlyArray<{
  key: CommunicationChannel
  label: string
  description: string
}> = [
  {
    key: "in_app",
    label: "In-app notifications",
    description: "Show updates in your Notification Center and bell menu.",
  },
  {
    key: "email",
    label: "Email",
    description: "Receive optional updates by email when enabled by your institute.",
  },
  {
    key: "sms",
    label: "SMS",
    description: "Receive optional updates by SMS when enabled by your institute.",
  },
  {
    key: "whatsapp",
    label: "WhatsApp",
    description: "Receive optional updates on WhatsApp when enabled by your institute.",
  },
]

export const STUDENT_PREFERENCE_CATEGORIES: ReadonlyArray<{
  key: StudentPreferenceCategoryKey
  label: string
  description: string
}> = [
  {
    key: "student",
    label: "Student lifecycle",
    description: "Admission confirmations and batch allocation updates.",
  },
  {
    key: "academic",
    label: "Academic updates",
    description: "Lecture schedules, timetable changes, materials and assignments.",
  },
  {
    key: "attendance",
    label: "Attendance",
    description: "Absence notices and attendance updates.",
  },
  {
    key: "exam",
    label: "Examinations & results",
    description: "Examination schedules, reminders, published results and updates.",
  },
  {
    key: "fees",
    label: "Fees & payments",
    description: "Fee reminders, payments, receipts and adjustments.",
  },
  {
    key: "announcement",
    label: "Announcements",
    description: "Announcement notifications (announcements remain visible in your feed).",
  },
]

export type PreferenceDraftState = {
  channels: Record<CommunicationChannel, boolean>
  categories: Record<StudentPreferenceCategoryKey, boolean>
}

export function buildPreferenceDraft(
  server: CommunicationPreferences
): PreferenceDraftState {
  // Backend contract: unset flags do not suppress delivery (explicit false suppresses).
  return {
    channels: {
      in_app: server.channels.in_app !== false,
      email: server.channels.email !== false,
      sms: server.channels.sms !== false,
      whatsapp: server.channels.whatsapp !== false,
    },
    categories: {
      student: server.categories.student !== false,
      academic: server.categories.academic !== false,
      attendance: server.categories.attendance !== false,
      exam: server.categories.exam !== false,
      fees: server.categories.fees !== false,
      announcement: server.categories.announcement !== false,
    },
  }
}

export function computePreferencesPatch(
  baseline: PreferenceDraftState,
  draft: PreferenceDraftState
): CommunicationPreferencesPatch | null {
  const channels: Partial<Record<CommunicationChannel, boolean>> = {}
  const categories: Partial<Record<StudentPreferenceCategoryKey, boolean>> = {}

  for (const { key } of STUDENT_PREFERENCE_CHANNELS) {
    if (draft.channels[key] !== baseline.channels[key]) {
      channels[key] = draft.channels[key]
    }
  }
  for (const { key } of STUDENT_PREFERENCE_CATEGORIES) {
    if (draft.categories[key] !== baseline.categories[key]) {
      categories[key] = draft.categories[key]
    }
  }

  if (
    Object.keys(channels).length === 0 &&
    Object.keys(categories).length === 0
  ) {
    return null
  }

  return {
    ...(Object.keys(channels).length > 0 ? { channels } : {}),
    ...(Object.keys(categories).length > 0 ? { categories } : {}),
  }
}

export function formatEffectiveAvailabilityReason(
  status: "available" | "deferred" | "unavailable",
  reason: string | null
): string {
  if (status === "available") return "Available"
  if (status === "deferred") return "Deferred by quiet hours"
  switch (reason) {
    case "external_delivery_unavailable":
      return "Unavailable (institute/platform gate)"
    case "consent_unavailable":
      return "Consent required"
    case "recipient_or_contact_unavailable":
      return "No verified contact available"
    case "not_enabled_for_this_category":
      return "Disabled by policy or preference"
    default:
      return "Unavailable"
  }
}
