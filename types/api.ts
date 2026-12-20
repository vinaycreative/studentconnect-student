export type ApiResponse<T> = {
  data: T
}

export type PaginationMeta = {
  total: number
  limit: number
  offset: number
}

export type PaginatedResponse<T> = {
  data: T
  pagination: PaginationMeta
}

export type ApiErrorPayload = {
  error: {
    code: string
    message: string
  }
}
