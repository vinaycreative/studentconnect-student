import { http } from "@/lib/http"
import {
  academicMaterialDetailResponseSchema,
  academicMaterialListResponseSchema,
  signedAcademicFileResponseSchema,
} from "@/features/materials/schema"
import type {
  AcademicFileDownloadRequest,
  AcademicMaterial,
  AcademicMaterialListData,
  MaterialFilterParams,
  SignedAcademicFileData,
} from "@/features/materials/types"

export async function getStudentAcademicMaterials(
  instituteId: string,
  filters?: MaterialFilterParams,
  signal?: AbortSignal
): Promise<AcademicMaterialListData> {
  const params: Record<string, string | number> = {}
  if (filters?.course_id) {
    params.course_id = filters.course_id
  }
  if (filters?.subject_id) {
    params.subject_id = filters.subject_id
  }
  if (filters?.batch_id) {
    params.batch_id = filters.batch_id
  }
  if (filters?.resource_type) {
    params.resource_type = filters.resource_type
  }
  const trimmedSearch = filters?.search?.trim()
  if (trimmedSearch) {
    params.search = trimmedSearch.slice(0, 200)
  }
  if (typeof filters?.limit === "number") {
    params.limit = filters.limit
  }
  if (typeof filters?.offset === "number") {
    params.offset = filters.offset
  }

  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/academic-materials`,
    {
      params: Object.keys(params).length > 0 ? params : undefined,
      instituteId,
      signal,
    }
  )

  return academicMaterialListResponseSchema.parse(response.data).data
}

export async function getStudentAcademicMaterialDetail(
  instituteId: string,
  materialId: string,
  signal?: AbortSignal
): Promise<AcademicMaterial> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/academic-materials/${encodeURIComponent(materialId)}`,
    {
      instituteId,
      signal,
    }
  )

  return academicMaterialDetailResponseSchema.parse(response.data).data.material
}

export async function getSignedAcademicFileUrl(
  instituteId: string,
  request: AcademicFileDownloadRequest,
  signal?: AbortSignal
): Promise<SignedAcademicFileData> {
  const response = await http.get(
    `/student/institutes/${encodeURIComponent(instituteId)}/academic-files/${encodeURIComponent(request.fileId)}/download`,
    {
      params: {
        type: request.parentType,
        id: request.parentId,
      },
      instituteId,
      signal,
    }
  )

  return signedAcademicFileResponseSchema.parse(response.data).data
}
