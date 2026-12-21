"use client"

import * as React from "react"
import { useQuery } from "@tanstack/react-query"

import { isRequestCanceledError } from "@/lib/http"
import { useStudentAuth } from "@/features/auth/hooks/use-student-auth"
import {
  getSignedAcademicFileUrl,
  getStudentAcademicMaterialDetail,
  getStudentAcademicMaterials,
} from "@/features/materials/api"
import { materialsQueryKeys } from "@/features/materials/query-keys"
import type {
  AcademicFileDownloadRequest,
  CachedSignedFileUrl,
  MaterialFilterParams,
} from "@/features/materials/types"
import {
  buildFileAccessKey,
  isSignedUrlFresh,
  mapFileAccessError,
  triggerAuthorizedFileDownload,
} from "@/features/materials/utils"

const MATERIALS_STALE_TIME = 30_000

export function useStudentAcademicMaterials(
  instituteId: string | null | undefined,
  filters?: MaterialFilterParams,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey: instituteId
      ? materialsQueryKeys.list(authId, instituteId, filters)
      : [
          "student",
          "institute-scoped",
          authId ?? "anonymous",
          "none",
          "materials",
          "list",
        ],
    queryFn: ({ signal }) =>
      getStudentAcademicMaterials(instituteId!, filters, signal),
    enabled: isAuthenticated && Boolean(instituteId) && enabled,
    staleTime: MATERIALS_STALE_TIME,
    retry: 1,
  })
}

export function useStudentAcademicMaterialDetail(
  instituteId: string | null | undefined,
  materialId: string | null | undefined,
  enabled = true
) {
  const { isAuthenticated, authId } = useStudentAuth()

  return useQuery({
    queryKey:
      instituteId && materialId
        ? materialsQueryKeys.detail(authId, instituteId, materialId)
        : [
            "student",
            "institute-scoped",
            authId ?? "anonymous",
            instituteId ?? "none",
            "materials",
            "detail",
            materialId ?? "none",
          ],
    queryFn: ({ signal }) =>
      getStudentAcademicMaterialDetail(instituteId!, materialId!, signal),
    enabled:
      isAuthenticated && Boolean(instituteId) && Boolean(materialId) && enabled,
    staleTime: MATERIALS_STALE_TIME,
    retry: false,
  })
}

export type FileActionState = {
  isLoading: boolean
  error: { title: string; message: string; retryable: boolean } | null
}

/**
 * Ephemeral in-memory manager for authorized private academic file signed URLs.
 *
 * - Never persists signed URLs to localStorage, sessionStorage, Zustand, or TanStack Query.
 * - Immediately aborts in-flight requests and purges cached links whenever `instituteId`
 *   changes or the owning component unmounts.
 * - Automatically requests a fresh URL when expired (with a safety buffer before 60s expiry).
 */
export function useAcademicFileAccess(instituteId: string | null | undefined) {
  const cacheRef = React.useRef<Map<string, CachedSignedFileUrl>>(new Map())
  const activeInstituteRef = React.useRef<string | null>(instituteId ?? null)
  const controllersRef = React.useRef<Map<string, AbortController>>(new Map())

  const [actionStates, setActionStates] = React.useState<
    Record<string, FileActionState>
  >({})

  const clearAll = React.useCallback(() => {
    for (const controller of controllersRef.current.values()) {
      controller.abort()
    }
    controllersRef.current.clear()
    cacheRef.current.clear()
    setActionStates({})
  }, [])

  React.useEffect(() => {
    const nextInstituteId = instituteId ?? null
    if (activeInstituteRef.current !== nextInstituteId) {
      activeInstituteRef.current = nextInstituteId
      clearAll()
    }
  }, [instituteId, clearAll])

  React.useEffect(() => {
    const controllers = controllersRef.current
    const cache = cacheRef.current
    return () => {
      for (const controller of controllers.values()) {
        controller.abort()
      }
      controllers.clear()
      cache.clear()
    }
  }, [])

  const invalidateFile = React.useCallback(
    (request: AcademicFileDownloadRequest) => {
      const key = buildFileAccessKey(
        request.fileId,
        request.parentType,
        request.parentId
      )
      cacheRef.current.delete(key)
    },
    []
  )

  const getFreshSignedUrl = React.useCallback(
    async (
      request: AcademicFileDownloadRequest,
      options?: { forceRefresh?: boolean }
    ): Promise<CachedSignedFileUrl | null> => {
      const targetInstituteId = instituteId ?? null
      if (!targetInstituteId) {
        return null
      }

      const key = buildFileAccessKey(
        request.fileId,
        request.parentType,
        request.parentId
      )

      if (!options?.forceRefresh) {
        const cached = cacheRef.current.get(key)
        if (isSignedUrlFresh(cached)) {
          setActionStates((prev) => ({
            ...prev,
            [key]: { isLoading: false, error: null },
          }))
          return cached!
        }
      }

      controllersRef.current.get(key)?.abort()
      const controller = new AbortController()
      controllersRef.current.set(key, controller)

      setActionStates((prev) => ({
        ...prev,
        [key]: { isLoading: true, error: null },
      }))

      try {
        const data = await getSignedAcademicFileUrl(
          targetInstituteId,
          request,
          controller.signal
        )

        if (
          controller.signal.aborted ||
          activeInstituteRef.current !== targetInstituteId
        ) {
          return null
        }

        const fetchedAtMs = Date.now()
        const entry: CachedSignedFileUrl = {
          url: data.url,
          expiresInSeconds: data.expires_in_seconds,
          fetchedAtMs,
          expiresAtMs: fetchedAtMs + data.expires_in_seconds * 1000,
        }

        cacheRef.current.set(key, entry)
        setActionStates((prev) => ({
          ...prev,
          [key]: { isLoading: false, error: null },
        }))
        return entry
      } catch (error) {
        if (isRequestCanceledError(error)) {
          return null
        }
        if (activeInstituteRef.current !== targetInstituteId) {
          return null
        }
        cacheRef.current.delete(key)
        setActionStates((prev) => ({
          ...prev,
          [key]: { isLoading: false, error: mapFileAccessError(error) },
        }))
        return null
      } finally {
        if (controllersRef.current.get(key) === controller) {
          controllersRef.current.delete(key)
        }
      }
    },
    [instituteId]
  )

  const downloadFile = React.useCallback(
    async (
      request: AcademicFileDownloadRequest,
      fileName: string,
      options?: { forceRefresh?: boolean }
    ): Promise<boolean> => {
      const signed = await getFreshSignedUrl(request, options)
      if (!signed) {
        return false
      }
      triggerAuthorizedFileDownload(signed.url, fileName)
      return true
    },
    [getFreshSignedUrl]
  )

  const getFileState = React.useCallback(
    (request: AcademicFileDownloadRequest): FileActionState => {
      const key = buildFileAccessKey(
        request.fileId,
        request.parentType,
        request.parentId
      )
      return actionStates[key] ?? { isLoading: false, error: null }
    },
    [actionStates]
  )

  const clearFileError = React.useCallback(
    (request: AcademicFileDownloadRequest) => {
      const key = buildFileAccessKey(
        request.fileId,
        request.parentType,
        request.parentId
      )
      setActionStates((prev) => {
        if (!prev[key]) {
          return prev
        }
        return { ...prev, [key]: { isLoading: false, error: null } }
      })
    },
    []
  )

  return {
    getFreshSignedUrl,
    downloadFile,
    invalidateFile,
    getFileState,
    clearFileError,
    clearAll,
  }
}
