import type { z } from "zod"

import type {
  changePasswordFormSchema,
  studentSessionItemSchema,
} from "@/features/profile/schema"

export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>
export type StudentSessionItem = z.infer<typeof studentSessionItemSchema>

export type StudentSessionStatus = "current" | "active" | "revoked" | "expired"
