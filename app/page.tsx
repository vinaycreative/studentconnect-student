import Link from "next/link"
import { ArrowRightIcon, LogInIcon, PaletteIcon } from "lucide-react"

import { BrandLogo } from "@/components/common/brand-logo"
import { BrandWave } from "@/components/common/brand-wave"
import { ThemeModeSwitcher } from "@/components/common/theme-mode-switcher"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export default function HomePage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-card px-5 py-14 dark:bg-background">
      <div className="relative z-10 w-full max-w-sm space-y-8 text-center">
        <BrandLogo size="lg" layout="stacked" />

        <div className="space-y-2">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            Student Portal
          </h1>
          <p className="text-sm text-muted-foreground">
            Sign in with your student login code or verified email to access
            your institute workspace.
          </p>
        </div>

        <div className="space-y-3">
          <div className="flex justify-center pb-1">
            <ThemeModeSwitcher />
          </div>

          <Link
            href="/login"
            className={cn(buttonVariants({ variant: "default", size: "lg" }), "w-full")}
          >
            <LogInIcon className="size-4" aria-hidden="true" />
            <span>Sign In</span>
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </Link>

          <Link
            href="/design-system"
            className={cn(buttonVariants({ variant: "secondary", size: "default" }), "w-full")}
          >
            <PaletteIcon className="size-4" aria-hidden="true" />
            <span>View Design System</span>
          </Link>
        </div>
      </div>

      <BrandWave className="fixed inset-x-0 bottom-0 h-32 md:h-40" />
    </main>
  )
}
