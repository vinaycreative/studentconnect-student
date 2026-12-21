import { z } from "zod"

export const academicMaterialResourceTypeSchema = z.enum([
  "document",
  "image",
  "external_link",
  "video_link",
])

export const academicFileParentTypeSchema = z.enum([
  "material",
  "assignment",
  "submission",
])

export const academicFileSummarySchema = z.object({
  id: z.string().uuid(),
  file_name: z.string(),
  mime_type: z.string(),
  size_bytes: z.number().int().nonnegative(),
})

export const materialCourseRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
})

export const materialSubjectRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string().nullable(),
  name: z.string(),
})

export const materialBatchRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  course_id: z.string().uuid(),
  branch_id: z.string().uuid(),
})

export const materialBranchRefSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
})

export const materialAuthorSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  photo_url: z.string().nullable().optional(),
})

export const academicMaterialSchema = z.object({
  id: z.string().uuid(),
  title: z.string(),
  description: z.string().nullable(),
  resource_type: academicMaterialResourceTypeSchema,
  published_at: z.string(),
  courses: z.array(materialCourseRefSchema).default([]),
  subject: materialSubjectRefSchema.nullable(),
  batches: z.array(materialBatchRefSchema).default([]),
  branches: z.array(materialBranchRefSchema).default([]),
  author: materialAuthorSchema.nullable(),
  attachments: z.array(academicFileSummarySchema).default([]),
  resource_url: z.string().nullable(),
})

export const academicMaterialPaginationSchema = z.object({
  total: z.number().int().nonnegative(),
  limit: z.number().int().positive(),
  offset: z.number().int().nonnegative(),
})

export const academicMaterialListDataSchema = z.object({
  materials: z.array(academicMaterialSchema),
  pagination: academicMaterialPaginationSchema,
})

export const academicMaterialListResponseSchema = z.object({
  data: academicMaterialListDataSchema,
})

export const academicMaterialDetailResponseSchema = z.object({
  data: z.object({
    material: academicMaterialSchema,
  }),
})

export const signedAcademicFileDataSchema = z.object({
  url: z.string().url(),
  expires_in_seconds: z.number().int().positive(),
})

export const signedAcademicFileResponseSchema = z.object({
  data: signedAcademicFileDataSchema,
})
