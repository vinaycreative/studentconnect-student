export { StudentAuthProvider } from "@/features/auth/components/auth-provider"
export { AuthShell } from "@/features/auth/components/auth-shell"
export { PasswordField } from "@/features/auth/components/password-field"
export { LoginForm } from "@/features/auth/components/login-form"
export { ActivateAccountForm } from "@/features/auth/components/activate-account-form"
export { ForgotPasswordForm } from "@/features/auth/components/forgot-password-form"
export { ResetPasswordForm } from "@/features/auth/components/reset-password-form"
export { ProtectedRoute } from "@/features/auth/components/protected-route"

export {
  useStudentAuth,
  useStudentMeQuery,
  useLoginMutation,
  useActivateAccountMutation,
  useForgotPasswordMutation,
  useResetPasswordMutation,
  useLogoutMutation,
} from "@/features/auth/hooks/use-student-auth"

export {
  bootstrapStudentSession,
  type BootstrapSessionResult,
  ensureHttpClientsConfigured,
  performStudentLogout,
  refreshAccessToken,
  resetStudentClientState,
} from "@/features/auth/session-manager"

export {
  mapStudentAuthError,
  getSessionNoticeMessage,
  getSafeNextPath,
  isSessionTerminationCode,
} from "@/features/auth/errors"

export type {
  StudentAuthStatus,
  SessionEndReason,
  StudentAccountSummary,
  StudentMeData,
  StudentMeMembership,
  StudentSessionMeta,
} from "@/features/auth/types"
