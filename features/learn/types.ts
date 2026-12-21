import type { z } from "zod"

import type {
  batchDetailAssignmentSchema,
  batchDetailSchema,
  batchListItemSchema,
  batchSchema,
  branchSchema,
  courseDetailSchema,
  courseSchema,
  enrollmentBatchAssignmentSchema,
  facultyAssignmentSchema,
  holidayItemSchema,
  lectureItemSchema,
  lectureListDataSchema,
  studentEnrollmentSchema,
  subjectSummarySchema,
  timetableDataSchema,
  timetableEntrySchema,
} from "@/features/learn/schema"

export type Course = z.infer<typeof courseSchema>
export type Branch = z.infer<typeof branchSchema>
export type Batch = z.infer<typeof batchSchema>
export type SubjectSummary = z.infer<typeof subjectSummarySchema>
export type FacultyAssignment = z.infer<typeof facultyAssignmentSchema>
export type EnrollmentBatchAssignment = z.infer<
  typeof enrollmentBatchAssignmentSchema
>
export type StudentEnrollment = z.infer<typeof studentEnrollmentSchema>
export type CourseDetail = z.infer<typeof courseDetailSchema>
export type BatchListItem = z.infer<typeof batchListItemSchema>
export type BatchDetailAssignment = z.infer<typeof batchDetailAssignmentSchema>
export type BatchDetail = z.infer<typeof batchDetailSchema>
export type TimetableEntry = z.infer<typeof timetableEntrySchema>
export type TimetableData = z.infer<typeof timetableDataSchema>
export type LectureItem = z.infer<typeof lectureItemSchema>
export type LectureListData = z.infer<typeof lectureListDataSchema>
export type HolidayItem = z.infer<typeof holidayItemSchema>

export type ScheduleDateFilterParams = {
  from_date: string
  to_date: string
  course_id?: string
  batch_id?: string
}

export type HolidayFilterParams = {
  from_date?: string
  to_date?: string
  course_id?: string
}

export type BatchFilterParams = {
  course_id?: string
}
