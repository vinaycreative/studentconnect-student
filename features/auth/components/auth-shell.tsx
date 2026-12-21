import Link from "next/link"
import * as React from "react"

import { BrandLogo } from "@/components/common/brand-logo"
import { BrandWave } from "@/components/common/brand-wave"
import { ThemeModeSwitcher } from "@/components/common/theme-mode-switcher"
import { cn } from "@/lib/utils"

type AuthShellProps = {
  title: string
  description: string
  children: React.ReactNode
  footer?: React.ReactNode
  className?: string
  showCard?: boolean
}

export function AuthShell({
  title,
  description,
  children,
  footer,
  className,
  showCard = false,
}: AuthShellProps) {
  return (
    <div className="relative flex min-h-dvh flex-col overflow-x-clip bg-card dark:bg-background">
      <header className="relative z-20 flex w-full items-center justify-end px-4 pt-4 sm:px-6 sm:pt-5">
        <ThemeModeSwitcher className="shadow-xs dark:shadow-none" />
      </header>

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-5 pt-6 pb-28 sm:px-6 sm:pb-36">
        <div className={cn("w-full max-w-[400px] space-y-7", className)}>
          <div className="flex flex-col items-center gap-5 text-center">
            <Link
              href="/login"
              className="rounded-2xl outline-none focus-visible:ring-3 focus-visible:ring-ring/40"
              aria-label="StudentConnect Student Portal"
            >
              <BrandLogo size="lg" layout="stacked" />
            </Link>

            <div className="space-y-1.5">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">
                {title}
              </h1>
              <p className="text-sm text-muted-foreground">{description}</p>
            </div>
          </div>

          {showCard ? (
            <div className="rounded-2xl border border-border bg-card p-5 shadow-xs sm:p-6 dark:shadow-none">
              {children}
            </div>
          ) : (
            <div>{children}</div>
          )}

          {footer ? (
            <div className="text-center text-sm text-muted-foreground">
              {footer}
            </div>
          ) : null}
        </div>
      </main>

      <BrandWave className="pointer-events-none fixed inset-x-0 bottom-0 z-0 h-28 sm:h-36" />
    </div>
  )
}
