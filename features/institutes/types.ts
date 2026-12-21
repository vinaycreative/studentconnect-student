import type { z } from "zod"

import type {
  instituteBrandingSchema,
  instituteEntitlementSchema,
  studentContextEnrollmentSchema,
  studentInstituteContextSchema,
  studentInstituteMembershipSchema,
} from "@/features/institutes/schema"

export type StudentInstituteMembership = z.infer<
  typeof studentInstituteMembershipSchema
>
export type InstituteBranding = z.infer<typeof instituteBrandingSchema>
export type StudentContextEnrollment = z.infer<
  typeof studentContextEnrollmentSchema
>
export type InstituteEntitlement = z.infer<typeof instituteEntitlementSchema>
export type StudentInstituteContext = z.infer<
  typeof studentInstituteContextSchema
>

export type InstituteFeatureKey =
  | "student_portal.enabled"
  | "academic.enabled"
  | "fees.enabled"
  | "website.enabled"
  | (string & {})

export type InstituteContextErrorCode =
  | "STUDENT_MEMBERSHIP_RESTRICTED"
  | "INSTITUTE_UNAVAILABLE"
  | "SUBSCRIPTION_REQUIRED"
  | "STUDENT_PORTAL_DISABLED"
  | "STUDENT_MEMBERSHIP_NOT_FOUND"
  | "STUDENT_CONTEXT_LOOKUP_FAILED"
  | "ENTITLEMENT_LOOKUP_FAILED"
