import { z } from "zod"

export const studentInstituteAccessModeSchema = z.enum([
  "full",
  "read_only",
  "denied",
])

export const instituteRestrictionReasonSchema = z.enum([
  "INSTITUTE_SUBSCRIPTION_EXPIRED",
])

export const studentInstituteMembershipSchema = z.object({
  institute_id: z.string().uuid(),
  institute_name: z.string().nullable(),
  logo_url: z.string().nullable().optional(),
  student_id: z.string().uuid(),
  student_code: z.string(),
  membership_status: z.string(),
  portal_access_eligible: z.boolean(),
  access_mode: studentInstituteAccessModeSchema,
  restriction_reason: instituteRestrictionReasonSchema.nullable(),
})

export const studentInstitutesResponseSchema = z.object({
  data: z.object({
    institutes: z.array(studentInstituteMembershipSchema),
  }),
})

export const instituteBrandingSchema = z.object({
  logo_url: z.string().nullable().optional(),
  primary_color: z.string().nullable().optional(),
  secondary_color: z.string().nullable().optional(),
  accent_color: z.string().nullable().optional(),
})

export const instituteEntityRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  status: z.string(),
})

export const studentBatchAssignmentSchema = z.object({
  assignment_id: z.string().uuid(),
  roll_number: z.string().nullable(),
  batch: instituteEntityRefSchema.nullable(),
})

export const studentContextEnrollmentSchema = z.object({
  enrollment_id: z.string().uuid(),
  enrollment_code: z.string().nullable(),
  status: z.string(),
  course: instituteEntityRefSchema.nullable(),
  branch: instituteEntityRefSchema.nullable(),
  batches: z.array(studentBatchAssignmentSchema),
})

export const instituteEntitlementSchema = z.object({
  feature_key: z.string(),
  is_enabled: z.boolean(),
  limit_value: z.number().nullable(),
  unlimited: z.boolean(),
})

export const studentInstituteContextSchema = z.object({
  institute: z.object({
    id: z.string().uuid(),
    name: z.string(),
    timezone: z.string(),
    branding: instituteBrandingSchema,
  }),
  student: z.object({
    id: z.string().uuid(),
    student_code: z.string(),
    first_name: z.string(),
    last_name: z.string().nullable(),
    photo_url: z.string().nullable(),
  }),
  enrollments: z.array(studentContextEnrollmentSchema),
  entitlements: z.array(instituteEntitlementSchema),
  access_mode: z.enum(["full", "read_only"]),
  restriction_reason: instituteRestrictionReasonSchema.nullable(),
})

export const studentInstituteContextResponseSchema = z.object({
  data: studentInstituteContextSchema,
})
