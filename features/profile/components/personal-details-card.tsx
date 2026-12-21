"use client"

import {
  AlertCircleIcon,
  BookOpenIcon,
  GraduationCapIcon,
  HomeIcon,
  LockIcon,
  PhoneIcon,
  RefreshCwIcon,
  UsersIcon,
} from "lucide-react"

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
import type { StudentAccountSummary } from "@/features/auth/types"
import type { StudentInstituteContext } from "@/features/institutes/types"
import type { StudentProfileData } from "@/features/profile/types"
import {
  formatAddressText,
  formatGenderLabel,
  formatProfileDate,
  formatStudentStatus,
  getEducationEntries,
  mapProfileError,
} from "@/features/profile/utils"
import { cn } from "@/lib/utils"

type PersonalDetailsCardProps = {
  student: StudentInstituteContext["student"]
  institute: StudentInstituteContext["institute"]
  account: StudentAccountSummary | null
  data: StudentProfileData | undefined
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  error: unknown
  onRetry: () => void
}

function DetailTile({
  label,
  value,
  mono = false,
  className,
}: {
  label: string
  value: string
  mono?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-surface-subtle px-3.5 py-2.5",
        className
      )}
    >
      <dt className="text-[11px] font-medium text-muted-foreground">{label}</dt>
      <dd
        className={cn(
          "mt-0.5 break-words text-sm font-semibold text-foreground",
          mono && "font-mono tabular-nums"
        )}
      >
        {value}
      </dd>
    </div>
  )
}

