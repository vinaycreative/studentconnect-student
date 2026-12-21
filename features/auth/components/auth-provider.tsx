"use client"

import * as React from "react"

import { ensureHttpClientsConfigured } from "@/features/auth/session-manager"

/**
 * Configures HTTP auth and institute interceptors once at the application root.
 * Session cookie refresh is deliberately triggered by route surfaces
 * (`ProtectedRoute` always checks; auth pages only check when a non-sensitive
 * session hint exists) to avoid burning the backend's 10 req / 15 min
 * `/refresh` rate limit on unauthenticated visits.
 */
export function StudentAuthProvider({
  children,
}: {
  children: React.ReactNode
}) {
  // Ensure interceptors are configured before any child query fires.
  ensureHttpClientsConfigured()

  React.useEffect(() => {
    ensureHttpClientsConfigured()
  }, [])

  return <>{children}</>
}
