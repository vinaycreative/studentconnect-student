import Link from "next/link"
import { ArrowRightIcon, PaletteIcon } from "lucide-react"

import { BrandLogo } from "@/components/common/brand-logo"
import { ThemeModeSwitcher } from "@/components/common/theme-mode-switcher"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { cn } from "@/lib/utils"

export default function HomePage() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden bg-background px-4 py-12">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-56 bg-gradient-to-t from-primary-soft via-primary-soft/40 to-transparent"
      />
      <div className="relative z-10 w-full max-w-md space-y-6">
        <BrandLogo size="lg" layout="stacked" />

        <Card className="p-6 text-center">
          <CardContent className="space-y-5 p-0">
            <div className="space-y-1.5">
              <h1 className="text-2xl font-semibold tracking-tight text-card-foreground">
                Project Ready
              </h1>
              <p className="text-sm text-muted-foreground">
                Foundation and design system are configured. Product features
                will be built as student-facing backend APIs become available.
              </p>
            </div>

            <div className="flex justify-center">
              <ThemeModeSwitcher />
            </div>

            <div className="pt-1">
              <Link
                href="/design-system"
                className={cn(buttonVariants({ variant: "default" }), "w-full")}
              >
                <PaletteIcon className="size-4" aria-hidden="true" />
                <span>Explore Design System</span>
                <ArrowRightIcon className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  )
}
