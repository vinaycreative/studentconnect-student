"use client"

import * as React from "react"
import Image from "next/image"

import { cn } from "@/lib/utils"

type InstituteAvatarProps = {
  name?: string | null
  logoUrl?: string | null
  size?: "sm" | "md" | "lg"
  className?: string
}

const SIZE_MAP = {
  sm: { box: "size-9 rounded-xl text-xs", px: 36 },
  md: { box: "size-12 rounded-xl text-sm", px: 48 },
  lg: { box: "size-14 rounded-2xl text-base", px: 56 },
} as const

function getInitials(name?: string | null): string {
  if (!name) {
    return "IN"
  }
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
  if (parts.length === 0) {
    return "IN"
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase()
}

export function InstituteAvatar({
  name,
  logoUrl,
  size = "md",
  className,
}: InstituteAvatarProps) {
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null)
  const config = SIZE_MAP[size]
  const canRenderImage =
    Boolean(logoUrl) &&
    failedUrl !== logoUrl &&
    /^https?:\/\//i.test(logoUrl ?? "")

  if (canRenderImage && logoUrl) {
    return (
      <div
        className={cn(
          "relative shrink-0 overflow-hidden border border-border bg-card",
          config.box,
          className
        )}
      >
        <Image
          src={logoUrl}
          alt={name ? `${name} logo` : "Institute logo"}
          width={config.px}
          height={config.px}
          unoptimized
          className="size-full object-cover"
          onError={() => setFailedUrl(logoUrl)}
        />
      </div>
    )
  }

  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center bg-primary-soft font-bold text-primary-soft-foreground",
        config.box,
        className
      )}
    >
      {getInitials(name)}
    </div>
  )
}
