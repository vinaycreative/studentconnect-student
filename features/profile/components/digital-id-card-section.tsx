"use client"

import { IdCardIcon, ScanBarcodeIcon } from "lucide-react"

import { StudentAvatar } from "@/components/common/student-avatar"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { InstituteAvatar } from "@/features/institutes/components/institute-avatar"
import type { StudentInstituteContext } from "@/features/institutes/types"

type DigitalIdCardSectionProps = {
  student: StudentInstituteContext["student"]
  institute: StudentInstituteContext["institute"]
}

export function DigitalIdCardSection({
  student,
  institute,
}: DigitalIdCardSectionProps) {
  const fullName = [student.first_name, student.last_name]
    .filter(Boolean)
    .join(" ")

  return (
    <Card aria-labelledby="digital-id-card-title">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"
            aria-hidden="true"
          >
            <IdCardIcon className="size-4" />
          </div>
          <div className="min-w-0">
            <CardTitle id="digital-id-card-title">
              Digital Student ID Card
            </CardTitle>
            <CardDescription className="text-xs">
              Institute-issued identity pass for attendance scanning
            </CardDescription>
          </div>
        </div>
        <CardAction>
          <Badge variant="warning">API pending</Badge>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* CR80-inspired mobile-friendly identity card shell using real context fields only.
            No barcode/QR/card_token is rendered or fabricated without the backend ID card API. */}
        <div className="overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary-soft via-card to-primary-wash/35 shadow-xs dark:shadow-none">
          <div className="flex items-center justify-between gap-2.5 border-b border-border/70 bg-card/80 px-4 py-3 backdrop-blur-xs">
            <div className="flex min-w-0 items-center gap-2.5">
              <InstituteAvatar
                name={institute.name}
                logoUrl={institute.branding.logo_url}
                size="sm"
                className="size-8 rounded-lg text-[11px]"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-tight text-foreground">
                  {institute.name}
                </p>
                <p className="text-[11px] leading-tight text-muted-foreground">
                  Student Identity Card
                </p>
              </div>
            </div>
            <Badge variant="secondary" className="shrink-0 px-2 py-0.5 text-[10px]">
              Preview only
            </Badge>
          </div>

          <div className="flex items-center gap-3.5 px-4 py-4">
            <StudentAvatar
              name={fullName}
              photoUrl={student.photo_url}
              size="md"
              className="size-16 rounded-2xl text-lg ring-2 ring-card"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
                {fullName}
              </p>
              <p className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
                {student.student_code}
              </p>
              <Badge variant="success" className="px-2 py-0.5 text-[10px]">
                Active Student
              </Badge>
            </div>
          </div>

          {/* Dedicated high-contrast quiet-zone slot reserved for real Code128 / QR rendering */}
          <div className="border-t border-border/70 bg-card px-4 py-3.5">
            <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-surface-subtle px-3 py-4 text-center">
              <ScanBarcodeIcon
                className="size-5 text-muted-foreground"
                aria-hidden="true"
              />
              <p className="text-xs font-semibold text-foreground">
                Digital scan code unavailable
              </p>
              <p className="max-w-sm text-[11px] leading-relaxed text-muted-foreground">
                A student-facing ID card endpoint is not available yet. For
                scanner safety, your student ID and code are never substituted
                as barcode or QR credentials.
              </p>
            </div>
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          Requires backend student ID card API (active card token, status, and
          revoked/replaced handling) plus persisted institute format
          configuration (Code 128, QR, or both) to render scannable codes
          compatible with the CRM attendance scanner.
        </p>
      </CardContent>
    </Card>
  )
}
