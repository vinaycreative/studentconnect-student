import { Badge } from "@/components/ui/badge"
import type {
  ExamAvailabilityStatus,
  ExaminationType,
} from "@/features/exams/types"
import {
  getExamAvailabilityMeta,
  getExaminationTypeBadgeMeta,
  getParticipationStatusMeta,
} from "@/features/exams/utils"
import { cn } from "@/lib/utils"

export function ExamTypeBadge({
  examinationType,
  verbose = false,
  className,
}: {
  examinationType: ExaminationType
  verbose?: boolean
  className?: string
}) {
  const meta = getExaminationTypeBadgeMeta(examinationType, { verbose })
  return (
    <Badge
      variant={meta.isOnline ? "default" : "secondary"}
      className={cn(
        "rounded-md px-2.5 py-1 text-xs font-semibold",
        meta.isOnline
          ? "bg-primary-soft text-primary-soft-foreground"
          : "bg-secondary text-secondary-foreground",
        className
      )}
    >
      {meta.label}
    </Badge>
  )
}

export function ExamAvailabilityBadge({
  status,
  className,
}: {
  status: ExamAvailabilityStatus
  className?: string
}) {
  const meta = getExamAvailabilityMeta(status)
  return (
    <Badge
      variant={meta.variant}
      className={cn("rounded-md px-2.5 py-1 text-xs font-semibold", className)}
    >
      {meta.label}
    </Badge>
  )
}

export function ExamParticipationBadge({
  status,
  className,
}: {
  status: string
  className?: string
}) {
  const meta = getParticipationStatusMeta(status)
  return (
    <Badge
      variant={meta.variant}
      className={cn("rounded-md px-2 py-0.5 text-[11px] font-medium", className)}
    >
      {meta.label}
    </Badge>
  )
}
