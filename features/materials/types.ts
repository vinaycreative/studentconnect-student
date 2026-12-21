import type { z } from "zod"

import type {
  academicFileParentTypeSchema,
  academicFileSummarySchema,
  academicMaterialListDataSchema,
  academicMaterialPaginationSchema,
  academicMaterialResourceTypeSchema,
  academicMaterialSchema,
  materialAuthorSchema,
  materialBatchRefSchema,
  materialBranchRefSchema,
  materialCourseRefSchema,
  materialSubjectRefSchema,
  signedAcademicFileDataSchema,
} from "@/features/materials/schema"

export type AcademicMaterialResourceType = z.infer<
  typeof academicMaterialResourceTypeSchema
>
export type AcademicFileParentType = z.infer<
  typeof academicFileParentTypeSchema
>
export type AcademicFileSummary = z.infer<typeof academicFileSummarySchema>
export type MaterialCourseRef = z.infer<typeof materialCourseRefSchema>
export type MaterialSubjectRef = z.infer<typeof materialSubjectRefSchema>
export type MaterialBatchRef = z.infer<typeof materialBatchRefSchema>
export type MaterialBranchRef = z.infer<typeof materialBranchRefSchema>
export type MaterialAuthor = z.infer<typeof materialAuthorSchema>
export type AcademicMaterial = z.infer<typeof academicMaterialSchema>
export type AcademicMaterialPagination = z.infer<
  typeof academicMaterialPaginationSchema
>
export type AcademicMaterialListData = z.infer<
  typeof academicMaterialListDataSchema
>
export type SignedAcademicFileData = z.infer<
  typeof signedAcademicFileDataSchema
>

export type MaterialFilterParams = {
  course_id?: string
  subject_id?: string
  batch_id?: string
  resource_type?: AcademicMaterialResourceType
  search?: string
  limit?: number
  offset?: number
}

export type AcademicFileDownloadRequest = {
  fileId: string
  parentType: AcademicFileParentType
  parentId: string
}

export type CachedSignedFileUrl = {
  url: string
  expiresInSeconds: number
  fetchedAtMs: number
  expiresAtMs: number
}
