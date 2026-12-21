import { z } from "zod"

import {
  STUDENT_PASSWORD_MAX_LENGTH,
  STUDENT_PASSWORD_MIN_LENGTH,
} from "@/features/auth/schema"

export const changePasswordFormSchema = z
  .object({
    currentPassword: z
      .string()
      .min(1, "Enter your current password.")
      .max(
        STUDENT_PASSWORD_MAX_LENGTH,
        `Password must be ${STUDENT_PASSWORD_MAX_LENGTH} characters or fewer.`
      ),
    newPassword: z
      .string()
      .min(
        STUDENT_PASSWORD_MIN_LENGTH,
        `New password must be at least ${STUDENT_PASSWORD_MIN_LENGTH} characters.`
      )
      .max(
        STUDENT_PASSWORD_MAX_LENGTH,
        `New password must be ${STUDENT_PASSWORD_MAX_LENGTH} characters or fewer.`
      ),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "New passwords do not match.",
  })
  .refine((data) => data.newPassword !== data.currentPassword, {
    path: ["newPassword"],
    message: "New password must be different from your current password.",
  })

export const changePasswordResponseSchema = z.object({
  data: z.object({
    changed: z.boolean(),
  }),
})

export const studentSessionItemSchema = z.object({
  id: z.string().uuid(),
  ip_address: z.string().nullable(),
  user_agent: z.string().nullable(),
  created_at: z.string(),
  last_used_at: z.string().nullable(),
  expires_at: z.string(),
  revoked_at: z.string().nullable(),
})

export const studentSessionsResponseSchema = z.object({
  data: z.object({
    sessions: z.array(studentSessionItemSchema),
  }),
})

export const revokeSessionResponseSchema = z.object({
  data: z.object({
    revoked: z.boolean(),
  }),
})
