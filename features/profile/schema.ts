import { z } from "zod"

import {
  STUDENT_PASSWORD_MAX_LENGTH,
  STUDENT_PASSWORD_MIN_LENGTH,
} from "@/features/auth/schema"
import {
  instituteBrandingSchema,
  instituteEntityRefSchema,
} from "@/features/institutes/schema"

export const studentGuardianItemSchema = z
  .object({
    name: z.string(),
    relationship: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    email: z.string().nullable().optional(),
    occupation: z.string().nullable().optional(),
    is_primary: z.boolean().nullable().optional(),
  })
  .catchall(z.unknown())

export const studentEducationSchema = z
  .object({
    school_name: z.string().nullable().optional(),
    board: z.string().nullable().optional(),
    qualification: z.string().nullable().optional(),
    passing_year: z.number().nullable().optional(),
    percentage: z.number().nullable().optional(),
  })
  .catchall(z.unknown())

export const studentProfileSchema = z.object({
  id: z.string().uuid(),
  student_code: z.string(),
  first_name: z.string(),
  last_name: z.string().nullable(),
  full_name: z.string(),
  photo_url: z.string().nullable(),
  status: z.string(),
  date_of_birth: z.string().nullable(),
  gender: z.string().nullable(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  address: z.string().nullable(),
  city: z.string().nullable(),
  state: z.string().nullable(),
  postal_code: z.string().nullable(),
  // Backend DB enforces `guardian_details` as a JSON array (despite docs noting JsonObject).
  guardian_information: z.array(studentGuardianItemSchema).nullable(),
  education_information: studentEducationSchema.nullable(),
})

export const studentProfileDataSchema = z.object({
  profile: studentProfileSchema,
  institute: z.object({
    id: z.string().uuid(),
    name: z.string(),
    branding: instituteBrandingSchema,
  }),
  branches: z.array(instituteEntityRefSchema),
})

export const studentProfileResponseSchema = z.object({
  data: studentProfileDataSchema,
})

export const studentIdCardItemSchema = z.object({
  id: z.string().uuid(),
  card_token: z.string().min(1),
  source: z.string(),
  status: z.literal("active"),
  issued_at: z.string(),
  barcode_format: z.enum(["code128", "qr", "both"]),
  barcode_value: z.string().min(1),
})

export const studentIdCardDataSchema = z.object({
  card: studentIdCardItemSchema.nullable(),
  student: z.object({
    id: z.string().uuid(),
    student_code: z.string(),
    name: z.string(),
    photo_url: z.string().nullable(),
  }),
  institute: z.object({
    id: z.string().uuid(),
    name: z.string(),
    branding: instituteBrandingSchema,
  }),
})

export const studentIdCardResponseSchema = z.object({
  data: studentIdCardDataSchema,
})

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
