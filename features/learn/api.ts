import { http } from "@/lib/http"
import {
  batchDetailResponseSchema,
  batchListResponseSchema,
  courseDetailResponseSchema,
  courseListResponseSchema,
  holidayListResponseSchema,
  lectureListResponseSchema,
  timetableResponseSchema,
} from "@/features/learn/schema"
import type {
  BatchDetail,
  BatchFilterParams,
  BatchListItem,
  CourseDetail,
  HolidayFilterParams,
  HolidayItem,
  LectureListData,
  ScheduleDateFilterParams,
  StudentEnrollment,
  TimetableData,
} from "@/features/learn/types"

export async function getStudentCourses(
  instituteId: string,
  signal?: AbortSignal
): Promise<StudentEnrollment[]> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/courses`,
    {
      instituteId,
      signal,
    }
  )

  return courseListResponseSchema.parse(response.data).data.enrollments
}

export async function getStudentCourseDetail(
  instituteId: string,
  courseId: string,
  signal?: AbortSignal
): Promise<CourseDetail> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/courses/${encodeURIComponent(courseId)}`,
    {
      instituteId,
      signal,
    }
  )

  return courseDetailResponseSchema.parse(response.data).data
}

export async function getStudentBatches(
  instituteId: string,
  filters?: BatchFilterParams,
  signal?: AbortSignal
): Promise<BatchListItem[]> {
  const params: Record<string, string> = {}
  if (filters?.course_id) {
    params.course_id = filters.course_id
  }

  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/batches`,
    {
      params: Object.keys(params).length > 0 ? params : undefined,
      instituteId,
      signal,
    }
  )

  return batchListResponseSchema.parse(response.data).data.assignments
}

export async function getStudentBatchDetail(
  instituteId: string,
  batchId: string,
  signal?: AbortSignal
): Promise<BatchDetail> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/batches/${encodeURIComponent(batchId)}`,
    {
      instituteId,
      signal,
    }
  )

  return batchDetailResponseSchema.parse(response.data).data
}

export async function getStudentTimetables(
  instituteId: string,
  filters: ScheduleDateFilterParams,
  signal?: AbortSignal
): Promise<TimetableData> {
  const params: Record<string, string> = {
    from_date: filters.from_date,
    to_date: filters.to_date,
  }
  if (filters.course_id) {
    params.course_id = filters.course_id
  }
  if (filters.batch_id) {
    params.batch_id = filters.batch_id
  }

  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/timetables`,
    {
      params,
      instituteId,
      signal,
    }
  )

  return timetableResponseSchema.parse(response.data).data
}

export async function getStudentLectures(
  instituteId: string,
  filters: ScheduleDateFilterParams,
  signal?: AbortSignal
): Promise<LectureListData> {
  const params: Record<string, string> = {
    from_date: filters.from_date,
    to_date: filters.to_date,
  }
  if (filters.course_id) {
    params.course_id = filters.course_id
  }
  if (filters.batch_id) {
    params.batch_id = filters.batch_id
  }

  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/lectures`,
    {
      params,
      instituteId,
      signal,
    }
  )

  return lectureListResponseSchema.parse(response.data).data
}

export async function getStudentHolidays(
  instituteId: string,
  filters?: HolidayFilterParams,
  signal?: AbortSignal
): Promise<HolidayItem[]> {
  const params: Record<string, string> = {}
  if (filters?.from_date) {
    params.from_date = filters.from_date
  }
  if (filters?.to_date) {
    params.to_date = filters.to_date
  }
  if (filters?.course_id) {
    params.course_id = filters.course_id
  }

  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/holidays`,
    {
      params: Object.keys(params).length > 0 ? params : undefined,
      instituteId,
      signal,
    }
  )

  return holidayListResponseSchema.parse(response.data).data.holidays
}
