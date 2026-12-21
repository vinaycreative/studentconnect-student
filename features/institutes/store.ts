"use client"

import { create } from "zustand"

const LAST_INSTITUTE_KEY_PREFIX = "sc_student_last_institute:"

export function readLastInstitutePreference(authId: string | null): string | null {
  if (typeof window === "undefined" || !authId) {
    return null
  }
  try {
    return window.localStorage.getItem(`${LAST_INSTITUTE_KEY_PREFIX}${authId}`)
  } catch {
    return null
  }
}

export function writeLastInstitutePreference(
  authId: string | null,
  instituteId: string | null
): void {
  if (typeof window === "undefined" || !authId) {
    return
  }
  try {
    const key = `${LAST_INSTITUTE_KEY_PREFIX}${authId}`
    if (instituteId) {
      window.localStorage.setItem(key, instituteId)
    } else {
      window.localStorage.removeItem(key)
    }
  } catch {
    // Ignore storage failures
  }
}

type InstituteState = {
  /** Currently committed active institute UUID (validated against backend). */
  activeInstituteId: string | null
  /** True while switching/validating an institute context. */
  isTransitioning: boolean
  /** Monotonic guard counter incremented on every switch/reset to drop stale responses. */
  instituteEpoch: number
  /** Active AbortController cancelled on every switch/reset. */
  abortController: AbortController | null
  /** Prevents auto-selection loop when user explicitly chooses "Switch institute". */
  skipAutoSelectOnce: boolean
  beginTransition: () => { epoch: number; signal: AbortSignal }
  commitInstitute: (instituteId: string, epoch: number) => boolean
  abortTransition: (epoch: number) => void
  setSkipAutoSelectOnce: (skip: boolean) => void
  resetInstitute: () => void
}

export const useInstituteStore = create<InstituteState>((set, get) => ({
  activeInstituteId: null,
  isTransitioning: false,
  instituteEpoch: 0,
  abortController: null,
  skipAutoSelectOnce: false,

  beginTransition: () => {
    const current = get().abortController
    current?.abort("INSTITUTE_CONTEXT_CHANGED")
    const nextController = new AbortController()
    const nextEpoch = get().instituteEpoch + 1
    set({
      isTransitioning: true,
      instituteEpoch: nextEpoch,
      abortController: nextController,
    })
    return { epoch: nextEpoch, signal: nextController.signal }
  },

  commitInstitute: (instituteId, epoch) => {
    if (get().instituteEpoch !== epoch) {
      return false
    }
    set({
      activeInstituteId: instituteId,
      isTransitioning: false,
      skipAutoSelectOnce: false,
    })
    return true
  },

  abortTransition: (epoch) => {
    if (get().instituteEpoch !== epoch) {
      return
    }
    set({
      activeInstituteId: null,
      isTransitioning: false,
    })
  },

  setSkipAutoSelectOnce: (skip) => set({ skipAutoSelectOnce: skip }),

  resetInstitute: () => {
    const current = get().abortController
    current?.abort("INSTITUTE_CONTEXT_RESET")
    set((state) => ({
      activeInstituteId: null,
      isTransitioning: false,
      instituteEpoch: state.instituteEpoch + 1,
      abortController: null,
      skipAutoSelectOnce: false,
    }))
  },
}))
