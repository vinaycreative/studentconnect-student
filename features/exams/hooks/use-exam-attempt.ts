"use client"

import * as React from "react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import {
  getCompetitiveAttempt,
  saveCompetitiveAttemptAnswer,
  startOrResumeCompetitiveAttempt,
  submitCompetitiveAttempt,
} from "@/features/exams/api"
import {
  areOptionSetsEqual,
  computeRemainingSeconds,
  isAttemptActive,
  isAttemptFinalized,
  isMultipleChoiceQuestion,
  mapAttemptError,
  type MappedAttemptError,
} from "@/features/exams/attempt-utils"
import { examsQueryKeys } from "@/features/exams/query-keys"
import { assertInstituteWritable } from "@/features/institutes/access"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import type {
  CompetitiveAttemptAnswer,
  CompetitiveAttemptPayload,
  CompetitiveAttemptQuestion,
  LocalQuestionDraft,
  QuestionSaveState,
  SaveExamAnswerRequest,
  SaveExamAnswerResponse,
  StartCompetitiveAttemptRequest,
} from "@/features/exams/types"

const ATTEMPT_CHANNEL_NAME = "studentconnect-exam-attempt-sync"

type AttemptBroadcastMessage = {
  type: "answer_saved" | "attempt_submitted"
  instituteId: string
  examId: string
  attemptId: string
  questionId?: string
  version?: number
}

export function useStartOrResumeAttemptMutation(
  instituteId: string | null | undefined,
  examId: string
) {
  const queryClient = useQueryClient()
  const { authId } = useStudentAuth()
  const { context, activeInstituteId, isTransitioning, refetch } =
    useActiveInstituteContext()

  return useMutation({
    mutationFn: async (input?: StartCompetitiveAttemptRequest) => {
      assertInstituteWritable(context, activeInstituteId, isTransitioning)
      if (!instituteId) {
        throw new Error("Active institute is required to start an attempt.")
      }
      if (instituteId !== activeInstituteId) {
        throw new Error("Active institute changed. Please try again.")
      }
      return startOrResumeCompetitiveAttempt(instituteId, examId, input)
    },
    onSuccess: (payload) => {
      if (!instituteId) {
        return
      }
      queryClient.setQueryData(
        examsQueryKeys.attempt(authId, instituteId, examId, payload.attempt.id),
        payload
      )
      void queryClient.invalidateQueries({
        queryKey: examsQueryKeys.detail(authId, instituteId, examId),
      })
    },
    onError: (error) => {
      if (mapAttemptError(error).code === "SUBSCRIPTION_READ_ONLY") {
        void refetch()
      }
    },
  })
}

export function useCompetitiveAttemptQuery(
  instituteId: string | null | undefined,
  examId: string | null | undefined,
  attemptId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && examId && attemptId
        ? examsQueryKeys.attempt(authId, instituteId, examId, attemptId)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "exams",
            "attempt",
            examId ?? "none",
            attemptId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getCompetitiveAttempt(instituteId!, examId!, attemptId!, signal),
    enabled:
      isAuthenticated &&
      Boolean(instituteId) &&
      Boolean(examId) &&
      Boolean(attemptId) &&
      enabled,
    staleTime: 0,
    gcTime: 60_000,
    refetchOnWindowFocus: false,
    retry: 1,
  })
}

type QuestionControllerState = {
  selectedOptionIds: string[]
  markedForReview: boolean
  isAnswered: boolean
  saveState: QuestionSaveState
  version: number
}

const DEFAULT_SAVE_STATE: QuestionSaveState = {
  phase: "idle",
  savedAt: null,
  errorMessage: null,
  versionConflict: false,
}

export type AttemptControllerAdapter = {
  /** Cache key for this attempt; isolates practice and competitive caches. */
  attemptQueryKey: readonly unknown[]
  /** Broadcast channel name to keep competitive and practice events isolated. */
  channelName?: string
  /** Optional explicit flag for untimed attempts (no countdown/auto-expiry). */
  isUntimed?: boolean
  /** Answer persistence implementation (defaults to competitive exam API). */
  saveAnswer: (
    questionId: string,
    input: SaveExamAnswerRequest
  ) => Promise<SaveExamAnswerResponse>
  /** Submission implementation (defaults to competitive exam API). */
  submitAttempt: () => Promise<CompetitiveAttemptPayload>
  /** Error mapper for lifecycle and concurrency codes. */
  mapError?: (error: unknown) => MappedAttemptError
  /** Optional cache invalidation hook executed after successful submission. */
  onAfterSubmit?: () => void
}

