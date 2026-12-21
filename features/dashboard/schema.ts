import { z } from "zod"

import { instituteBrandingSchema } from "@/features/institutes/schema"

const courseRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  status: z.string().optional(),
})

const branchRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  status: z.string().optional(),
})

const batchRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  course_id: z.string().uuid().optional(),
  branch_id: z.string().uuid().optional(),
  start_date: z.string().nullable().optional(),
  end_date: z.string().nullable().optional(),
  status: z.string().optional(),
})

export const dashboardEnrollmentSchema = z.object({
  enrollment_id: z.string().uuid(),
  enrollment_code: z.string().nullable(),
  status: z.string(),
  course: courseRefSchema.nullable(),
  branch: branchRefSchema.nullable(),
  batches: z.array(
    z.object({
      assignment_id: z.string().uuid(),
      roll_number: z.string().nullable(),
      batch: batchRefSchema.nullable(),
    })
  ),
})

export const dashboardLectureSchema = z.object({
  id: z.string().uuid(),
  title: z.string().nullable(),
  starts_at: z.string(),
  ends_at: z.string(),
  status: z.string(),
  subject: z
    .object({
      id: z.string().uuid(),
      code: z.string().nullable(),
      name: z.string(),
    })
    .nullable(),
  faculty: z
    .object({
      id: z.string().uuid(),
      professor_code: z.string().nullable(),
      name: z.string(),
      photo_url: z.string().nullable(),
    })
    .nullable(),
  batch: z
    .object({
      id: z.string().uuid(),
      code: z.string(),
      name: z.string(),
    })
    .nullable(),
  course: z
    .object({
      id: z.string().uuid(),
      code: z.string(),
      name: z.string(),
    })
    .nullable(),
  branch: z
    .object({
      id: z.string().uuid(),
      code: z.string(),
      name: z.string(),
    })
    .nullable(),
  location: z
    .object({
      id: z.string().uuid(),
      code: z.string(),
      name: z.string(),
      branch_id: z.string().uuid(),
    })
    .nullable(),
})

export const attendanceMetricSchema = z.object({
  total_sessions: z.number(),
  present: z.number(),
  late: z.number(),
  absent: z.number(),
  excused: z.number(),
  attended: z.number(),
  missed: z.number(),
  attendance_percentage: z.number().nullable(),
})

export const attendanceGroupSchema = attendanceMetricSchema.extend({
  id: z.string().uuid(),
  code: z.string().nullable().optional(),
  name: z.string(),
})

export const attendanceSummarySchema = z.object({
  lectures: attendanceMetricSchema.extend({
    total_eligible_lectures: z.number(),
    attended_lectures: z.number(),
    missed_lectures: z.number(),
  }),
  daily: attendanceMetricSchema,
  courses: z.array(attendanceGroupSchema).default([]),
  subjects: z.array(attendanceGroupSchema).default([]),
})

export const dashboardAttendanceSchema = z.object({
  period: z.object({
    from_date: z.string(),
    to_date: z.string(),
  }),
  summary: attendanceSummarySchema,
})

export const dashboardPendingAssignmentSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  due_at: z.string().nullable(),
  status: z.enum(["returned", "not_submitted"]),
  enrollment_ids: z.array(z.string().uuid()),
})

export const dashboardUpcomingExamSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  exam_type: z.string(),
  start_date: z.string(),
  end_date: z.string(),
  status: z.string(),
})

export const dashboardRecentResultSchema = z.object({
  id: z.string().uuid(),
  exam_id: z.string().uuid(),
  title: z.string(),
  examination_type: z.enum(["offline", "online_competitive"]),
  date: z.string().nullable(),
  obtained_marks: z.number().nullable(),
  maximum_marks: z.number().nullable(),
  percentage: z.number().nullable(),
  status: z.string(),
})

export const dashboardAcademicSchema = z.discriminatedUnion("enabled", [
  z.object({
    enabled: z.literal(false),
  }),
  z.object({
    enabled: z.literal(true),
    schedule: z.object({
      today: z.string(),
      upcoming_through: z.string(),
      today_lectures: z.array(dashboardLectureSchema),
      upcoming_lectures: z.array(dashboardLectureSchema),
    }),
    attendance: dashboardAttendanceSchema.nullable(),
    assignments: z.object({
      pending: z.array(dashboardPendingAssignmentSchema),
      contract: z.string(),
    }),
    examinations: z.object({
      upcoming: z.array(dashboardUpcomingExamSchema),
      recent_results: z.array(dashboardRecentResultSchema),
      contracts: z.array(z.string()),
    }),
  }),
])

export const dashboardInstallmentSchema = z.object({
  agreement_id: z.string().uuid(),
  installment_id: z.string().uuid(),
  due_date: z.string(),
  amount: z.string(),
  course_id: z.string().uuid().nullable(),
})

