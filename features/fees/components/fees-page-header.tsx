import { WalletIcon } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { FeesSubnav } from "@/features/fees/components/fees-subnav"

export function FeesPageHeader({
  title = "Fees & Receipts",
  subtitle,
  showSubnav = true,
}: {
  title?: string
  subtitle?: string
  showSubnav?: boolean
}) {
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning-soft-foreground"
            aria-hidden="true"
          >
            <WalletIcon className="size-5" />
          </div>
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-foreground sm:text-2xl">
              {title}
            </h1>
            {subtitle ? (
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                {subtitle}
              </p>
            ) : null}
          </div>
        </div>
        <Badge variant="secondary" className="shrink-0">
          Read-only
        </Badge>
      </div>

      {showSubnav ? <FeesSubnav /> : null}
    </div>
  )
}
