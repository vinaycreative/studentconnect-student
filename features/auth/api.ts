import { http } from "@/lib/http"
import {
  activateResponseSchema,
  forgotPasswordResponseSchema,
  loginResponseSchema,
  logoutResponseSchema,
  refreshResponseSchema,
  resetPasswordResponseSchema,
  studentMeResponseSchema,
} from "@/features/auth/schema"
import type {
  LoginResponseData,
  RefreshResponseData,
  StudentMeData,
} from "@/features/auth/types"

export async function loginStudent(payload: {
  identifier: string
  password: string
}): Promise<LoginResponseData> {
  const response = await http.post("/auth/student/login", payload, {
    skipAuth: true,
    skipAuthRefresh: true,
    instituteScoped: false,
  })
  return loginResponseSchema.parse(response.data).data
}

/**
 * Rotates the student session using the HttpOnly `sc_student_refresh` cookie.
 * Sends an empty JSON object so the backend reads the ambient cookie and
 * enforces the exact `Origin` CSRF check.
 */
export async function refreshStudentSession(): Promise<RefreshResponseData> {
  const response = await http.post(
    "/auth/student/refresh",
    {},
    {
      skipAuth: true,
      skipAuthRefresh: true,
      instituteScoped: false,
    }
  )
  return refreshResponseSchema.parse(response.data).data
}

export async function logoutStudent(): Promise<void> {
  const response = await http.post(
    "/auth/student/logout",
    undefined,
    {
      skipAuthRefresh: true,
      instituteScoped: false,
    }
  )
  logoutResponseSchema.parse(response.data)
}

export async function getStudentMe(): Promise<StudentMeData> {
  const response = await http.get("/auth/student/me", {
    instituteScoped: false,
  })
  return studentMeResponseSchema.parse(response.data).data
}

export async function activateStudentAccount(payload: {
  token: string
  password: string
}): Promise<boolean> {
  const response = await http.post("/auth/student/activate", payload, {
    skipAuth: true,
    skipAuthRefresh: true,
    instituteScoped: false,
  })
  return activateResponseSchema.parse(response.data).data.activated
}

export async function requestStudentPasswordReset(payload: {
  email: string
}): Promise<boolean> {
  const response = await http.post("/auth/student/forgot-password", payload, {
    skipAuth: true,
    skipAuthRefresh: true,
    instituteScoped: false,
  })
  return forgotPasswordResponseSchema.parse(response.data).data.sent
}

export async function resetStudentPassword(payload: {
  token: string
  password: string
}): Promise<boolean> {
  const response = await http.post("/auth/student/reset-password", payload, {
    skipAuth: true,
    skipAuthRefresh: true,
    instituteScoped: false,
  })
  return resetPasswordResponseSchema.parse(response.data).data.reset
}
