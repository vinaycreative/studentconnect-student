"use client"

import * as React from "react"
import Link from "next/link"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CalendarIcon,
  CheckCircle2Icon,
  GlobeIcon,
  Loader2Icon,
  ShieldCheckIcon,
  StarIcon,
  UsersIcon,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import {
  formatInstituteDate,
  formatPercentage,
  resolveSafeTimeZone,
} from "@/features/dashboard/utils"
import { isValidUuid } from "@/features/exams/attempt-utils"
import { formatMarksNumber } from "@/features/exams/utils"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import {
  useGrantAchievementConsentMutation,
  useStudentAchievementDetail,
  useWithdrawAchievementConsentMutation,
} from "@/features/progress/hooks/use-progress-data"
import { ACHIEVEMENT_CONSENT_FIELDS } from "@/features/progress/schema"
import type { AchievementConsentField } from "@/features/progress/types"
import {
  CONSENT_FIELD_LABELS,
  formatRankingScopeLabel,
  formatRewardValue,
  getAchievementPublicationMeta,
  getAchievementStatusMeta,
  getConsentStatusMeta,
  mapProgressError,
} from "@/features/progress/utils"
import { cn } from "@/lib/utils"

export function AchievementDetailView({
  achievementId,
}: {
  achievementId: string
}) {
  const { institute } = useActiveInstituteContext()
  const timeZone = resolveSafeTimeZone(institute?.timezone)
  const isValid = isValidUuid(achievementId)

  if (!isValid) {
    return (
      <div className="space-y-4">
        <BackToAchievementsLink />
        <DashboardSectionError
          title="Invalid achievement link"
          message="The requested achievement identifier is not valid."
          retryable={false}
        />
      </div>
    )
  }

  return (
    <AchievementDetailContent
      achievementId={achievementId}
      timeZone={timeZone}
    />
  )
}

