"use client"

import { Badge } from "@/components/ui/badge"
import {
  getSubmissionModeMeta,
  getSubmissionStatusMeta,
} from "@/features/assignments/utils"
import type { AssignmentSubmissionMode } from "@/features/assignments/types"
import { cn } from "@/lib/utils"

export function AssignmentStatusBadge({
  status,
  isOverdue = false,
  isClosed = false,
  className,
}: {
  status: string
  isOverdue?: boolean
  isClosed?: boolean
  className?: string
}) {
  const meta = getSubmissionStatusMeta(status, { isOverdue, isClosed })
  return (
    <Badge
      variant={meta.variant}
      className={cn("px-2.5 py-1 text-[11px] font-semibold", className)}
    >
      {meta.label}
    </Badge>
  )
}

export function AssignmentModeBadge({
  mode,
  className,
}: {
  mode: AssignmentSubmissionMode
  className?: string
}) {
  const meta = getSubmissionModeMeta(mode)
  return (
    <Badge
      variant={meta.variant}
      className={cn("px-2.5 py-0.5 text-[11px]", className)}
    >
      {meta.label}
    </Badge>
  )
}
