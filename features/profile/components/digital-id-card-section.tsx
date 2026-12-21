"use client"

import {
  AlertCircleIcon,
  IdCardIcon,
  LockIcon,
  RefreshCwIcon,
  ScanBarcodeIcon,
} from "lucide-react"

import { StudentAvatar } from "@/components/common/student-avatar"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { InstituteAvatar } from "@/features/institutes/components/institute-avatar"
import type {
  StudentContextEnrollment,
  StudentInstituteContext,
} from "@/features/institutes/types"
import { Code128Barcode } from "@/features/profile/components/code128-barcode"
import type { StudentIdCardData } from "@/features/profile/types"
import {
  formatCardSourceLabel,
  formatIssuedAtDate,
  getActiveCardBarcodeValue,
  mapIdCardError,
} from "@/features/profile/utils"
import { cn } from "@/lib/utils"

type DigitalIdCardSectionProps = {
  student: StudentInstituteContext["student"]
  institute: StudentInstituteContext["institute"]
  enrollments: StudentContextEnrollment[]
  data: StudentIdCardData | undefined
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
}

export function DigitalIdCardSection({
  student,
  institute,
  enrollments,
  data,
  isLoading,
  isFetching,
  isError,
  error,
  onRetry,
}: DigitalIdCardSectionProps) {
  // Guard against any cross-institute or cross-student mismatch before rendering credentials.
  const isScopedMatch =
    Boolean(data) &&
    data?.institute.id === institute.id &&
    data?.student.id === student.id

  const resolvedData = isScopedMatch ? data : undefined
  const activeCard = resolvedData?.card ?? null
  const barcodeValue = getActiveCardBarcodeValue(activeCard)
  const barcodeFormat = activeCard?.barcode_format ?? null
  const supportsCode128 = barcodeFormat === "code128" || barcodeFormat === "both"

  const displayInstituteName = resolvedData?.institute.name ?? institute.name
  const displayLogoUrl =
    resolvedData?.institute.branding.logo_url ?? institute.branding.logo_url
  const displayStudentName =
    resolvedData?.student.name ||
    [student.first_name, student.last_name].filter(Boolean).join(" ")
  const displayStudentCode =
    resolvedData?.student.student_code ?? student.student_code
  const displayPhotoUrl =
    resolvedData?.student.photo_url !== undefined
      ? resolvedData.student.photo_url
      : student.photo_url

  const primaryEnrollment =
    enrollments.find((item) => item.status === "active") ?? enrollments[0]
  const primaryBatch = primaryEnrollment?.batches[0] ?? null
  const academicLine = [
    primaryEnrollment?.course?.name,
    primaryBatch?.batch?.name,
    primaryBatch?.roll_number ? `Roll ${primaryBatch.roll_number}` : null,
  ]
    .filter(Boolean)
    .join(" • ")

  const issuedLabel = activeCard
    ? formatIssuedAtDate(activeCard.issued_at, institute.timezone)
    : null
  const errorInfo = isError ? mapIdCardError(error) : null

  const statusBadge = isLoading ? (
    <Badge variant="secondary">Loading</Badge>
  ) : errorInfo ? (
    <Badge variant={errorInfo.restricted ? "error" : "warning"}>
      {errorInfo.restricted ? "Restricted" : "Unavailable"}
    </Badge>
  ) : activeCard && barcodeValue ? (
    <Badge variant="success">Active Card</Badge>
  ) : (
    <Badge variant="warning">No Active Card</Badge>
  )

  return (
    <Card
      id="digital-id-card"
      className="scroll-mt-20"
      aria-labelledby="digital-id-card-title"
    >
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
          <div className="flex items-center gap-1.5">
            {statusBadge}
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onRetry}
              disabled={isFetching}
              className="min-h-8 px-2 text-xs"
              aria-label="Refresh digital ID card"
            >
              <RefreshCwIcon
                className={cn("size-3.5", isFetching && "animate-spin")}
                aria-hidden="true"
              />
            </Button>
          </div>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* CR80-inspired mobile-friendly identity card shell */}
        <div className="overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary-soft via-card to-primary-wash/35 shadow-xs dark:shadow-none">
          <div className="flex items-center justify-between gap-2.5 border-b border-border/70 bg-card/85 px-4 py-3 backdrop-blur-xs">
            <div className="flex min-w-0 items-center gap-2.5">
              <InstituteAvatar
                name={displayInstituteName}
                logoUrl={displayLogoUrl}
                size="sm"
                className="size-8 rounded-lg text-[11px]"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold leading-tight text-foreground">
                  {displayInstituteName}
                </p>
                <p className="text-[11px] leading-tight text-muted-foreground">
                  Student Identity Card
                </p>
              </div>
            </div>
            {activeCard && barcodeValue ? (
              <Badge variant="secondary" className="shrink-0 px-2 py-0.5 text-[10px]">
                {formatCardSourceLabel(activeCard.source)}
              </Badge>
            ) : (
              <Badge variant="secondary" className="shrink-0 px-2 py-0.5 text-[10px]">
                Read-only
              </Badge>
            )}
          </div>

          <div className="flex items-center gap-3.5 px-4 py-4">
            <StudentAvatar
              name={displayStudentName}
              photoUrl={displayPhotoUrl}
              size="md"
              className="size-16 rounded-2xl text-lg ring-2 ring-card"
            />
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate text-base font-semibold tracking-tight text-foreground sm:text-lg">
                {displayStudentName}
              </p>
              <p className="font-mono text-xs font-medium text-muted-foreground tabular-nums">
                {displayStudentCode}
              </p>
              {academicLine ? (
                <p className="truncate text-xs text-muted-foreground">
                  {academicLine}
                  {enrollments.length > 1 ? ` (+${enrollments.length - 1} more)` : ""}
                </p>
              ) : null}
              <Badge
                variant={activeCard && barcodeValue ? "success" : "secondary"}
                className="px-2 py-0.5 text-[10px]"
              >
                {activeCard && barcodeValue
                  ? "Verified Active Pass"
                  : "ID Pass Pending"}
              </Badge>
            </div>
          </div>

          {/* Dedicated high-contrast quiet-zone slot for actual backend-issued credentials */}
          <div className="border-t border-border/70 bg-card px-4 py-3.5">
            {isLoading ? (
              <div
                role="status"
                aria-label="Loading digital ID card"
                className="flex flex-col items-center gap-2 rounded-xl border border-border/60 bg-surface-subtle px-4 py-4"
              >
                <div className="h-14 w-full max-w-xs animate-pulse rounded-lg bg-muted" />
                <div className="h-3 w-36 animate-pulse rounded bg-muted" />
              </div>
            ) : errorInfo ? (
              <div
                role="alert"
                className="flex flex-col items-start gap-2.5 rounded-xl border border-error/20 bg-error-soft/50 px-3.5 py-3.5 text-xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-2.5">
                  {errorInfo.restricted ? (
                    <LockIcon
                      className="mt-0.5 size-4 shrink-0 text-error-soft-foreground"
                      aria-hidden="true"
                    />
                  ) : (
                    <AlertCircleIcon
                      className="mt-0.5 size-4 shrink-0 text-error-soft-foreground"
                      aria-hidden="true"
                    />
                  )}
                  <div className="space-y-0.5">
                    <p className="font-semibold text-foreground">
                      {errorInfo.title}
                    </p>
                    <p className="leading-relaxed text-muted-foreground">
                      {errorInfo.message}
                    </p>
                  </div>
                </div>
                {errorInfo.retryable ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onRetry}
                    disabled={isFetching}
                    className="min-h-9 shrink-0 bg-card"
                  >
                    Retry
                  </Button>
                ) : null}
              </div>
            ) : activeCard && barcodeValue ? (
              <div className="space-y-2.5">
                {supportsCode128 ? (
                  <Code128Barcode value={barcodeValue} />
                ) : (
                  <div
                    role="status"
                    className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-surface-subtle px-3 py-4 text-center"
                  >
                    <ScanBarcodeIcon
                      className="size-5 text-muted-foreground"
                      aria-hidden="true"
                    />
                    <p className="text-xs font-semibold text-foreground">
                      QR display not supported yet
                    </p>
                    <p className="max-w-sm text-[11px] leading-relaxed text-muted-foreground">
                      Your card is configured for QR-only format, which is not
                      rendered in this version. Use the code below if needed:
                    </p>
                    <p className="select-all break-all font-mono text-[11px] font-medium text-foreground">
                      {barcodeValue}
                    </p>
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted-foreground">
                  <span className="font-medium">
                    {barcodeFormat === "both"
                      ? "Format: Code 128 + QR (Code 128 shown)"
                      : barcodeFormat === "qr"
                        ? "Format: QR"
                        : "Format: Code 128"}
                  </span>
                  {issuedLabel ? (
                    <span className="tabular-nums">Issued {issuedLabel}</span>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-dashed border-border bg-surface-subtle px-3 py-4 text-center">
                <ScanBarcodeIcon
                  className="size-5 text-muted-foreground"
                  aria-hidden="true"
                />
                <p className="text-xs font-semibold text-foreground">
                  No active digital ID card
                </p>
                <p className="max-w-sm text-[11px] leading-relaxed text-muted-foreground">
                  No active card is currently issued for your profile at{" "}
                  {displayInstituteName}. If a previous card was revoked or
                  replaced, contact your institute administration for a new
                  issued card.
                </p>
              </div>
            )}
          </div>
        </div>

        <p className="text-[11px] leading-relaxed text-muted-foreground">
          {activeCard && barcodeValue
            ? "Present this active Code 128 barcode at the reception desk scanner for attendance check-in. Revoked or replaced cards are automatically hidden."
            : "Only active institute-issued card credentials are displayed. Your student ID and student code are never substituted as barcode credentials."}
        </p>
      </CardContent>
    </Card>
  )
}