export const studentFeeSummarySchema = z.object({
  currency: z.string().nullable(),
  agreement_count: z.number(),
  base_amount: z.string().optional(),
  discount_amount: z.string().optional(),
  scholarship_amount: z.string().optional(),
  additional_charges_amount: z.string().optional(),
  agreed_amount: z.string(),
  effective_adjustment_amount: z.string().optional(),
  effective_amount: z.string(),
  paid_amount: z.string(),
  outstanding_balance: z.string(),
  overdue_amount: z.string(),
  unallocated_credit: z.string().optional(),
  next_due_date: z.string().nullable(),
  upcoming_installments: z.array(dashboardInstallmentSchema),
  overdue_installments: z.array(dashboardInstallmentSchema),
})

export const dashboardFinancesSchema = z.discriminatedUnion("enabled", [
  z.object({
    enabled: z.literal(false),
  }),
  z.object({
    enabled: z.literal(true),
    summary: studentFeeSummarySchema,
  }),
])

export const studentNotificationActionDataSchema = z
  .record(z.string(), z.unknown())
  .nullable()
  .optional()

export const studentNotificationSchema = z.object({
  id: z.string().uuid(),
  institute_id: z.string().uuid(),
  notification_type: z.string(),
  title: z.string(),
  message: z.string(),
  action_data: studentNotificationActionDataSchema,
  read_at: z.string().nullable(),
  created_at: z.string(),
  expires_at: z.string().nullable(),
  category: z.string().optional(),
})

export const dashboardNotificationsSchema = z.object({
  recent: z.array(studentNotificationSchema),
  unread_count: z.number(),
  total_recent: z.number(),
})

export const dashboardAnnouncementsSchema = z.object({
  available: z.boolean(),
  items: z.array(z.unknown()),
  reason: z.string().optional(),
})

export const studentDashboardSchema = z.object({
  institute: z.object({
    id: z.string().uuid(),
    name: z.string(),
    timezone: z.string(),
    branding: instituteBrandingSchema,
  }),
  student: z.object({
    id: z.string().uuid(),
    student_code: z.string(),
    name: z.string(),
    photo_url: z.string().nullable(),
  }),
  enrollments: z.array(dashboardEnrollmentSchema),
  academic: dashboardAcademicSchema,
  finances: dashboardFinancesSchema,
  notifications: dashboardNotificationsSchema,
  announcements: dashboardAnnouncementsSchema,
})

export const studentDashboardResponseSchema = z.object({
  data: studentDashboardSchema,
})

export const practiceTestSubjectSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
})

export const practiceTestItemSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  description: z.string().nullable().optional(),
  subjects: z.array(practiceTestSubjectSchema),
  total_questions: z.number(),
  maximum_marks: z.number(),
  duration_minutes: z.number().nullable(),
  availability_starts_at: z.string().nullable(),
  availability_ends_at: z.string().nullable(),
  attempt_limit: z.number().nullable(),
  remaining_attempts: z.number().nullable(),
  attempt_count: z.number(),
  personal_best_percentage: z.number().nullable(),
  latest_attempt_percentage: z.number().nullable(),
  status: z.enum(["unattempted", "in_progress", "completed"]),
  eligible_enrollment_count: z.number().optional(),
})

export const practiceTestsResponseSchema = z.object({
  data: z.object({
    practice_tests: z.array(practiceTestItemSchema),
  }),
  pagination: z
    .object({
      total: z.number(),
      limit: z.number(),
      offset: z.number(),
    })
    .optional(),
})

export const practiceRecentAttemptSchema = z.object({
  exam_id: z.string().uuid(),
  status: z.string(),
  obtained_marks: z.number().nullable(),
  maximum_marks: z.number().nullable(),
  correct_answers: z.number().nullable(),
  incorrect_answers: z.number().nullable(),
  unanswered_questions: z.number().nullable(),
  percentage: z.number().nullable(),
  submitted_at: z.string().nullable(),
  created_at: z.string(),
  academic_exams: z
    .object({
      name: z.string(),
      purpose: z.string(),
      result_visibility: z.string().optional(),
      availability_ends_at: z.string().nullable().optional(),
      results_published_at: z.string().nullable().optional(),
      status: z.string().optional(),
    })
    .nullable()
    .optional(),
})

export const practiceProgressSchema = z.object({
  practice_test_count: z.number(),
  attempt_count: z.number(),
  completed_attempt_count: z.number(),
  average_percentage: z.number().nullable(),
  accuracy_percentage: z.number().nullable(),
  correct: z.number().nullable(),
  incorrect: z.number().nullable(),
  unanswered: z.number().nullable(),
  recent_attempts: z.array(practiceRecentAttemptSchema).default([]),
})

export const practiceProgressResponseSchema = z.object({
  data: practiceProgressSchema,
})

export const studentNotificationsResponseSchema = z.object({
  data: z.object({
    notifications: z.array(studentNotificationSchema),
  }),
  pagination: z
    .object({
      total: z.number(),
      limit: z.number(),
      offset: z.number(),
    })
    .optional(),
})

export const studentNotificationUnreadCountResponseSchema = z.object({
  data: z.object({
    unread_count: z.number(),
    institutes: z.array(
      z.object({
        institute_id: z.string().uuid(),
        unread_count: z.number(),
      })
    ),
  }),
})
