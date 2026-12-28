"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeftIcon,
  BellIcon,
  InfoIcon,
  Loader2Icon,
  LockIcon,
  MailIcon,
  MessageSquareIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  DashboardSectionError,
  DashboardSectionSkeleton,
} from "@/features/dashboard/components/section-state"
import { useActiveInstituteContext } from "@/features/institutes/hooks/use-institute-context"
import {
  useCommunicationPreferences,
  useEffectiveCommunicationPreferences,
  useUpdateCommunicationPreferencesMutation,
} from "@/features/notifications/hooks/use-notifications"
import {
  STUDENT_PREFERENCE_CATEGORIES,
  STUDENT_PREFERENCE_CHANNELS,
  buildPreferenceDraft,
  computePreferencesPatch,
  formatEffectiveAvailabilityReason,
  type PreferenceDraftState,
} from "@/features/notifications/preferences-utils"
import type { CommunicationChannel } from "@/features/notifications/types"
import { normalizeHttpError } from "@/lib/http"
import { cn } from "@/lib/utils"

function ChannelIcon({ channel }: { channel: CommunicationChannel }) {
  switch (channel) {
    case "in_app":
      return <BellIcon className="size-4 text-muted-foreground" aria-hidden="true" />
    case "email":
      return <MailIcon className="size-4 text-muted-foreground" aria-hidden="true" />
    case "sms":
    case "whatsapp":
      return (
        <MessageSquareIcon
          className="size-4 text-muted-foreground"
          aria-hidden="true"
        />
      )
  }
}

function PreferenceSwitch({
  checked,
  disabled,
  label,
  onChange,
}: {
  checked: boolean
  disabled?: boolean
  label: string
  onChange: (next: boolean) => void
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cn(
        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-offset-2 focus-visible:ring-offset-card disabled:cursor-not-allowed disabled:opacity-45",
        checked ? "bg-primary" : "bg-muted-foreground/30"
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "pointer-events-none block size-5 rounded-full bg-background shadow-xs transition-transform",
          checked ? "translate-x-5" : "translate-x-0"
        )}
      />
    </button>
  )
}

export function NotificationPreferencesView() {
  const { activeInstituteId, isTransitioning } = useActiveInstituteContext()

  if (!activeInstituteId) {
    return <DashboardSectionSkeleton rows={5} />
  }

  return (
    <NotificationPreferencesContent
      key={activeInstituteId}
      instituteId={activeInstituteId}
      isTransitioning={isTransitioning}
    />
  )
}

