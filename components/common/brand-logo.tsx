import { GraduationCapIcon } from "lucide-react"

import { siteConfig } from "@/config/site"
import { cn } from "@/lib/utils"

type BrandLogoProps = {
  size?: "sm" | "md" | "lg"
  layout?: "horizontal" | "stacked"
  className?: string
}

const ICON_CONTAINER_STYLES = {
  sm: "size-9 rounded-xl",
  md: "size-11 rounded-2xl",
  lg: "size-14 rounded-2xl",
} as const

const ICON_STYLES = {
  sm: "size-5",
  md: "size-6",
  lg: "size-7",
} as const

const TITLE_STYLES = {
  sm: "text-base",
  md: "text-lg",
  lg: "text-xl",
} as const

export function BrandLogo({
  size = "md",
  layout = "horizontal",
  className,
}: BrandLogoProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-3",
        layout === "stacked" && "flex-col gap-2 text-center",
        className
      )}
    >
      <div
        className={cn(
          "flex shrink-0 items-center justify-center bg-linear-to-br from-primary to-brand-accent text-primary-foreground shadow-[0_6px_18px_color-mix(in_srgb,var(--primary)_32%,transparent)] dark:shadow-none",
          ICON_CONTAINER_STYLES[size]
        )}
        aria-hidden="true"
      >
        <GraduationCapIcon className={ICON_STYLES[size]} strokeWidth={2.2} />
      </div>
      <div className="min-w-0">
        <p
          className={cn(
            "font-bold leading-tight tracking-tight text-foreground",
            TITLE_STYLES[size]
          )}
        >
          {siteConfig.name}
        </p>
        <p className="text-xs font-medium text-muted-foreground">
          Student Portal
        </p>
      </div>
    </div>
  )
}
