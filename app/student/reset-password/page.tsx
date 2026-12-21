import * as React from "react"
import { redirect } from "next/navigation"

type AliasProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

async function RedirectWithToken({ searchParams }: AliasProps) {
  const params = await searchParams
  const rawToken = params.token
  const token = Array.isArray(rawToken) ? rawToken[0] : rawToken
  const query = token ? `?token=${encodeURIComponent(token)}` : ""
  return redirect(`/reset-password${query}`)
}

/**
 * Alias matching backend default `STUDENT_PASSWORD_RESET_URL` (`/student/reset-password`).
 */
export default function StudentResetPasswordAliasPage({
  searchParams,
}: AliasProps) {
  return (
    <React.Suspense fallback={null}>
      <RedirectWithToken searchParams={searchParams} />
    </React.Suspense>
  )
}
