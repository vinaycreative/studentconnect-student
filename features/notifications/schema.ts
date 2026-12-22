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
