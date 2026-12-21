import { http } from "@/lib/http"
import {
  studentInstituteContextResponseSchema,
  studentInstitutesResponseSchema,
} from "@/features/institutes/schema"
import type {
  StudentInstituteContext,
  StudentInstituteMembership,
} from "@/features/institutes/types"

export async function getStudentInstitutes(): Promise<
  StudentInstituteMembership[]
> {
  const response = await http.get("/student/institutes", {
    instituteScoped: false,
  })
  return studentInstitutesResponseSchema.parse(response.data).data.institutes
}

/**
 * Fetches authoritative institute context for the specified institute UUID.
 * Opts out of the HTTP interceptor's active-institute equality check so it can
 * validate a candidate membership *before* committing it as active.
 */
export async function getStudentInstituteContext(
  instituteId: string,
  signal?: AbortSignal
): Promise<StudentInstituteContext> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/context`,
    {
      instituteScoped: false,
      signal,
    }
  )
  return studentInstituteContextResponseSchema.parse(response.data).data
}