function NotificationPreferencesContent({
  instituteId,
  isTransitioning,
}: {
  instituteId: string
  isTransitioning: boolean
}) {
  const canQuery = Boolean(instituteId) && !isTransitioning
  const prefsQuery = useCommunicationPreferences(instituteId, canQuery)
  const effectiveQuery = useEffectiveCommunicationPreferences(
    instituteId,
    "academic",
    canQuery
  )
  const updateMutation = useUpdateCommunicationPreferencesMutation(instituteId)

  const [draft, setDraft] = React.useState<PreferenceDraftState | null>(null)

  const baseline = React.useMemo(
    () => (prefsQuery.data ? buildPreferenceDraft(prefsQuery.data) : null),
    [prefsQuery.data]
  )

  const activeDraft = draft ?? baseline
  const pendingPatch =
    baseline && activeDraft
      ? computePreferencesPatch(baseline, activeDraft)
      : null
  const isDirty = Boolean(pendingPatch)

  const effectiveByChannel = React.useMemo(() => {
    const map = new Map<
      CommunicationChannel,
      { status: "available" | "deferred" | "unavailable"; reason: string | null }
    >()
    for (const entry of effectiveQuery.data?.channels ?? []) {
      map.set(entry.channel, { status: entry.status, reason: entry.reason })
    }
    return map
  }, [effectiveQuery.data?.channels])

  const handleToggleChannel = (key: CommunicationChannel, next: boolean) => {
    if (!activeDraft || updateMutation.isPending) return
    setDraft({
      ...activeDraft,
      channels: { ...activeDraft.channels, [key]: next },
    })
  }

  const handleToggleCategory = (
    key: keyof PreferenceDraftState["categories"],
    next: boolean
  ) => {
    if (!activeDraft || updateMutation.isPending) return
    setDraft({
      ...activeDraft,
      categories: { ...activeDraft.categories, [key]: next },
    })
  }

  const handleCancel = () => {
    if (!baseline || updateMutation.isPending) return
    setDraft(null)
  }

  const handleSave = () => {
    if (!pendingPatch || updateMutation.isPending) return
    updateMutation.mutate(pendingPatch, {
      onSuccess: () => {
        setDraft(null)
        toast.success("Notification preferences saved")
      },
      onError: (err) => {
        const normalized = normalizeHttpError(err)
        toast.error("Could not save notification preferences", {
          description: normalized.message,
        })
      },
    })
  }

  if (prefsQuery.isLoading) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Notification Preferences
          </h1>
          <p className="text-sm text-muted-foreground">
            Choose which optional updates you want to receive and how you
            receive them.
          </p>
        </div>
        <DashboardSectionSkeleton rows={5} />
      </div>
    )
  }

  if (prefsQuery.isError || !activeDraft) {
    return (
      <div className="mx-auto w-full max-w-3xl space-y-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Notification Preferences
          </h1>
        </div>
        <DashboardSectionError
          title="Could not load notification preferences"
          message="Please try again to fetch your current preferences."
          retryable
          onRetry={() => void prefsQuery.refetch()}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 pb-4">
      {/* Mobile back link */}
      <Link
        href="/profile"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground sm:hidden"
      >
        <ArrowLeftIcon className="size-4" aria-hidden="true" />
        <span>Settings</span>
      </Link>

      {/* Heading */}
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          Notification Preferences
        </h1>
        <p className="text-sm text-muted-foreground">
          <span className="hidden sm:inline">
            Choose which optional updates you want to receive and how you
            receive them.
          </span>
          <span className="sm:hidden">
            Manage how you receive optional updates.
          </span>
        </p>
      </div>

      {/* Info banner */}
      <div className="flex items-start gap-2.5 rounded-xl border border-border bg-surface-subtle px-4 py-3 text-xs leading-relaxed text-muted-foreground sm:text-sm">
        <InfoIcon
          className="mt-0.5 size-4 shrink-0 text-muted-foreground"
          aria-hidden="true"
        />
        <p>
          Important notifications required by your institute or platform cannot
          be disabled. Changes apply to future notifications only and never hide
          published announcements.
        </p>
      </div>

      {/* Delivery Channels (actual backend global channel preferences) */}
      <section aria-labelledby="channels-heading" className="space-y-2.5">
        <h2
          id="channels-heading"
          className="text-sm font-semibold text-foreground"
        >
          Delivery channels
        </h2>
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {STUDENT_PREFERENCE_CHANNELS.map((ch) => {
            const effective = effectiveByChannel.get(ch.key)
            const statusText = effective
              ? formatEffectiveAvailabilityReason(
                  effective.status,
                  effective.reason
                )
              : null
            const isAvailable = effective?.status === "available"

            return (
              <div
                key={ch.key}
                className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <ChannelIcon channel={ch.key} />
                    <span className="text-sm font-semibold text-foreground">
                      {ch.label}
                    </span>
                    {statusText ? (
                      <Badge
                        variant={isAvailable ? "success" : "secondary"}
                        className="text-[10px]"
                      >
                        {statusText}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {ch.description}
                  </p>
                </div>

                <PreferenceSwitch
                  checked={activeDraft.channels[ch.key]}
                  disabled={updateMutation.isPending}
                  label={`${ch.label} notifications`}
                  onChange={(next) => handleToggleChannel(ch.key, next)}
                />
              </div>
            )
          })}
        </div>
      </section>

      {/* Notification Categories (actual backend category preferences) */}
      <section aria-labelledby="categories-heading" className="space-y-2.5">
        <h2
          id="categories-heading"
          className="text-sm font-semibold text-foreground"
        >
          Notification categories
        </h2>
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          {STUDENT_PREFERENCE_CATEGORIES.map((cat) => (
            <div
              key={cat.key}
              className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5"
            >
              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-sm font-semibold text-foreground">
                  {cat.label}
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {cat.description}
                </p>
              </div>

              <PreferenceSwitch
                checked={activeDraft.categories[cat.key]}
                disabled={updateMutation.isPending}
                label={`${cat.label} notifications`}
                onChange={(next) => handleToggleCategory(cat.key, next)}
              />
            </div>
          ))}
        </div>
      </section>

      {/* Required Notifications */}
      <section aria-labelledby="required-heading" className="space-y-2.5">
        <h2
          id="required-heading"
          className="text-sm font-semibold text-foreground"
        >
          Required notifications
        </h2>
        <div className="divide-y divide-border overflow-hidden rounded-2xl border border-border bg-card">
          <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-semibold text-foreground">
                Account &amp; security
              </p>
              <p className="text-xs text-muted-foreground">
                Important account and security-related updates.
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <LockIcon className="size-3.5" aria-hidden="true" />
              <span>Required</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5">
            <div className="min-w-0 space-y-0.5">
              <p className="text-sm font-semibold text-foreground">
                Mandatory institute updates
              </p>
              <p className="text-xs text-muted-foreground">
                Notifications required by your institute&apos;s policies.
              </p>
            </div>
            <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-medium text-muted-foreground">
              <LockIcon className="size-3.5" aria-hidden="true" />
              <span>Required</span>
            </span>
          </div>
        </div>
      </section>

      {/* Footer Save / Cancel Bar */}
      <div className="flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs text-muted-foreground">
          {isDirty
            ? "You have unsaved changes."
            : "Your preferences are up to date."}
        </p>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
          <Button
            type="button"
            variant="outline"
            disabled={!isDirty || updateMutation.isPending}
            onClick={handleCancel}
            className="rounded-full"
          >
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!isDirty || updateMutation.isPending}
            onClick={handleSave}
            className="rounded-full"
          >
            {updateMutation.isPending ? (
              <Loader2Icon
                className="size-4 animate-spin"
                aria-hidden="true"
              />
            ) : null}
            <span>Save changes</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