function AchievementDetailContent({
  achievementId,
  timeZone,
}: {
  achievementId: string
  timeZone: string
}) {
  const detailQuery = useStudentAchievementDetail(achievementId, true)
  const grantMutation = useGrantAchievementConsentMutation(achievementId)
  const withdrawMutation = useWithdrawAchievementConsentMutation(achievementId)

  const [grantDialogOpen, setGrantDialogOpen] = React.useState(false)
  const [withdrawDialogOpen, setWithdrawDialogOpen] = React.useState(false)
  const [selectedFields, setSelectedFields] = React.useState<
    AchievementConsentField[]
  >([])
  const [withdrawReason, setWithdrawReason] = React.useState("")
  const [actionError, setActionError] = React.useState<string | null>(null)

  if (detailQuery.isLoading) {
    return <DashboardSectionSkeleton rows={5} />
  }

  if (detailQuery.isError || !detailQuery.data) {
    const mapped = mapProgressError(detailQuery.error)
    return (
      <div className="space-y-4">
        <BackToAchievementsLink />
        <DashboardSectionError
          title={mapped.title}
          message={mapped.message}
          retryable={mapped.retryable}
          onRetry={() => void detailQuery.refetch()}
        />
      </div>
    )
  }

  const achievement = detailQuery.data
  const statusMeta = getAchievementStatusMeta(achievement.achievement_status)
  const pubMeta = getAchievementPublicationMeta(achievement.publication_status)
  const consentMeta = getConsentStatusMeta(achievement.consent.status)
  const earnedDate = formatInstituteDate(achievement.awarded_at, timeZone)
  const rewardValue = achievement.reward
    ? formatRewardValue(
        achievement.reward.value_amount,
        achievement.reward.currency
      )
    : null

  const toggleField = (field: AchievementConsentField) => {
    setSelectedFields((prev) =>
      prev.includes(field)
        ? prev.filter((item) => item !== field)
        : [...prev, field]
    )
  }

  const handleConfirmGrant = async () => {
    if (selectedFields.length === 0) {
      setActionError("Select at least one information field to share.")
      return
    }
    setActionError(null)
    try {
      await grantMutation.mutateAsync(selectedFields)
      setGrantDialogOpen(false)
      setSelectedFields([])
    } catch (error) {
      setActionError(mapProgressError(error).message)
    }
  }

  const handleConfirmWithdraw = async () => {
    setActionError(null)
    try {
      await withdrawMutation.mutateAsync(withdrawReason)
      setWithdrawDialogOpen(false)
      setWithdrawReason("")
    } catch (error) {
      setActionError(mapProgressError(error).message)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 sm:space-y-5">
      <nav
        aria-label="Breadcrumb"
        className="hidden items-center gap-1.5 text-xs text-muted-foreground lg:flex"
      >
        <Link
          href="/progress/rewards?tab=achievements"
          className="hover:text-foreground"
        >
          Achievements
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate font-medium text-foreground">
          {achievement.title}
        </span>
      </nav>

      <div className="flex items-center gap-2">
        <Link
          href="/progress/rewards?tab=achievements"
          aria-label="Back to Achievements"
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-xl text-foreground transition-colors hover:bg-muted"
        >
          <ArrowLeftIcon className="size-5" aria-hidden="true" />
        </Link>
        <h1 className="truncate text-xl font-bold tracking-tight text-foreground sm:text-2xl">
          {achievement.title}
        </h1>
      </div>

      {/* Achievement Summary Card matching bottom-middle UI reference */}
      <Card>
        <CardContent className="space-y-5 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div
                className="flex size-16 shrink-0 items-center justify-center rounded-2xl bg-warning-soft text-warning-soft-foreground"
                aria-hidden="true"
              >
                <StarIcon className="size-8 fill-current" />
              </div>
              <div className="space-y-1">
                <h2 className="text-lg font-bold text-foreground">
                  {achievement.title}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {achievement.description ??
                    `Earned for securing Rank ${achievement.achieved_rank} in ${achievement.examination.title}.`}
                </p>
              </div>
            </div>
            <Badge
              variant={statusMeta.variant}
              className="shrink-0 rounded-md px-2.5 py-1 text-xs"
            >
              {statusMeta.label}
            </Badge>
          </div>

          <dl className="divide-y divide-border/70 border-t border-border pt-2 text-sm">
            <DetailRow
              icon={CalendarIcon}
              label="Examination"
              value={achievement.examination.title}
            />
            <DetailRow
              icon={UsersIcon}
              label="Rank"
              value={`${achievement.achieved_rank} (${formatRankingScopeLabel(achievement.ranking_scope).replace(" Ranking", "")})`}
            />
            <DetailRow
              icon={ShieldCheckIcon}
              label="Score"
              value={`${formatMarksNumber(achievement.score.obtained_marks)} / ${formatMarksNumber(achievement.score.maximum_marks)} (${formatPercentage(achievement.score.percentage)})`}
            />
            {earnedDate ? (
              <DetailRow
                icon={CalendarIcon}
                label="Earned On"
                value={earnedDate}
              />
            ) : null}
            <DetailRow
              icon={GlobeIcon}
              label="Public Visibility"
              value={pubMeta.label}
            />
            {achievement.reward ? (
              <DetailRow
                icon={StarIcon}
                label="Associated Reward"
                value={`${achievement.reward.title}${rewardValue ? ` (${rewardValue})` : ""}`}
              />
            ) : null}
          </dl>
        </CardContent>
      </Card>

      {/* Public Showcase Consent Card matching bottom-middle UI reference */}
      <Card>
        <CardContent className="space-y-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <div
                className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary"
                aria-hidden="true"
              >
                <GlobeIcon className="size-5" />
              </div>
              <div className="space-y-0.5">
                <h2 className="text-base font-bold text-foreground">
                  Public Showcase
                </h2>
                <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm">
                  Control whether your institute may consider showcasing this
                  achievement on its public website. Consent does not
                  automatically publish your achievement.
                </p>
              </div>
            </div>

            <Badge
              variant={consentMeta.variant}
              className="shrink-0 rounded-md px-2.5 py-1 text-xs"
            >
              {consentMeta.label}
            </Badge>
          </div>

          {consentMeta.isActive ? (
            <div className="flex items-start gap-3 rounded-xl border border-success/25 bg-success-soft/75 px-4 py-3 text-sm text-success-soft-foreground">
              <CheckCircle2Icon
                className="mt-0.5 size-4.5 shrink-0"
                aria-hidden="true"
              />
              <div className="space-y-1">
                <p className="font-bold">You have given consent</p>
                <p className="text-xs leading-relaxed opacity-90">
                  Your achievement can be considered for public publication by
                  the institute, subject to their approval.
                </p>
                {achievement.consent.permitted_fields.length > 0 ? (
                  <p className="pt-1 text-xs">
                    Permitted fields:{" "}
                    <span className="font-semibold">
                      {achievement.consent.permitted_fields
                        .map((f) =>
                          f in CONSENT_FIELD_LABELS
                            ? CONSENT_FIELD_LABELS[f as AchievementConsentField]
                                .label
                            : f
                        )
                        .join(", ")}
                    </span>
                  </p>
                ) : null}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border border-border bg-surface-subtle px-4 py-3 text-xs text-muted-foreground">
              This achievement is private by default. Grant explicit consent
              below only if you want your institute to consider it for public
              display.
            </div>
          )}

          <div className="flex flex-wrap gap-2.5">
            {consentMeta.isActive ? (
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setActionError(null)
                  setWithdrawDialogOpen(true)
                }}
              >
                Withdraw Consent
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => {
                  setActionError(null)
                  setSelectedFields([])
                  setGrantDialogOpen(true)
                }}
              >
                Grant Public Showcase Consent
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Explicit Grant Consent Dialog (zero preselected fields!) */}
      <Dialog open={grantDialogOpen} onOpenChange={setGrantDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Grant Public Showcase Consent</DialogTitle>
            <DialogDescription>
              Choose the specific information you permit your institute to
              display publicly if they approve this achievement.
            </DialogDescription>
          </DialogHeader>

          <div className="max-h-[55dvh] space-y-2 overflow-y-auto px-5 pb-4 sm:px-6">
            {ACHIEVEMENT_CONSENT_FIELDS.map((field) => {
              const checked = selectedFields.includes(field)
              const meta = CONSENT_FIELD_LABELS[field]
              return (
                <button
                  key={field}
                  type="button"
                  role="checkbox"
                  aria-checked={checked}
                  onClick={() => toggleField(field)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition-colors",
                    checked
                      ? "border-primary bg-primary-soft/60 text-foreground"
                      : "border-border bg-card text-foreground hover:bg-surface-subtle"
                  )}
                >
                  <div>
                    <p className="font-semibold">{meta.label}</p>
                    <p className="text-xs text-muted-foreground">
                      {meta.description}
                    </p>
                  </div>
                  <span
                    className={cn(
                      "flex size-5 shrink-0 items-center justify-center rounded-md border-2",
                      checked
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/40 bg-card"
                    )}
                    aria-hidden="true"
                  >
                    {checked ? (
                      <CheckCircle2Icon className="size-3.5" />
                    ) : null}
                  </span>
                </button>
              )
            })}

            {actionError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-error/30 bg-error-soft px-3 py-2 text-xs text-error-soft-foreground"
              >
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
                <span>{actionError}</span>
              </div>
            ) : null}
          </div>

          <DialogFooter className="sm:grid sm:grid-cols-2">
            <Button
              type="button"
              variant="outline"
              disabled={grantMutation.isPending}
              onClick={() => setGrantDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              disabled={
                grantMutation.isPending || selectedFields.length === 0
              }
              onClick={() => void handleConfirmGrant()}
            >
              {grantMutation.isPending ? (
                <>
                  <Loader2Icon className="size-4 animate-spin" />
                  <span>Saving...</span>
                </>
              ) : (
                <span>Confirm Consent</span>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Explicit Withdraw Consent Dialog */}
      <Dialog open={withdrawDialogOpen} onOpenChange={setWithdrawDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Withdraw Public Consent</DialogTitle>
            <DialogDescription>
              Withdrawing consent removes public visibility immediately. Your
              private achievement and any earned reward will remain intact.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 px-5 pb-4 sm:px-6">
            <label className="block space-y-1.5 text-xs font-medium text-muted-foreground">
              <span>Optional reason</span>
              <textarea
                value={withdrawReason}
                onChange={(e) => setWithdrawReason(e.target.value)}
                maxLength={1000}
                rows={3}
                placeholder="Share a reason if you wish (optional)"
                className="w-full rounded-xl border border-input bg-card px-3 py-2 text-sm text-foreground outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-ring/40"
              />
            </label>

            {actionError ? (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-error/30 bg-error-soft px-3 py-2 text-xs text-error-soft-foreground"
              >
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0" />
                <span>{actionError}</span>
              </div>
            ) : null}
          </div>

          <DialogFooter className="sm:grid sm:grid-cols-2">
            <Button
              type="button"
              variant="outline"
              disabled={withdrawMutation.isPending}
              onClick={() => setWithdrawDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={withdrawMutation.isPending}
              onClick={() => void handleConfirmWithdraw()}
            >
              {withdrawMutation.isPending ? (
                <>
                  <Loader2Icon className="size-4 animate-spin" />
                  <span>Withdrawing...</span>
                </>
              ) : (
                <span>Withdraw Consent</span>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

function DetailRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>
  label: string
  value: string
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <dt className="flex items-center gap-2 text-muted-foreground">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </dt>
      <dd className="text-right font-semibold text-foreground tabular-nums">
        {value}
      </dd>
    </div>
  )
}

function BackToAchievementsLink() {
  return (
    <Link
      href="/progress/rewards?tab=achievements"
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      <ArrowLeftIcon className="size-3.5" aria-hidden="true" />
      <span>Back to Achievements</span>
    </Link>
  )
}
