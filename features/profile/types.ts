import type { z } from "zod"

import type {
  changePasswordFormSchema,
  studentEducationSchema,
  studentGuardianItemSchema,
  studentIdCardDataSchema,
  studentIdCardItemSchema,
  studentProfileDataSchema,
  studentProfileSchema,
  studentSessionItemSchema,
} from "@/features/profile/schema"

export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>
export type StudentSessionItem = z.infer<typeof studentSessionItemSchema>

export type StudentSessionStatus = "current" | "active" | "revoked" | "expired"

export type StudentGuardianItem = z.infer<typeof studentGuardianItemSchema>
export type StudentEducationDetails = z.infer<typeof studentEducationSchema>
export type StudentProfile = z.infer<typeof studentProfileSchema>
export type StudentProfileData = z.infer<typeof studentProfileDataSchema>

export type StudentIdCardItem = z.infer<typeof studentIdCardItemSchema>
export type StudentIdCardData = z.infer<typeof studentIdCardDataSchema>
