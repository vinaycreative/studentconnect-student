"use client"

import Link from "next/link"
import { LockIcon } from "lucide-react"

import { getEntitlementLabel } from "@/config/navigation"
import { ModulePlaceholder } from "@/components/common/module-placeholder"
import { buttonVariants } from "@/components/ui/button"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import type { InstituteFeatureKey } from "@/features/institutes/types"

type EntitlementGateProps = {
  requiredEntitlement: InstituteFeatureKey
  moduleName: string
  children: React.ReactNode
}

export function EntitlementGate({
  requiredEntitlement,
  moduleName,
  children,
}: EntitlementGateProps) {
  const { hasEntitlement, institute } = useActiveInstituteContext()

  if (!hasEntitlement(requiredEntitlement)) {
    const label = getEntitlementLabel(requiredEntitlement)
    return (
      <ModulePlaceholder
        icon={LockIcon}
        tone="info"
        badgeLabel="Unavailable"
        title={`${moduleName} is not enabled`}
        description={`${label} is not currently enabled for ${institute?.name ?? "this institute"}. Contact your institute administration if you expect access.`}
      >
        <Link href="/home" className={buttonVariants({ variant: "secondary", size: "sm" })}>
          Return to Home
        </Link>
      </ModulePlaceholder>
    )
  }

  return <>{children}</>
}
