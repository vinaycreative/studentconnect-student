import type { z } from "zod"

import type {
  activateAccountFormSchema,
  forgotPasswordFormSchema,
  loginFormSchema,
  loginResponseSchema,
  refreshResponseSchema,
  resetPasswordFormSchema,
  studentAccountSummarySchema,
  studentMeMembershipSchema,
  studentMeResponseSchema,
  studentSessionMetaSchema,
} from "@/features/auth/schema"

export type LoginFormValues = z.infer<typeof loginFormSchema>
export type ActivateAccountFormValues = z.infer<typeof activateAccountFormSchema>
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>
export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>

export type StudentSessionMeta = z.infer<typeof studentSessionMetaSchema>
export type StudentAccountSummary = z.infer<typeof studentAccountSummarySchema>
export type LoginResponseData = z.infer<typeof loginResponseSchema>["data"]
export type RefreshResponseData = z.infer<typeof refreshResponseSchema>["data"]
export type StudentMeMembership = z.infer<typeof studentMeMembershipSchema>
export type StudentMeData = z.infer<typeof studentMeResponseSchema>["data"]

export type StudentAuthStatus =
  | "initializing"
  | "authenticated"
  | "unauthenticated"

export type SessionEndReason =
  | "expired"
  | "revoked"
  | "reuse_detected"
  | "csrf_rejected"
  | "disabled"
  | "membership_inactive"
  | "logout"
  | null