export function PersonalDetailsCard({
  student,
  institute,
  account,
  data,
  isLoading,
  isFetching,
  isError,
  error,
  onRetry,
}: PersonalDetailsCardProps) {
  const isScopedMatch =
    Boolean(data) &&
    data?.institute.id === institute.id &&
    data?.profile.id === student.id

  const profile = isScopedMatch ? data?.profile ?? null : null
  const errorInfo = isError ? mapProfileError(error) : null

  const fallbackFullName = [student.first_name, student.last_name]
    .filter(Boolean)
    .join(" ")
  const fullName = profile?.full_name || fallbackFullName
  const statusInfo = formatStudentStatus(profile?.status ?? "active")
  const dobLabel = formatProfileDate(profile?.date_of_birth)
  const genderLabel = formatGenderLabel(profile?.gender)
  const addressText = profile ? formatAddressText(profile) : null
  const guardians = profile?.guardian_information ?? []
  const education = profile?.education_information ?? null
  const educationFields = getEducationEntries(education)
  const showEducation = educationFields.length > 0

  const basicFields: Array<{ label: string; value: string; mono?: boolean }> = [
    { label: "Full name", value: fullName },
    {
      label: "Student code",
      value: profile?.student_code ?? student.student_code,
      mono: true,
    },
    { label: "Student status", value: statusInfo.label },
  ]
  if (dobLabel) {
    basicFields.push({ label: "Date of birth", value: dobLabel })
  }
  if (genderLabel) {
    basicFields.push({ label: "Gender", value: genderLabel })
  }
  if (account?.login_code) {
    basicFields.push({
      label: "Login code",
      value: account.login_code,
      mono: true,
    })
  }

  const contactFields: Array<{ label: string; value: string; mono?: boolean }> =
    []
  if (profile?.email) {
    contactFields.push({ label: "Profile email", value: profile.email })
  }
  if (
    account?.email &&
    account.email.toLowerCase() !== (profile?.email ?? "").toLowerCase()
  ) {
    contactFields.push({ label: "Account email", value: account.email })
  }
  if (profile?.phone) {
    contactFields.push({
      label: "Phone number",
      value: profile.phone,
      mono: true,
    })
  }

  return (
    <Card aria-labelledby="personal-details-title">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-info-soft text-info-soft-foreground"
            aria-hidden="true"
          >
            <GraduationCapIcon className="size-4" />
          </div>
          <div className="min-w-0">
            <CardTitle id="personal-details-title">
              Student Information
            </CardTitle>
            <CardDescription className="text-xs">
              Personal, contact, address, guardian, and education records
            </CardDescription>
          </div>
        </div>
        <CardAction>
          <div className="flex items-center gap-1.5">
            <Badge variant="secondary">Read-only</Badge>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onRetry}
              disabled={isFetching}
              className="min-h-8 px-2 text-xs"
              aria-label="Refresh student profile"
            >
              <RefreshCwIcon
                className={cn("size-3.5", isFetching && "animate-spin")}
                aria-hidden="true"
              />
            </Button>
          </div>
        </CardAction>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Core Identity */}
        <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {basicFields.map((field) => (
            <DetailTile
              key={field.label}
              label={field.label}
              value={field.value}
              mono={field.mono}
            />
          ))}
        </dl>

        {isLoading ? (
          <div
            role="status"
            aria-label="Loading extended profile details"
            className="space-y-3 border-t border-border pt-3.5"
          >
            {[0, 1].map((group) => (
              <div key={group} className="space-y-2">
                <div className="h-3 w-32 animate-pulse rounded bg-muted" />
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  <div className="h-14 animate-pulse rounded-xl bg-muted" />
                  <div className="h-14 animate-pulse rounded-xl bg-muted" />
                </div>
              </div>
            ))}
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
        ) : profile ? (
          <>
            {/* Contact Information */}
            <div className="space-y-2 border-t border-border pt-3.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <PhoneIcon className="size-3.5" aria-hidden="true" />
                <span>Contact Information</span>
              </p>
              {contactFields.length > 0 ? (
                <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {contactFields.map((field) => (
                    <DetailTile
                      key={field.label}
                      label={field.label}
                      value={field.value}
                      mono={field.mono}
                    />
                  ))}
                </dl>
              ) : (
                <p className="rounded-xl border border-dashed border-border bg-surface-subtle px-3.5 py-3 text-xs text-muted-foreground">
                  No contact details on file.
                </p>
              )}
            </div>

            {/* Address Information */}
            <div className="space-y-2 border-t border-border pt-3.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <HomeIcon className="size-3.5" aria-hidden="true" />
                <span>Address</span>
              </p>
              {addressText ? (
                <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {profile.address?.trim() ? (
                    <DetailTile
                      label="Street address"
                      value={profile.address.trim()}
                      className="sm:col-span-2"
                    />
                  ) : null}
                  {profile.city?.trim() ? (
                    <DetailTile label="City" value={profile.city.trim()} />
                  ) : null}
                  {profile.state?.trim() ? (
                    <DetailTile label="State" value={profile.state.trim()} />
                  ) : null}
                  {profile.postal_code?.trim() ? (
                    <DetailTile
                      label="Postal code"
                      value={profile.postal_code.trim()}
                      mono
                    />
                  ) : null}
                </dl>
              ) : (
                <p className="rounded-xl border border-dashed border-border bg-surface-subtle px-3.5 py-3 text-xs text-muted-foreground">
                  No address details on file.
                </p>
              )}
            </div>

            {/* Guardian Information */}
            <div className="space-y-2 border-t border-border pt-3.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <UsersIcon className="size-3.5" aria-hidden="true" />
                <span>
                  Guardian Information
                  {guardians.length > 0 ? ` (${guardians.length})` : ""}
                </span>
              </p>
              {guardians.length > 0 ? (
                <ul className="space-y-2.5">
                  {guardians.map((guardian, index) => (
                    <li
                      key={`${guardian.name}-${guardian.relationship ?? index}-${index}`}
                      className="rounded-xl border border-border bg-surface-subtle p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-foreground">
                          {guardian.name}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {guardian.relationship?.trim() ? (
                            <Badge
                              variant="info"
                              className="px-2 py-0.5 text-[10px] capitalize"
                            >
                              {guardian.relationship.trim().replace(/_/g, " ")}
                            </Badge>
                          ) : null}
                          {guardian.is_primary ? (
                            <Badge
                              variant="success"
                              className="px-2 py-0.5 text-[10px]"
                            >
                              Primary
                            </Badge>
                          ) : null}
                        </div>
                      </div>
                      {(guardian.phone?.trim() ||
                        guardian.email?.trim() ||
                        guardian.occupation?.trim()) ? (
                        <dl className="mt-2.5 grid grid-cols-1 gap-x-4 gap-y-1.5 text-xs sm:grid-cols-2">
                          {guardian.phone?.trim() ? (
                            <div>
                              <dt className="text-[11px] text-muted-foreground">
                                Phone
                              </dt>
                              <dd className="font-mono font-medium text-foreground tabular-nums">
                                {guardian.phone.trim()}
                              </dd>
                            </div>
                          ) : null}
                          {guardian.email?.trim() ? (
                            <div className="min-w-0">
                              <dt className="text-[11px] text-muted-foreground">
                                Email
                              </dt>
                              <dd className="break-words font-medium text-foreground">
                                {guardian.email.trim()}
                              </dd>
                            </div>
                          ) : null}
                          {guardian.occupation?.trim() ? (
                            <div>
                              <dt className="text-[11px] text-muted-foreground">
                                Occupation
                              </dt>
                              <dd className="font-medium text-foreground">
                                {guardian.occupation.trim()}
                              </dd>
                            </div>
                          ) : null}
                        </dl>
                      ) : null}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-xl border border-dashed border-border bg-surface-subtle px-3.5 py-3 text-xs text-muted-foreground">
                  No guardian details on file.
                </p>
              )}
            </div>

            {/* Education Background */}
            <div className="space-y-2 border-t border-border pt-3.5">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                <BookOpenIcon className="size-3.5" aria-hidden="true" />
                <span>Education Background</span>
              </p>
              {showEducation ? (
                <dl className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {educationFields.map((field) => (
                    <DetailTile
                      key={field.label}
                      label={field.label}
                      value={field.value}
                      mono={field.mono}
                    />
                  ))}
                </dl>
              ) : (
                <p className="rounded-xl border border-dashed border-border bg-surface-subtle px-3.5 py-3 text-xs text-muted-foreground">
                  No education background on file.
                </p>
              )}
            </div>
          </>
        ) : null}

        <p className="text-[11px] text-muted-foreground">
          Student profile details are read-only. Contact your institute
          administration if any information needs to be updated.
        </p>
      </CardContent>
    </Card>
  )
}
