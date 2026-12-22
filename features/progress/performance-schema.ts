import { z } from "zod"

export const perfAttendanceMetricSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  code: z.string().nullable().optional(),
  total_sessions: z.number(),
  present: z.number(),
  late: z.number(),
  absent: z.number(),
  excused: z.number(),
  attended: z.number(),
  missed: z.number(),
  attendance_percentage: z.number().nullable(),
})

export const perfMonthPointSchema = z.object({
  month: z.string(),
  percentage: z.number().nullable(),
  attended: z.number().optional(),
  eligible_marks: z.number().optional(),
  eligible: z.number().optional(),
  submitted: z.number().optional(),
})

export const perfExamResultItemSchema = z.object({
  exam_id: z.string().uuid(),
  title: z.string(),
  exam_type: z.string(),
  date: z.string(),
  obtained_marks: z.number().nullable(),
  maximum_marks: z.number().nullable(),
  percentage: z.number().nullable(),
  result_status: z.string().nullable(),
  subjects: z.array(
    z.object({
      subject_id: z.string().uuid().nullable(),
      title: z.string(),
      obtained_marks: z.number().nullable(),
      maximum_marks: z.number().nullable(),
      outcome: z.string(),
    })
  ),
})

export const perfCourseEntrySchema = z.object({
  enrollment_id: z.string().uuid(),
  enrollment_code: z.string(),
  enrollment_status: z.string(),
  course: z
    .object({
      id: z.string().uuid(),
      code: z.string(),
      name: z.string(),
    })
    .nullable(),
  batch_assignments: z.array(
    z.object({
      id: z.string().uuid(),
      enrollment_id: z.string().uuid(),
      batch_id: z.string().uuid(),
      start_date: z.string(),
      end_date: z.string().nullable(),
      batch: z
        .object({
          id: z.string().uuid(),
          code: z.string(),
          name: z.string(),
          course_id: z.string().uuid(),
          branch_id: z.string().uuid().nullable(),
        })
        .nullable(),
    })
  ),
  attendance: perfAttendanceMetricSchema.nullable(),
  subject_attendance: z.array(perfAttendanceMetricSchema),
  assignments: z.object({
    eligible: z.number(),
    submitted: z.number(),
    pending: z.number(),
    evaluated: z.number(),
    awarded_marks: z.number(),
    maximum_marks: z.number(),
    grading_percentage: z.number().nullable(),
    completion_percentage: z.number().nullable(),
  }),
  assignment_subjects: z.array(
    z.object({
      subject_id: z.string().uuid(),
      eligible: z.number(),
      submitted: z.number(),
      evaluated: z.number(),
      awarded_marks: z.number(),
      maximum_marks: z.number(),
      grading_percentage: z.number().nullable(),
      completion_percentage: z.number().nullable(),
    })
  ),
  assignment_subject_trends: z.array(
    z.object({
      subject_id: z.string().uuid(),
      months: z.array(perfMonthPointSchema),
    })
  ),
  examinations: z.object({
    result_count: z.number(),
    obtained_marks: z.number(),
    maximum_marks: z.number(),
    results: z.array(perfExamResultItemSchema),
  }),
  practice: z.object({
    completed_attempts: z.number(),
    latest_percentage: z.number().nullable(),
    best_percentage: z.number().nullable(),
  }),
})

export const perfTrendsSchema = z.object({
  attendance: z.array(perfMonthPointSchema),
  attendance_by_subject: z.array(
    z.object({
      subject_id: z.string().uuid(),
      months: z.array(perfMonthPointSchema),
    })
  ),
  assignment_completion: z.array(perfMonthPointSchema),
  examinations: z.array(
    z.object({
      date: z.string(),
      course_id: z.string().uuid().nullable(),
      percentage: z.number().nullable(),
    })
  ),
  practice: z.array(
    z.object({
      date: z.string(),
      enrollment_id: z.string().uuid(),
      percentage: z.number().nullable(),
    })
  ),
})

