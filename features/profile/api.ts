import { http, HttpError } from "@/lib/http"
import {
  changePasswordResponseSchema,
  revokeSessionResponseSchema,
  studentIdCardResponseSchema,
  studentProfileResponseSchema,
  studentSessionsResponseSchema,
} from "@/features/profile/schema"
import type {
  StudentIdCardData,
  StudentProfileData,
  StudentSessionItem,
} from "@/features/profile/types"

export async function getStudentProfile(
  instituteId: string,
  signal?: AbortSignal
): Promise<StudentProfileData> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/profile`,
    {
      instituteId,
      signal,
    }
  )
  const parsed = studentProfileResponseSchema.parse(response.data).data
  if (parsed.institute.id !== instituteId) {
    throw new HttpError("Received profile data for a different institute.", {
      code: "INSTITUTE_CONTEXT_MISMATCH",
    })
  }
  return parsed
}

export async function getStudentIdCard(
  instituteId: string,
  signal?: AbortSignal
): Promise<StudentIdCardData> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/id-card`,
    {
      instituteId,
      signal,
    }
  )
  const parsed = studentIdCardResponseSchema.parse(response.data).data
  if (parsed.institute.id !== instituteId) {
    throw new HttpError("Received ID card data for a different institute.", {
      code: "INSTITUTE_CONTEXT_MISMATCH",
    })
  }
  return parsed
}

export async function changeStudentPassword(payload: {
  current_password: string
  new_password: string
}): Promise<boolean> {
  const response = await http.post("/auth/student/change-password", payload, {
    instituteScoped: false,
    // Prevent wrong current password (401 INVALID_CREDENTIALS) from triggering refresh rotation.
    skipAuthRefresh: true,
  })
  return changePasswordResponseSchema.parse(response.data).data.changed
}

export async function getStudentSessions(
  signal?: AbortSignal
): Promise<StudentSessionItem[]> {
  const response = await http.get("/auth/student/sessions", {
    instituteScoped: false,
    signal,
  })
  return studentSessionsResponseSchema.parse(response.data).data.sessions
}

export async function revokeStudentSession(sessionId: string): Promise<boolean> {
  const response = await http.delete(
    `/auth/student/sessions/${encodeURIComponent(sessionId)}`,
    {
      instituteScoped: false,
    }
  )
  return revokeSessionResponseSchema.parse(response.data).data.revoked
}
