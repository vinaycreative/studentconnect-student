import type { z } from "zod"

import type {
  academicAssignmentPaginationSchema,
  academicAssignmentSchema,
  assignmentAuthorRefSchema,
  assignmentBatchRefSchema,
  assignmentCourseRefSchema,
  assignmentFacultyRefSchema,
  assignmentFileSummarySchema,
  assignmentStatusFilterSchema,
  assignmentSubjectRefSchema,
  assignmentSubmissionCreateResultSchema,
  assignmentSubmissionDetailSchema,
  assignmentSubmissionModeSchema,
  assignmentSubmissionSummarySchema,
  assignmentSubmitFormSchema,
  enrollmentSubmissionStatusSchema,
  submissionAttachmentRefSchema,
} from "@/features/assignments/schema"

export type AssignmentSubmissionMode = z.infer<
  typeof assignmentSubmissionModeSchema
>
export type AssignmentStatusFilter = z.infer<
  typeof assignmentStatusFilterSchema
>
export type AssignmentCourseRef = z.infer<typeof assignmentCourseRefSchema>
export type AssignmentSubjectRef = z.infer<typeof assignmentSubjectRefSchema>
export type AssignmentBatchRef = z.infer<typeof assignmentBatchRefSchema>
export type AssignmentFacultyRef = z.infer<typeof assignmentFacultyRefSchema>
export type AssignmentAuthorRef = z.infer<typeof assignmentAuthorRefSchema>
export type AssignmentFileSummary = z.infer<typeof assignmentFileSummarySchema>
export type SubmissionAttachmentRef = z.infer<
  typeof submissionAttachmentRefSchema
>
export type EnrollmentSubmissionStatus = z.infer<
  typeof enrollmentSubmissionStatusSchema
>
export type AssignmentSubmissionSummary = z.infer<
  typeof assignmentSubmissionSummarySchema
>
export type AcademicAssignment = z.infer<typeof academicAssignmentSchema>
export type AcademicAssignmentPagination = z.infer<
  typeof academicAssignmentPaginationSchema
>
export type AssignmentSubmissionDetail = z.infer<
  typeof assignmentSubmissionDetailSchema
>
export type AssignmentSubmissionCreateResult = z.infer<
  typeof assignmentSubmissionCreateResultSchema
>["data"]
export type AssignmentSubmitFormValues = z.infer<
  typeof assignmentSubmitFormSchema
>

export type AssignmentListData = {
  assignments: AcademicAssignment[]
  pagination: AcademicAssignmentPagination
}

export type AssignmentFilterParams = {
  course_id?: string
  subject_id?: string
  batch_id?: string
  submission_status?: AssignmentStatusFilter
  from_date?: string
  to_date?: string
  limit?: number
  offset?: number
}

export type AssignmentGroupTab =
  | "all"
  | "pending"
  | "submitted"
  | "evaluated"
  | "overdue"

export type UploadedAssignmentFile = {
  localId: string
  file: File
  name: string
  mimeType: string
  sizeBytes: number
  status: "uploading" | "uploaded" | "error"
  progress: number
  fileId: string | null
  errorMessage: string | null
}