export const perfRecentItemSchema = z.object({
  kind: z.enum(["examination", "assignment", "practice_test"]),
  date: z.string(),
  course_id: z.string().uuid().nullable().optional(),
  title: z.string().optional(),
  percentage: z.number().nullable().optional(),
  enrollment_id: z.string().uuid().optional(),
  assignment_id: z.string().uuid().optional(),
  status: z.string().optional(),
  exam_id: z.string().uuid().optional(),
})

export const academicPerformancePayloadSchema = z.object({
  timezone: z.string(),
  courses: z.array(perfCourseEntrySchema),
  overall: z.object({
    enrollment_count: z.number(),
    attendance_percentage: z.number().nullable(),
    assignments: z.object({
      eligible: z.number(),
      submitted: z.number(),
      completion_percentage: z.number().nullable(),
    }),
    examinations: z.object({
      result_count: z.number(),
      obtained_marks: z.number(),
      maximum_marks: z.number(),
    }),
    practice: z.object({
      practice_test_count: z.number(),
      attempt_count: z.number(),
      completed_attempt_count: z.number(),
      average_percentage: z.number().nullable(),
      latest_percentage: z.number().nullable(),
      best_percentage: z.number().nullable(),
      accuracy_percentage: z.number().nullable(),
      recent_attempts: z.array(
        z.object({
          exam_id: z.string().uuid(),
          enrollment_id: z.string().uuid(),
          status: z.string(),
          submitted_at: z.string().nullable(),
          obtained_marks: z.number().nullable(),
          maximum_marks: z.number().nullable(),
          correct_answers: z.number().nullable(),
          incorrect_answers: z.number().nullable(),
          unanswered_questions: z.number().nullable(),
          percentage: z.number().nullable(),
        })
      ),
    }),
  }),
  trends: perfTrendsSchema,
  recent_performance: z.array(perfRecentItemSchema),
})

export const academicPerformanceResponseSchema = z.object({
  data: z.object({
    performance: academicPerformancePayloadSchema,
  }),
})

export const coursePerformanceResponseSchema = z.object({
  data: z.object({
    course_performance: z.array(perfCourseEntrySchema),
    trends: perfTrendsSchema,
    timezone: z.string(),
  }),
})

export const subjectPerformanceResponseSchema = z.object({
  data: z.object({
    subject_id: z.string().uuid(),
    timezone: z.string(),
    courses: z.array(
      z.object({
        enrollment_id: z.string().uuid(),
        course: z
          .object({
            id: z.string().uuid(),
            code: z.string(),
            name: z.string(),
          })
          .nullable(),
        attendance: perfAttendanceMetricSchema.nullable(),
        assignments: z.object({
          subject_id: z.string().uuid(),
          eligible: z.number(),
          submitted: z.number(),
          evaluated: z.number(),
          awarded_marks: z.number(),
          maximum_marks: z.number(),
          grading_percentage: z.number().nullable(),
          completion_percentage: z.number().nullable(),
        }),
        examination_results: z.array(
          z.object({
            exam_id: z.string().uuid(),
            date: z.string(),
            subject_id: z.string().uuid().nullable(),
            title: z.string(),
            obtained_marks: z.number().nullable(),
            maximum_marks: z.number().nullable(),
            outcome: z.string(),
          })
        ),
        trends: z.object({
          attendance: z.array(perfMonthPointSchema),
          assignments: z.array(perfMonthPointSchema),
          examinations: z.array(
            z.object({
              date: z.string(),
              exam_id: z.string().uuid(),
              percentage: z.number().nullable(),
            })
          ),
        }),
      })
    ),
  }),
})

export type AcademicPerformanceData = z.infer<
  typeof academicPerformancePayloadSchema
>
export type PerfCourseEntry = z.infer<typeof perfCourseEntrySchema>
export type PerfTrends = z.infer<typeof perfTrendsSchema>
export type PerfMonthPoint = z.infer<typeof perfMonthPointSchema>
export type SubjectPerformanceData = z.infer<
  typeof subjectPerformanceResponseSchema
>["data"]
export type CoursePerformanceData = z.infer<
  typeof coursePerformanceResponseSchema
>["data"]
export type AcademicPerformanceFilters = {
  course_id?: string
  from_date?: string
  to_date?: string
}
