"use client"

import * as React from "react"
import Image from "next/image"

import { cn } from "@/lib/utils"

type StudentAvatarProps = {
  name?: string | null
  photoUrl?: string | null
  size?: "sm" | "md"
  className?: string
}

const SIZE_MAP = {
  sm: { box: "size-9 text-xs", px: 36 },
  md: { box: "size-10 text-sm", px: 40 },
} as const

function getInitials(name?: string | null): string {
  if (!name) {
    return "ST"
  }
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) {
    return "ST"
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase()
}

export function StudentAvatar({
  name,
  photoUrl,
  size = "sm",
  className,
}: StudentAvatarProps) {
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null)
  const config = SIZE_MAP[size]
  const canRenderImage =
    Boolean(photoUrl) &&
    failedUrl !== photoUrl &&
    /^https?:\/\//i.test(photoUrl ?? "")

  if (canRenderImage && photoUrl) {
    return (
      <span
        className={cn(
          "relative inline-flex shrink-0 overflow-hidden rounded-full border border-border bg-card",
          config.box,
          className
        )}
      >
        <Image
          src={photoUrl}
          alt={name ? `${name} profile photo` : "Student profile photo"}
          width={config.px}
          height={config.px}
          unoptimized
          className="size-full object-cover"
          onError={() => setFailedUrl(photoUrl)}
        />
      </span>
    )
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-primary-soft font-semibold text-primary-soft-foreground",
        config.box,
        className
      )}
    >
      {getInitials(name)}
    </span>
  )
}
