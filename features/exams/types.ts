export type ExamAvailabilityStatus =
  | "upcoming"
  | "available"
  | "in_progress"
  | "completed"
  | "missed"
  | "cancelled"

export type ExaminationType = "offline" | "online_competitive"

export type ExamPurpose = "official" | "competitive"

export type ExamDeliveryMode = "offline" | "online"

export type ExamCategory =
  | "unit_test"
  | "monthly_test"
  | "mock_test"
  | "midterm"
  | "final"
  | "other"

export type ExamTabId =
  | "all"
  | "upcoming"
  | "available"
  | "completed"
  | "closed"

export type ExamCourseRef = {
  id: string
  code: string
  name: string
}

export type ExamBatchRef = {
  id: string
  code: string
  name: string
  course_id: string
  branch_id: string | null
}

export type ExamSubjectRef = {
  id: string
  code: string | null
  name: string
}

export type StudentExamPaper = {
  id: string
  title: string
  subject_id: string | null
  subject: ExamSubjectRef | null
  starts_at: string | null
  ends_at: string | null
  duration_minutes: number | null
  maximum_marks: number
  instructions: string | null
}

export type StudentExamParticipationPaper = {
  exam_subject_id: string
  attendance_status: string
}

export type StudentExamParticipation = {
  enrollment_id: string
  course_id: string | null
  batch_id: string | null
  status: string
  papers: StudentExamParticipationPaper[]
}

export type StudentExamMarking = {
  positive_marks: number | null
  negative_marks: number | null
}

export type StudentExamAttemptAvailability = {
  available: boolean
  status: string
  attempts_used: number
  attempts_remaining: number | null
  maximum_attempts_per_enrollment: number | null
}

export type StudentExamResultSummary = {
  published: boolean
  published_at: string | null
}

export type StudentExam = {
  id: string
  name: string
  description: string | null
  exam_type: string
  examination_type: ExaminationType
  purpose: string
  delivery_mode: ExamDeliveryMode
  status: string
  availability_status: ExamAvailabilityStatus
  start_date: string
  end_date: string
  scheduled_start_at: string | null
  scheduled_end_at: string | null
  duration_minutes: number | null
  maximum_marks: number
  total_questions: number | null
  marking: StudentExamMarking
  submission_requirements: string
  courses: ExamCourseRef[]
  batches: ExamBatchRef[]
  subjects: ExamSubjectRef[]
  papers: StudentExamPaper[]
  participant_count: number
  participation_status: string
  participation: StudentExamParticipation[]
  attempt_availability: StudentExamAttemptAvailability
  result: StudentExamResultSummary
}

export type StudentExamPagination = {
  total: number
  limit: number
  offset: number
}

export type StudentExamListData = {
  exams: StudentExam[]
  pagination: StudentExamPagination
}

export type StudentExamFilterParams = {
  type?: ExaminationType
  purpose?: ExamPurpose
  exam_type?: ExamCategory
  course_id?: string
  subject_id?: string
  batch_id?: string
  status?: ExamAvailabilityStatus
  from_date?: string
  to_date?: string
  search?: string
  limit?: number
  offset?: number
}

export type ExamBadgeVariant =
  | "default"
  | "success"
  | "warning"
  | "error"
  | "info"
  | "secondary"

export type ExamStatusMeta = {
  label: string
  variant: ExamBadgeVariant
}

export type ExamFilterOption = {
  id: string
  name: string
  code?: string | null
}

export type ExamTabCounts = Record<ExamTabId, number>
