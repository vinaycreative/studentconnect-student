import { http } from "@/lib/http"
import {
  changePasswordResponseSchema,
  revokeSessionResponseSchema,
  studentSessionsResponseSchema,
} from "@/features/profile/schema"
import type { StudentSessionItem } from "@/features/profile/types"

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
