"use client"

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import type { AcademicMaterialPagination } from "@/features/materials/types"

export function MaterialPaginationBar({
  pagination,
  itemCount,
  isFetching = false,
  onPageChange,
}: {
  pagination: AcademicMaterialPagination
  itemCount: number
  isFetching?: boolean
  onPageChange: (nextOffset: number) => void
}) {
  const { total, limit, offset } = pagination
  if (total <= limit && offset === 0) {
    return null
  }

  const startItem = total === 0 ? 0 : offset + 1
  const endItem = Math.min(total, offset + itemCount)
  const hasPrev = offset > 0
  const hasNext = offset + limit < total

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
      <span className="tabular-nums">
        Showing{" "}
        <strong className="font-semibold text-foreground">{startItem}</strong>–
        <strong className="font-semibold text-foreground">{endItem}</strong> of{" "}
        <strong className="font-semibold text-foreground">{total}</strong>
      </span>
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!hasPrev || isFetching}
          onClick={() => onPageChange(Math.max(0, offset - limit))}
          className="min-h-9"
        >
          <ChevronLeftIcon className="size-3.5" aria-hidden="true" />
          <span>Previous</span>
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!hasNext || isFetching}
          onClick={() => onPageChange(offset + limit)}
          className="min-h-9"
        >
          <span>Next</span>
          <ChevronRightIcon className="size-3.5" aria-hidden="true" />
        </Button>
      </div>
    </div>
  )
}
