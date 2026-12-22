import { http } from "@/lib/http"
import {
  academicPerformancePayloadSchema,
  coursePerformanceResponseSchema,
  subjectPerformanceResponseSchema,
  type AcademicPerformanceData,
  type AcademicPerformanceFilters,
  type CoursePerformanceData,
  type SubjectPerformanceData,
} from "@/features/progress/performance-schema"
import { z } from "zod"

const envelopeSchema = z.object({
  data: z.object({
    performance: academicPerformancePayloadSchema,
  }),
})

function buildQueryParams(filters?: AcademicPerformanceFilters) {
  const params: Record<string, string> = {}
  if (filters?.course_id) params.course_id = filters.course_id
  if (filters?.from_date) params.from_date = filters.from_date
  if (filters?.to_date) params.to_date = filters.to_date
  return Object.keys(params).length > 0 ? params : undefined
}

export async function getAcademicPerformance(
  instituteId: string,
  filters?: AcademicPerformanceFilters,
  signal?: AbortSignal
): Promise<AcademicPerformanceData> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/academic-performance`,
    {
      params: buildQueryParams(filters),
      instituteId,
      signal,
    }
  )
  return envelopeSchema.parse(response.data).data.performance
}

export async function getCoursePerformance(
  instituteId: string,
  courseId: string,
  filters?: Omit<AcademicPerformanceFilters, "course_id">,
  signal?: AbortSignal
): Promise<CoursePerformanceData> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/academic-performance/courses/${encodeURIComponent(courseId)}`,
    {
      params: buildQueryParams(filters),
      instituteId,
      signal,
    }
  )
  return coursePerformanceResponseSchema.parse(response.data).data
}

export async function getSubjectPerformance(
  instituteId: string,
  subjectId: string,
  filters?: AcademicPerformanceFilters,
  signal?: AbortSignal
): Promise<SubjectPerformanceData> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/academic-performance/subjects/${encodeURIComponent(subjectId)}`,
    {
      params: buildQueryParams(filters),
      instituteId,
      signal,
    }
  )
  return subjectPerformanceResponseSchema.parse(response.data).data
}
