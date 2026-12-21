import type { LucideIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { cn } from "@/lib/utils"

type ModulePlaceholderProps = {
  icon: LucideIcon
  title: string
  description: string
  badgeLabel?: string
  note?: string
  tone?: "primary" | "info" | "purple" | "teal"
  children?: React.ReactNode
}

const TONE_STYLES = {
  primary: "bg-primary-soft text-primary",
  info: "bg-info-soft text-info-soft-foreground",
  purple: "bg-purple-soft text-purple-soft-foreground",
  teal: "bg-teal-soft text-teal-soft-foreground",
} as const

export function ModulePlaceholder({
  icon: Icon,
  title,
  description,
  badgeLabel = "Coming soon",
  note,
  tone = "primary",
  children,
}: ModulePlaceholderProps) {
  return (
    <section aria-labelledby="module-placeholder-title" className="w-full">
      <Card>
        <CardHeader className="items-center py-8 text-center sm:py-10">
          <div
            className={cn(
              "mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl",
              TONE_STYLES[tone]
            )}
            aria-hidden="true"
          >
            <Icon className="size-6" />
          </div>
          <Badge variant="secondary" className="mx-auto mb-2">
            {badgeLabel}
          </Badge>
          <CardTitle
            id="module-placeholder-title"
            className="text-lg font-semibold tracking-tight text-foreground"
          >
            {title}
          </CardTitle>
          <CardDescription className="mx-auto max-w-md text-sm">
            {description}
          </CardDescription>
        </CardHeader>
        {note || children ? (
          <CardContent className="flex flex-col items-center gap-3 pb-8 text-center">
            {note ? (
              <p className="max-w-md text-xs text-muted-foreground">{note}</p>
            ) : null}
            {children}
          </CardContent>
        ) : null}
      </Card>
    </section>
  )
}
