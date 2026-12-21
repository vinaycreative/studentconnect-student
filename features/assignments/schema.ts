import { z } from "zod"

export const assignmentSubmissionModeSchema = z.enum([
  "online",
  "offline",
  "either",
])

export const assignmentStatusFilterSchema = z.enum([
  "not_submitted",
  "submitted",
  "returned",
  "evaluated",
  "late",
])

export const assignmentCourseRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
})

export const assignmentSubjectRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string().nullable(),
  name: z.string(),
})

export const assignmentBatchRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  course_id: z.string().uuid(),
  branch_id: z.string().uuid(),
})

export const assignmentFacultyRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string().nullable(),
  name: z.string(),
  photo_url: z.string().nullable().optional(),
})

export const assignmentAuthorRefSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  photo_url: z.string().nullable().optional(),
})

export const assignmentFileSummarySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  mime_type: z.string(),
  size_bytes: z.number().int().nonnegative(),
})

export const submissionAttachmentRefSchema = z.object({
  file_id: z.string().uuid(),
  name: z.string(),
})

export const enrollmentSubmissionStatusSchema = z.object({
  enrollment_id: z.string().uuid(),
  status: z.string(),
  submitted_at: z.string().nullable(),
  is_late: z.boolean(),
})

export const assignmentSubmissionSummarySchema = z.object({
  id: z.string().uuid(),
  enrollment_id: z.string().uuid(),
  status: z.string(),
  submitted_at: z.string(),
  is_late: z.boolean(),
  marks_obtained: z.number().nullable(),
  feedback: z.string().nullable(),
  evaluated_at: z.string().nullable(),
})

export const academicAssignmentSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  status: z.string(),
  published_at: z.string().nullable(),
  due_at: z.string().nullable(),
  max_marks: z.number().nullable(),
  submission_mode: assignmentSubmissionModeSchema,
  courses: z.array(assignmentCourseRefSchema).default([]),
  subject: assignmentSubjectRefSchema.nullable(),
  batches: z.array(assignmentBatchRefSchema).default([]),
  faculty: z.array(assignmentFacultyRefSchema).default([]),
  author: assignmentAuthorRefSchema.nullable(),
  attachments: z.array(assignmentFileSummarySchema).default([]),
  submission_statuses: z.array(enrollmentSubmissionStatusSchema).default([]),
  submission_status: z.string(),
  submissions: z.array(assignmentSubmissionSummarySchema).default([]),
})

export const academicAssignmentPaginationSchema = z.object({
  total: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
  offset: z.number().int().nonnegative(),
})

export const academicAssignmentListResponseSchema = z.object({
  data: z.object({
    assignments: z.array(academicAssignmentSchema),
  }),
  pagination: academicAssignmentPaginationSchema,
})

export const academicAssignmentDetailResponseSchema = z.object({
  data: z.object({
    assignment: academicAssignmentSchema,
  }),
})

export const assignmentSubmissionListResponseSchema = z.object({
  data: z.object({
    submissions: z.array(assignmentSubmissionSummarySchema),
  }),
})

export const assignmentSubmissionDetailSchema = z.object({
  id: z.string().uuid(),
  assignment_id: z.string().uuid(),
  enrollment_id: z.string().uuid(),
  batch_assignment_id: z.string().uuid().nullable(),
  submission_text: z.string().nullable(),
  attachments: z.array(submissionAttachmentRefSchema).default([]),
  submission_type: z.string(),
  status: z.string(),
  submitted_at: z.string(),
  marks_obtained: z.number().nullable(),
  feedback: z.string().nullable(),
  evaluated_at: z.string().nullable(),
  is_late: z.boolean(),
})

export const assignmentSubmissionDetailResponseSchema = z.object({
  data: z.object({
    submission: assignmentSubmissionDetailSchema,
  }),
})

/**
 * Allowlists documented student-facing fields only (intentionally omits
 * internal fields such as `institute_id` and `evaluated_by` returned by the RPC).
 */
export const assignmentSubmissionCreateResultSchema = z.object({
  data: z.object({
    submission: z.object({
      id: z.string().uuid(),
      assignment_id: z.string().uuid(),
      enrollment_id: z.string().uuid(),
      batch_assignment_id: z.string().uuid().nullable(),
      submission_text: z.string().nullable(),
      attachments: z.array(submissionAttachmentRefSchema).default([]),
      submission_type: z.string(),
      status: z.string(),
      submitted_at: z.string(),
      marks_obtained: z.number().nullable(),
      feedback: z.string().nullable(),
      evaluated_at: z.string().nullable(),
    }),
    late: z.boolean(),
  }),
})

export const assignmentFileUploadResponseSchema = z
  .object({
    data: z.object({
      file: z
        .object({
          id: z.string().uuid(),
          original_filename: z.string().optional(),
          file_name: z.string().optional(),
          mime_type: z.string(),
          size_bytes: z.number().int().nonnegative(),
        })
        .transform((file) => ({
          id: file.id,
          name: file.original_filename ?? file.file_name ?? "attachment",
          mime_type: file.mime_type,
          size_bytes: file.size_bytes,
        })),
    }),
  })

export const assignmentSubmitFormSchema = z.object({
  submission_text: z
    .string()
    .max(20_000, "Submission text must be 20,000 characters or fewer"),
})

export type AssignmentSubmitRequestBody = {
  enrollment_id: string
  submission_text: string | null
  attachments: Array<{ file_id: string; name: string }>
}