export function useExamAttemptController({
  instituteId,
  examId,
  attemptId,
  payload,
  onSyncAuthoritative,
  adapter,
}: {
  instituteId: string
  examId: string
  attemptId: string
  payload: CompetitiveAttemptPayload | undefined
  onSyncAuthoritative: () => Promise<CompetitiveAttemptPayload | undefined>
  adapter?: AttemptControllerAdapter
}) {
  const queryClient = useQueryClient()
  const { authId } = useStudentAuth()
  const { isWritable, refetch: refetchInstituteContext } =
    useActiveInstituteContext()
  const defaultQueryKey = React.useMemo(
    () => examsQueryKeys.attempt(authId, instituteId, examId, attemptId),
    [authId, instituteId, examId, attemptId]
  )
  const attemptQueryKey = adapter?.attemptQueryKey ?? defaultQueryKey
  const channelName = adapter?.channelName ?? ATTEMPT_CHANNEL_NAME
  const resolveError = adapter?.mapError ?? mapAttemptError
  const isTimed =
    !adapter?.isUntimed && Boolean(payload?.attempt.deadline_at)

  const [currentIndex, setCurrentIndex] = React.useState(0)
  const [drafts, setDrafts] = React.useState<Record<string, LocalQuestionDraft>>({})
  const [saveStates, setSaveStates] = React.useState<Record<string, QuestionSaveState>>({})
  const [nowMs, setNowMs] = React.useState(() => Date.now())
  const [isOnline, setIsOnline] = React.useState(() =>
    typeof navigator === "undefined" ? true : navigator.onLine
  )
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [isReconcilingExpiry, setIsReconcilingExpiry] = React.useState(false)
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [bannerMessage, setBannerMessage] = React.useState<{
    tone: "warning" | "error" | "info"
    text: string
  } | null>(null)

  const latestPayloadRef = React.useRef<CompetitiveAttemptPayload | undefined>(payload)
  const draftsRef = React.useRef<Record<string, LocalQuestionDraft>>(drafts)
  const inFlightByQuestionRef = React.useRef<Map<string, Promise<boolean>>>(new Map())
  const queuedByQuestionRef = React.useRef<Set<string>>(new Set())
  const mutationEpochByQuestionRef = React.useRef<Map<string, number>>(new Map())
  const expiryTriggeredForAttemptRef = React.useRef<string | null>(null)
  const submittingLockRef = React.useRef(false)
  const channelRef = React.useRef<BroadcastChannel | null>(null)
  const mountedRef = React.useRef(true)
  const isWritableRef = React.useRef(isWritable)

  React.useEffect(() => {
    isWritableRef.current = isWritable
  }, [isWritable])

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  React.useEffect(() => {
    latestPayloadRef.current = payload
  }, [payload])

  React.useEffect(() => {
    draftsRef.current = drafts
  }, [drafts])

  // BroadcastChannel for lightweight cross-tab coordination (no sensitive content!)
  React.useEffect(() => {
    if (typeof BroadcastChannel === "undefined") {
      return
    }
    const channel = new BroadcastChannel(channelName)
    channelRef.current = channel

    channel.onmessage = (event: MessageEvent<AttemptBroadcastMessage>) => {
      const message = event.data
      if (
        !message ||
        message.instituteId !== instituteId ||
        message.examId !== examId ||
        message.attemptId !== attemptId
      ) {
        return
      }
      if (message.type === "attempt_submitted") {
        setBannerMessage({
          tone: "info",
          text: "This examination attempt was submitted in another tab. Syncing final status...",
        })
        void onSyncAuthoritative()
      } else if (message.type === "answer_saved" && message.questionId) {
        // Reconcile metadata if this question has no unsaved local edit
        if (!draftsRef.current[message.questionId] && !inFlightByQuestionRef.current.has(message.questionId)) {
          void onSyncAuthoritative()
        }
      }
    }

    return () => {
      channel.close()
      channelRef.current = null
    }
  }, [channelName, instituteId, examId, attemptId, onSyncAuthoritative])

  const questions = React.useMemo(() => payload?.questions ?? [], [payload])
  const clampedIndex =
    questions.length > 0 ? Math.min(currentIndex, questions.length - 1) : 0
  const currentQuestion: CompetitiveAttemptQuestion | null =
    questions[clampedIndex] ?? null

  const active = payload ? isAttemptActive(payload.attempt) : false
  const finalized = payload ? isAttemptFinalized(payload.attempt) : false

  const remainingSeconds = React.useMemo(
    () => (isTimed ? computeRemainingSeconds(payload ?? null, nowMs) : 0),
    [isTimed, payload, nowMs]
  )

  const isLocked =
    !isWritable || !active || (isTimed && remainingSeconds <= 0) || isSubmitting || isReconcilingExpiry

  // Update server answer inside TanStack Query cache without wiping newer drafts
  const commitServerAnswerToCache = React.useCallback(
    (
      questionId: string,
      answer: CompetitiveAttemptAnswer
    ) => {
      queryClient.setQueryData<CompetitiveAttemptPayload>(
        attemptQueryKey,
        (current) => {
          if (!current) {
            return current
          }
          const updatedQuestions = current.questions.map((q) =>
            q.id === questionId ? { ...q, answer } : q
          )
          const answeredCount = updatedQuestions.filter(
            (q) => (q.answer?.selected_option_ids.length ?? 0) > 0
          ).length
          const markedCount = updatedQuestions.filter(
            (q) => Boolean(q.answer?.marked_for_review)
          ).length
          return {
            ...current,
            questions: updatedQuestions,
            attempt: {
              ...current.attempt,
              progress: {
                ...current.attempt.progress,
                answered_questions: answeredCount,
                marked_for_review: markedCount,
              },
            },
          }
        }
      )
    },
    [queryClient, attemptQueryKey]
  )

  const reconcileWithAuthoritativeAttempt = React.useCallback(async () => {
    const fresh = await onSyncAuthoritative()
    if (!fresh || !mountedRef.current) {
      return fresh
    }

    if (isAttemptFinalized(fresh.attempt)) {
      // Clear local editable drafts once finalized
      draftsRef.current = {}
      setDrafts({})
      setBannerMessage(null)
    }
    return fresh
  }, [onSyncAuthoritative])

  // Server-authoritative 1-second timer tick
  React.useEffect(() => {
    if (!payload || !active) {
      return
    }
    const interval = window.setInterval(() => {
      if (!mountedRef.current) {
        return
      }
      setNowMs(Date.now())
    }, 1_000)
    return () => window.clearInterval(interval)
  }, [payload, active])

  // Reconcile immediately when server deadline reaches zero (timed attempts only)
  React.useEffect(() => {
    if (!isTimed || !payload || !active || remainingSeconds > 0) {
      return
    }
    if (expiryTriggeredForAttemptRef.current === attemptId) {
      return
    }
    expiryTriggeredForAttemptRef.current = attemptId
    setIsReconcilingExpiry(true)

    const reconcile = async () => {
      try {
        const fresh = await reconcileWithAuthoritativeAttempt()
        // If backend clock is still slightly ahead of our estimate, allow retrying later
        if (fresh && isAttemptActive(fresh.attempt)) {
          expiryTriggeredForAttemptRef.current = null
        }
      } finally {
        if (mountedRef.current) {
          setIsReconcilingExpiry(false)
        }
      }
    }

    void reconcile()
  }, [isTimed, payload, active, remainingSeconds, attemptId, reconcileWithAuthoritativeAttempt])

  // Reconcile timing & status when tab regains visibility/focus
  React.useEffect(() => {
    if (!active) {
      return
    }
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === "hidden") {
        return
      }
      setNowMs(Date.now())
      if (inFlightByQuestionRef.current.size === 0) {
        void onSyncAuthoritative()
      }
    }
    document.addEventListener("visibilitychange", handleVisibilityOrFocus)
    window.addEventListener("focus", handleVisibilityOrFocus)
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus)
      window.removeEventListener("focus", handleVisibilityOrFocus)
    }
  }, [active, onSyncAuthoritative])

  // Serialized per-question save runner to prevent stale overlapping PUTs
  const persistQuestion = React.useCallback(
    async (questionId: string): Promise<boolean> => {
      if (!isWritable) {
        setSaveStates((prev) => ({
          ...prev,
          [questionId]: {
            phase: "failed",
            savedAt: prev[questionId]?.savedAt ?? null,
            errorMessage: "Your institute currently has read-only access. Answer changes cannot be saved.",
            versionConflict: false,
          },
        }))
        return false
      }
      const existing = inFlightByQuestionRef.current.get(questionId)
      if (existing) {
        queuedByQuestionRef.current.add(questionId)
        return existing
      }

      const run = async (): Promise<boolean> => {
        try {
          // Loop until no newer queued change exists for this question
          while (true) {
            queuedByQuestionRef.current.delete(questionId)
            const draft = draftsRef.current[questionId]
            const currentPayload = latestPayloadRef.current
            if (!draft || !currentPayload || !isAttemptActive(currentPayload.attempt)) {
              return true
            }

            const questionSnapshot = currentPayload.questions.find(
              (q) => q.id === questionId
            )
            if (!questionSnapshot) {
              return false
            }

            const serverAnswer = questionSnapshot.answer
            const expectedVersion = serverAnswer?.version ?? 0

            // Skip network write if local draft already matches authoritative server state
            if (
              areOptionSetsEqual(
                draft.selectedOptionIds,
                serverAnswer?.selected_option_ids ?? []
              ) &&
              draft.markedForReview === (serverAnswer?.marked_for_review ?? false)
            ) {
              setDrafts((prev) => {
                if (!(questionId in prev)) {
                  return prev
                }
                const next = { ...prev }
                delete next[questionId]
                draftsRef.current = next
                return next
              })
              setSaveStates((prev) => ({
                ...prev,
                [questionId]: serverAnswer
                  ? {
                      phase: "saved",
                      savedAt: serverAnswer.saved_at,
                      errorMessage: null,
                      versionConflict: false,
                    }
                  : DEFAULT_SAVE_STATE,
              }))
              return true
            }

            const requestEpoch = mutationEpochByQuestionRef.current.get(questionId) ?? 0
            setSaveStates((prev) => ({
              ...prev,
              [questionId]: {
                phase: "saving",
                savedAt: serverAnswer?.saved_at ?? null,
                errorMessage: null,
                versionConflict: false,
              },
            }))

            try {
              const savePayload: SaveExamAnswerRequest = {
                expected_version: expectedVersion,
                selected_option_ids: draft.selectedOptionIds,
                marked_for_review: draft.markedForReview,
              }
              const saved = adapter
                ? await adapter.saveAnswer(questionId, savePayload)
                : await saveCompetitiveAttemptAnswer(
                    instituteId,
                    examId,
                    attemptId,
                    questionId,
                    savePayload
                  )

              if (!mountedRef.current) {
                return true
              }

              commitServerAnswerToCache(questionId, {
                selected_option_ids: saved.selected_option_ids,
                marked_for_review: saved.marked_for_review,
                version: saved.version,
                saved_at: saved.saved_at,
              })

              // Update latestPayloadRef synchronously for any immediate queued iteration
              if (latestPayloadRef.current) {
                latestPayloadRef.current = {
                  ...latestPayloadRef.current,
                  questions: latestPayloadRef.current.questions.map((q) =>
                    q.id === questionId
                      ? {
                          ...q,
                          answer: {
                            selected_option_ids: saved.selected_option_ids,
                            marked_for_review: saved.marked_for_review,
                            version: saved.version,
                            saved_at: saved.saved_at,
                          },
                        }
                      : q
                  ),
                }
              }

              channelRef.current?.postMessage({
                type: "answer_saved",
                instituteId,
                examId,
                attemptId,
                questionId,
                version: saved.version,
              } satisfies AttemptBroadcastMessage)

              const latestEpoch =
                mutationEpochByQuestionRef.current.get(questionId) ?? 0

              if (latestEpoch === requestEpoch && !queuedByQuestionRef.current.has(questionId)) {
                setDrafts((prev) => {
                  const next = { ...prev }
                  delete next[questionId]
                  draftsRef.current = next
                  return next
                })
                setSaveStates((prev) => ({
                  ...prev,
                  [questionId]: {
                    phase: "saved",
                    savedAt: saved.saved_at,
                    errorMessage: null,
                    versionConflict: false,
                  },
                }))
                return true
              }

              // Newer edit happened while request was in flight; continue loop with new version!
              continue
            } catch (error) {
              if (!mountedRef.current) {
                return false
              }
              const mapped = resolveError(error)

              if (mapped.code === "SUBSCRIPTION_READ_ONLY") {
                void refetchInstituteContext()
              }

              if (mapped.attemptExpired || mapped.attemptNotActive) {
                setBannerMessage({
                  tone: "warning",
                  text: mapped.message,
                })
                void reconcileWithAuthoritativeAttempt()
                return false
              }

              if (mapped.versionConflict) {
                setBannerMessage({
                  tone: "warning",
                  text: mapped.message,
                })
                // Fetch authoritative server state; drop stale conflicting draft only after sync
                const fresh = await reconcileWithAuthoritativeAttempt()
                if (fresh && mountedRef.current) {
                  setDrafts((prev) => {
                    const next = { ...prev }
                    delete next[questionId]
                    draftsRef.current = next
                    return next
                  })
                  const freshAnswer = fresh.questions.find(
                    (q) => q.id === questionId
                  )?.answer
                  setSaveStates((prev) => ({
                    ...prev,
                    [questionId]: {
                      phase: "conflict",
                      savedAt: freshAnswer?.saved_at ?? null,
                      errorMessage:
                        "Updated from another session. Please verify your selection.",
                      versionConflict: true,
                    },
                  }))
                }
                return false
              }

              // Recoverable failure: preserve local draft so user can retry safely
              setSaveStates((prev) => ({
                ...prev,
                [questionId]: {
                  phase: "failed",
                  savedAt: serverAnswer?.saved_at ?? null,
                  errorMessage: mapped.message,
                  versionConflict: false,
                },
              }))
              return false
            }
          }
        } finally {
          inFlightByQuestionRef.current.delete(questionId)
        }
      }

      const promise = run()
      inFlightByQuestionRef.current.set(questionId, promise)
      return promise
    },
    [
      adapter,
      instituteId,
      examId,
      attemptId,
      isWritable,
      resolveError,
      refetchInstituteContext,
      commitServerAnswerToCache,
      reconcileWithAuthoritativeAttempt,
    ]
  )

  const retryFailedSaves = React.useCallback(async () => {
    const draftIds = Object.keys(draftsRef.current)
    if (draftIds.length === 0) {
      return true
    }
    const results = await Promise.all(draftIds.map((id) => persistQuestion(id)))
    return results.every(Boolean)
  }, [persistQuestion])

  // Online / offline listeners + automatic safe retry on reconnect
  React.useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true)
      setBannerMessage(null)
      void onSyncAuthoritative().then(() => {
        if (Object.keys(draftsRef.current).length > 0) {
          void retryFailedSaves()
        }
      })
    }
    const handleOffline = () => {
      setIsOnline(false)
      setBannerMessage({
        tone: "warning",
        text: "You are offline. Selections are kept on this page and will retry when your connection returns.",
      })
    }
    window.addEventListener("online", handleOnline)
    window.addEventListener("offline", handleOffline)
    return () => {
      window.removeEventListener("online", handleOnline)
      window.removeEventListener("offline", handleOffline)
    }
  }, [onSyncAuthoritative, retryFailedSaves])

  const getQuestionState = React.useCallback(
    (question: CompetitiveAttemptQuestion): QuestionControllerState => {
      const draft = drafts[question.id]
      const serverAnswer = question.answer
      const selectedOptionIds =
        draft?.selectedOptionIds ?? serverAnswer?.selected_option_ids ?? []
      const markedForReview =
        draft?.markedForReview ?? serverAnswer?.marked_for_review ?? false
      const explicitSaveState = saveStates[question.id]
      const saveState: QuestionSaveState =
        explicitSaveState ??
        (serverAnswer
          ? {
              phase: "saved",
              savedAt: serverAnswer.saved_at,
              errorMessage: null,
              versionConflict: false,
            }
          : DEFAULT_SAVE_STATE)

      return {
        selectedOptionIds,
        markedForReview,
        isAnswered: selectedOptionIds.length > 0,
        saveState,
        version: serverAnswer?.version ?? 0,
      }
    },
    [drafts, saveStates]
  )

  const updateQuestionDraft = React.useCallback(
    (
      question: CompetitiveAttemptQuestion,
      updater: (current: {
        selectedOptionIds: string[]
        markedForReview: boolean
      }) => {
        selectedOptionIds: string[]
        markedForReview: boolean
      }
    ) => {
      if (isLocked) {
        return
      }
      const existingDraft = draftsRef.current[question.id]
      const serverAnswer = question.answer
      const current = {
        selectedOptionIds:
          existingDraft?.selectedOptionIds ??
          serverAnswer?.selected_option_ids ??
          [],
        markedForReview:
          existingDraft?.markedForReview ??
          serverAnswer?.marked_for_review ??
          false,
      }
      const next = updater(current)
      const nextEpoch = (mutationEpochByQuestionRef.current.get(question.id) ?? 0) + 1
      mutationEpochByQuestionRef.current.set(question.id, nextEpoch)

      const updatedDraft: LocalQuestionDraft = {
        selectedOptionIds: next.selectedOptionIds,
        markedForReview: next.markedForReview,
        baseVersion: serverAnswer?.version ?? 0,
      }
      draftsRef.current = {
        ...draftsRef.current,
        [question.id]: updatedDraft,
      }
      setDrafts(draftsRef.current)
      setSaveStates((prev) => ({
        ...prev,
        [question.id]: {
          phase: "saving",
          savedAt: serverAnswer?.saved_at ?? null,
          errorMessage: null,
          versionConflict: false,
        },
      }))

      void persistQuestion(question.id)
    },
    [isLocked, persistQuestion]
  )

  const selectOption = React.useCallback(
    (question: CompetitiveAttemptQuestion, optionId: string) => {
      const isMulti = isMultipleChoiceQuestion(question.type)
      updateQuestionDraft(question, (current) => {
        if (isMulti) {
          const exists = current.selectedOptionIds.includes(optionId)
          const selectedOptionIds = exists
            ? current.selectedOptionIds.filter((id) => id !== optionId)
            : [...current.selectedOptionIds, optionId].slice(0, 10)
          return { ...current, selectedOptionIds }
        }
        return { ...current, selectedOptionIds: [optionId] }
      })
    },
    [updateQuestionDraft]
  )

  const clearAnswer = React.useCallback(
    (question: CompetitiveAttemptQuestion) => {
      updateQuestionDraft(question, (current) => ({
        ...current,
        selectedOptionIds: [],
      }))
    },
    [updateQuestionDraft]
  )

  const toggleMarkForReview = React.useCallback(
    (question: CompetitiveAttemptQuestion) => {
      updateQuestionDraft(question, (current) => ({
        ...current,
        markedForReview: !current.markedForReview,
      }))
    },
    [updateQuestionDraft]
  )

  const retryQuestionSave = React.useCallback(
    (questionId: string) => {
      void persistQuestion(questionId)
    },
    [persistQuestion]
  )

  // Summary counts derived from current displayed state (server confirmed + active draft)
  const summary = React.useMemo(() => {
    let answered = 0
    let markedForReview = 0
    let failedSaves = 0
    let pendingSaves = 0

    for (const q of questions) {
      const state = getQuestionState(q)
      if (state.isAnswered) {
        answered += 1
      }
      if (state.markedForReview) {
        markedForReview += 1
      }
      if (state.saveState.phase === "failed") {
        failedSaves += 1
      } else if (
        state.saveState.phase === "saving" ||
        state.saveState.phase === "dirty"
      ) {
        pendingSaves += 1
      }
    }

    const total = questions.length
    return {
      total,
      answered,
      unanswered: Math.max(0, total - answered),
      markedForReview,
      failedSaves,
      pendingSaves,
      hasUnsavedChanges: failedSaves > 0 || pendingSaves > 0 || Object.keys(drafts).length > 0,
    }
  }, [questions, getQuestionState, drafts])

  // Warn before accidental tab close/reload if unsaved changes exist during an active attempt
  React.useEffect(() => {
    if (!active || !summary.hasUnsavedChanges) {
      return
    }
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = ""
    }
    window.addEventListener("beforeunload", handleBeforeUnload)
    return () => window.removeEventListener("beforeunload", handleBeforeUnload)
  }, [active, summary.hasUnsavedChanges])

  const submitAttempt = React.useCallback(async (): Promise<boolean> => {
    if (!isWritableRef.current) {
      setSubmitError("Some activities are temporarily unavailable. Please contact your institute for assistance.")
      return false
    }
    if (submittingLockRef.current) {
      return false
    }
    submittingLockRef.current = true
    setIsSubmitting(true)
    setSubmitError(null)

    try {
      // Wait for any in-flight answer saves and attempt to flush pending drafts first
      const draftIds = Object.keys(draftsRef.current)
      if (draftIds.length > 0) {
        await Promise.all(draftIds.map((id) => persistQuestion(id)))
      }
      if (inFlightByQuestionRef.current.size > 0) {
        await Promise.all([...inFlightByQuestionRef.current.values()])
      }

      if (!isWritableRef.current) {
        setSubmitError("Some activities are temporarily unavailable. Please contact your institute for assistance.")
        return false
      }

      const finalizedPayload = adapter
        ? await adapter.submitAttempt()
        : await submitCompetitiveAttempt(instituteId, examId, attemptId)

      queryClient.setQueryData(attemptQueryKey, finalizedPayload)
      latestPayloadRef.current = finalizedPayload
      draftsRef.current = {}
      setDrafts({})
      setBannerMessage(null)

      channelRef.current?.postMessage({
        type: "attempt_submitted",
        instituteId,
        examId,
        attemptId,
      } satisfies AttemptBroadcastMessage)

      if (adapter?.onAfterSubmit) {
        adapter.onAfterSubmit()
      } else {
        void queryClient.invalidateQueries({
          queryKey: examsQueryKeys.detail(authId, instituteId, examId),
        })
        void queryClient.invalidateQueries({
          queryKey: examsQueryKeys.root(authId, instituteId),
          predicate: (query) =>
            Array.isArray(query.queryKey) && query.queryKey[5] === "list",
        })
      }

      return true
    } catch (error) {
      // Reconcile authoritative state in case the submission succeeded on server
      // before the response dropped or the attempt already expired.
      const reconciled = await reconcileWithAuthoritativeAttempt()
      if (reconciled && isAttemptFinalized(reconciled.attempt)) {
        return true
      }

      const mapped = resolveError(error)
      if (mapped.code === "SUBSCRIPTION_READ_ONLY") {
        void refetchInstituteContext()
      }
      setSubmitError(mapped.message)
      return false
    } finally {
      submittingLockRef.current = false
      if (mountedRef.current) {
        setIsSubmitting(false)
      }
    }
  }, [
    adapter,
    instituteId,
    examId,
    attemptId,
    authId,
    resolveError,
    refetchInstituteContext,
    queryClient,
    attemptQueryKey,
    persistQuestion,
    reconcileWithAuthoritativeAttempt,
  ])

  const goToQuestion = React.useCallback(
    (index: number) => {
      if (questions.length === 0) {
        return
      }
      setCurrentIndex(Math.max(0, Math.min(index, questions.length - 1)))
    },
    [questions.length]
  )

  const goToPrevious = React.useCallback(() => {
    goToQuestion(clampedIndex - 1)
  }, [goToQuestion, clampedIndex])

  const goToNext = React.useCallback(() => {
    goToQuestion(clampedIndex + 1)
  }, [goToQuestion, clampedIndex])

  return {
    questions,
    currentIndex: clampedIndex,
    currentQuestion,
    active,
    finalized,
    isLocked,
    isOnline,
    isSubmitting,
    isReconcilingExpiry,
    submitError,
    setSubmitError,
    bannerMessage,
    setBannerMessage,
    remainingSeconds,
    nowMs,
    summary,
    getQuestionState,
    selectOption,
    clearAnswer,
    toggleMarkForReview,
    retryQuestionSave,
    retryFailedSaves,
    submitAttempt,
    goToQuestion,
    goToPrevious,
    goToNext,
  }
}
