import { z } from "zod"

export const STUDENT_PASSWORD_MIN_LENGTH = 10
export const STUDENT_PASSWORD_MAX_LENGTH = 128
export const STUDENT_TOKEN_MIN_LENGTH = 20

const newPasswordSchema = z
  .string()
  .min(
    STUDENT_PASSWORD_MIN_LENGTH,
    `Password must be at least ${STUDENT_PASSWORD_MIN_LENGTH} characters.`
  )
  .max(
    STUDENT_PASSWORD_MAX_LENGTH,
    `Password must be ${STUDENT_PASSWORD_MAX_LENGTH} characters or fewer.`
  )

export const loginFormSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, "Enter your student login code or verified email.")
    .max(320, "Identifier must be 320 characters or fewer."),
  password: z
    .string()
    .min(1, "Enter your password.")
    .max(
      STUDENT_PASSWORD_MAX_LENGTH,
      `Password must be ${STUDENT_PASSWORD_MAX_LENGTH} characters or fewer.`
    ),
})

export const activateAccountFormSchema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  })

export const forgotPasswordFormSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Enter your verified email address.")
    .max(320, "Email must be 320 characters or fewer.")
    .email("Enter a valid email address."),
})

export const resetPasswordFormSchema = z
  .object({
    password: newPasswordSchema,
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ["confirmPassword"],
    message: "Passwords do not match.",
  })

export const activationTokenSchema = z
  .string()
  .trim()
  .min(STUDENT_TOKEN_MIN_LENGTH, "Activation link is invalid or incomplete.")

export const resetTokenSchema = z
  .string()
  .trim()
  .min(STUDENT_TOKEN_MIN_LENGTH, "Password reset link is invalid or incomplete.")

export const studentSessionMetaSchema = z.object({
  id: z.string().uuid(),
  expires_at: z.string(),
})

export const studentAccountSummarySchema = z.object({
  id: z.string().uuid(),
  login_code: z.string(),
  email: z.string().nullable(),
})

export const tokenResponseDataSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.literal("Bearer"),
  expires_in: z.number().int().positive(),
  refresh_token: z.string().min(1).optional(),
  session: studentSessionMetaSchema,
})

export const loginResponseSchema = z.object({
  data: tokenResponseDataSchema.extend({
    account: studentAccountSummarySchema,
  }),
})

export const refreshResponseSchema = z.object({
  data: tokenResponseDataSchema,
})

export const logoutResponseSchema = z.object({
  data: z.object({
    logged_out: z.boolean(),
  }),
})

export const activateResponseSchema = z.object({
  data: z.object({
    activated: z.boolean(),
  }),
})

export const forgotPasswordResponseSchema = z.object({
  data: z.object({
    sent: z.boolean(),
  }),
})

export const resetPasswordResponseSchema = z.object({
  data: z.object({
    reset: z.boolean(),
  }),
})

export const studentMeMembershipSchema = z.object({
  id: z.string().uuid(),
  institute_id: z.string().uuid(),
  student_code: z.string(),
  first_name: z.string(),
  last_name: z.string().nullable(),
  status: z.string(),
})

export const studentMeResponseSchema = z.object({
  data: z.object({
    auth_id: z.string().uuid(),
    memberships: z.array(studentMeMembershipSchema),
  }),
})
