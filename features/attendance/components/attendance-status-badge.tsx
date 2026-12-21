import {
  CalendarOffIcon,
  CheckCircle2Icon,
  Clock3Icon,
  FileCheck2Icon,
  MinusCircleIcon,
  XCircleIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import type { AttendanceStatus } from "@/features/attendance/types"
import { formatAttendanceStatus } from "@/features/attendance/utils"
import { cn } from "@/lib/utils"

const STATUS_ICONS = {
  present: CheckCircle2Icon,
  late: Clock3Icon,
  absent: XCircleIcon,
  excused: FileCheck2Icon,
} as const

export function AttendanceStatusBadge({
  status,
  className,
}: {
  status: AttendanceStatus
  className?: string
}) {
  const meta = formatAttendanceStatus(status)
  const Icon = STATUS_ICONS[status]

  return (
    <Badge
      variant={meta.badgeVariant}
      className={cn("px-2.5 py-1 text-xs", className)}
    >
      <Icon className="size-3" aria-hidden="true" />
      <span>{meta.label}</span>
    </Badge>
  )
}

export function DayStateBadge({
  state,
  className,
}: {
  state: "holiday" | "unrecorded" | "future"
  className?: string
}) {
  if (state === "holiday") {
    return (
      <Badge
        variant="default"
        className={cn("px-2.5 py-1 text-xs", className)}
      >
        <CalendarOffIcon className="size-3" aria-hidden="true" />
        <span>Holiday</span>
      </Badge>
    )
  }

  if (state === "future") {
    return (
      <Badge
        variant="outline"
        className={cn("px-2.5 py-1 text-xs text-muted-foreground", className)}
      >
        <Clock3Icon className="size-3" aria-hidden="true" />
        <span>Future date</span>
      </Badge>
    )
  }

  return (
    <Badge
      variant="secondary"
      className={cn("px-2.5 py-1 text-xs text-muted-foreground", className)}
    >
      <MinusCircleIcon className="size-3" aria-hidden="true" />
      <span>Unrecorded</span>
    </Badge>
  )
}
