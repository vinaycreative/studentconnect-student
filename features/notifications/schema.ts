import { z } from "zod"

export const studentNotificationSchema = z.object({
  id: z.string().uuid(),
  institute_id: z.string().uuid(),
  notification_type: z.string(),
  category: z.string(),
  title: z.string(),
  message: z.string(),
  action_data: z.record(z.string(), z.unknown()).nullable(),
  read_at: z.string().nullable(),
  created_at: z.string(),
  expires_at: z.string().nullable(),
})

export const notificationPaginationSchema = z.object({
  total: z.number().int().min(0),
  limit: z.number().int().min(1),
  offset: z.number().int().min(0),
})

export const notificationListResponseSchema = z.object({
  data: z.object({
    notifications: z.array(studentNotificationSchema),
  }),
  pagination: notificationPaginationSchema,
})

export const notificationUnreadCountResponseSchema = z.object({
  data: z.object({
    unread_count: z.number().int().min(0),
    institutes: z.array(
      z.object({
        institute_id: z.string().uuid(),
        unread_count: z.number().int().min(0),
      })
    ),
  }),
})

export const markNotificationReadResponseSchema = z.object({
  data: z.object({
    notification: z.object({
      id: z.string().uuid(),
      read_at: z.string(),
    }),
  }),
})

export const markBulkReadResponseSchema = z.object({
  data: z.object({
    updated_count: z.number().int().min(0),
  }),
})

export const notificationReadStatusSchema = z.enum(["all", "read", "unread"])

export const notificationListParamsSchema = z
  .strictObject({
    institute_id: z.string().uuid().optional(),
    category: z.string().trim().min(1).max(80).optional(),
    read_status: notificationReadStatusSchema.optional(),
    unread_only: z.boolean().optional(),
    limit: z.number().int().min(1).max(100).optional(),
    offset: z.number().int().min(0).optional(),
  })
  .refine(
    (value) => !(value.unread_only === true && value.read_status === "read"),
    {
      message: "unread_only cannot be combined with read_status=read",
      path: ["read_status"],
    }
  )

export const notificationUnreadCountParamsSchema = z.strictObject({
  institute_id: z.string().uuid().optional(),
  category: z.string().trim().min(1).max(80).optional(),
})

/* -------------------------------------------------------------------------- */
/* Announcements                                                              */
/* -------------------------------------------------------------------------- */

export const announcementPrioritySchema = z.enum(["normal", "important"])

export const announcementAttachmentSchema = z.object({
  file_id: z.string().uuid(),
  original_filename: z.string(),
  mime_type: z.string(),
  size_bytes: z.number().int().min(0),
})

export const announcementListPaginationSchema = z.object({
  limit: z.number().int().min(1),
  offset: z.number().int().min(0),
  total: z.number().int().min(0),
  has_more: z.boolean(),
})

export const studentAnnouncementSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  content: z.string(),
  priority: announcementPrioritySchema,
  published_at: z.string(),
  expires_at: z.string().nullable(),
  corrected_from_announcement_id: z.string().uuid().nullable(),
  attachments: z.array(announcementAttachmentSchema),
})

export const studentAnnouncementDetailSchema = studentAnnouncementSchema.extend({
  publication_revision: z.number().int().min(1),
})

export const studentAnnouncementsResponseSchema = z.object({
  data: z.object({
    announcements: z.array(studentAnnouncementSchema),
    pagination: announcementListPaginationSchema,
  }),
})

export const studentAnnouncementDetailResponseSchema = z.object({
  data: z.object({
    announcement: studentAnnouncementDetailSchema,
  }),
})

export const announcementAttachmentUrlResponseSchema = z.object({
  data: z.object({
    url: z.string().url(),
    expires_in_seconds: z.number().int().positive(),
  }),
})

export const announcementListParamsSchema = z.strictObject({
  limit: z.number().int().min(1).max(100).optional(),
  offset: z.number().int().min(0).max(1_000_000).optional(),
})

/* -------------------------------------------------------------------------- */
/* Personal Communication Preferences & Consent                               */
/* -------------------------------------------------------------------------- */

export const communicationChannelSchema = z.enum([
  "in_app",
  "email",
  "sms",
  "whatsapp",
])

export const externalCommunicationChannelSchema = z.enum([
  "email",
  "sms",
  "whatsapp",
])

export const communicationCategorySchema = z.enum([
  "announcement",
  "enquiry",
  "student",
  "fees",
  "attendance",
  "academic",
  "exam",
  "website",
  "communication",
  "subscription",
])

export const communicationPreferencesSchema = z.strictObject({
  version: z.literal(1),
  updated_at: z.string().nullable(),
  channels: z.partialRecord(communicationChannelSchema, z.boolean()),
  categories: z.partialRecord(communicationCategorySchema, z.boolean()),
})

export const communicationPreferencesPatchSchema = z
  .strictObject({
    channels: z
      .partialRecord(communicationChannelSchema, z.boolean())
      .optional(),
    categories: z
      .partialRecord(communicationCategorySchema, z.boolean())
      .optional(),
  })
  .refine(
    (patch) =>
      Object.keys(patch.channels ?? {}).length > 0 ||
      Object.keys(patch.categories ?? {}).length > 0,
    {
      message: "At least one channel or category preference flag is required",
    }
  )

export const communicationPreferencesResponseSchema = z.object({
  data: communicationPreferencesSchema,
})

export const effectiveChannelStatusSchema = z.enum([
  "available",
  "deferred",
  "unavailable",
])

export const effectiveChannelAvailabilitySchema = z.object({
  channel: communicationChannelSchema,
  status: effectiveChannelStatusSchema,
  reason: z.string().nullable(),
  available_at: z.string().optional(),
})

export const effectiveCommunicationPreferencesResponseSchema = z.object({
  data: z.object({
    category: communicationCategorySchema,
    channels: z.array(effectiveChannelAvailabilitySchema),
  }),
})

export const consentStateSchema = z.enum([
  "missing",
  "consent",
  "revoke",
  "opt_out",
])

export const studentConsentContactSchema = z.object({
  contact_ref: z.string(),
  state: consentStateSchema,
  effective_at: z.string().nullable(),
})

export const studentConsentStatusParamsSchema = z.strictObject({
  channel: externalCommunicationChannelSchema,
  category: communicationCategorySchema,
})

export const studentConsentStatusResponseSchema = z.object({
  data: z.object({
    channel: externalCommunicationChannelSchema,
    category: communicationCategorySchema,
    contacts: z.array(studentConsentContactSchema),
  }),
})
