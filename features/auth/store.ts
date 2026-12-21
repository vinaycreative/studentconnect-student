"use client"

import { create } from "zustand"

import type {
  SessionEndReason,
  StudentAccountSummary,
  StudentAuthStatus,
  StudentSessionMeta,
} from "@/features/auth/types"

const SESSION_HINT_KEY = "sc_student_has_session"

export function readSessionHint(): boolean {
  if (typeof window === "undefined") {
    return false
  }
  try {
    return window.localStorage.getItem(SESSION_HINT_KEY) === "1"
  } catch {
    return false
  }
}

export function writeSessionHint(hasSession: boolean): void {
  if (typeof window === "undefined") {
    return
  }
  try {
    if (hasSession) {
      window.localStorage.setItem(SESSION_HINT_KEY, "1")
    } else {
      window.localStorage.removeItem(SESSION_HINT_KEY)
    }
  } catch {
    // Ignore storage failures (e.g., private browsing restrictions)
  }
}

/**
 * Decodes the `sub` claim from a verified-source access JWT purely for UI/cache
 * key scoping when restoring a session via cookie refresh (where `/refresh`
 * omits the `account` object). Never used for authorization decisions.
 */
export function decodeJwtSubject(token: string): string | null {
  try {
    const parts = token.split(".")
    if (parts.length !== 3 || !parts[1]) {
      return null
    }
    const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/")
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=")
    const decoded = JSON.parse(atob(padded)) as { sub?: unknown }
    return typeof decoded.sub === "string" && decoded.sub.length > 0
      ? decoded.sub
      : null
  } catch {
    return null
  }
}

type StudentAuthState = {
  /** In-memory student access JWT only. Never persisted to web storage. */
  accessToken: string | null
  authId: string | null
  account: StudentAccountSummary | null
  session: StudentSessionMeta | null
  status: StudentAuthStatus
  sessionEndReason: SessionEndReason
  hasBootstrapped: boolean
  setAuthenticatedSession: (payload: {
    accessToken: string
    authId?: string | null
    account?: StudentAccountSummary | null
    session: StudentSessionMeta
  }) => void
  setAuthId: (authId: string) => void
  setStatus: (status: StudentAuthStatus) => void
  setSessionEndReason: (reason: SessionEndReason) => void
  markBootstrapped: () => void
  clearSession: (reason?: SessionEndReason) => void
}

export const useStudentAuthStore = create<StudentAuthState>((set) => ({
  accessToken: null,
  authId: null,
  account: null,
  session: null,
  status: "initializing",
  sessionEndReason: null,
  hasBootstrapped: false,

  setAuthenticatedSession: ({ accessToken, authId, account, session }) => {
    const resolvedAuthId =
      authId ?? account?.id ?? decodeJwtSubject(accessToken) ?? null
    writeSessionHint(true)
    set((state) => ({
      accessToken,
      authId: resolvedAuthId ?? state.authId,
      account: account === undefined ? state.account : account,
      session,
      status: "authenticated",
      sessionEndReason: null,
      hasBootstrapped: true,
    }))
  },

  setAuthId: (authId) => set({ authId }),

  setStatus: (status) => set({ status }),

  setSessionEndReason: (reason) => set({ sessionEndReason: reason }),

  markBootstrapped: () => set({ hasBootstrapped: true }),

  clearSession: (reason = null) => {
    writeSessionHint(false)
    set({
      accessToken: null,
      authId: null,
      account: null,
      session: null,
      status: "unauthenticated",
      sessionEndReason: reason,
      hasBootstrapped: true,
    })
  },
}))
