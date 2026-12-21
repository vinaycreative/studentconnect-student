"use client"

import * as React from "react"
import Link from "next/link"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  InfoIcon,
  Loader2Icon,
  MailIcon,
} from "lucide-react"
import { useForm } from "react-hook-form"

import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { mapStudentAuthError } from "@/features/auth/errors"
import { useForgotPasswordMutation } from "@/features/auth/hooks/use-student-auth"
import { forgotPasswordFormSchema } from "@/features/auth/schema"
import type { ForgotPasswordFormValues } from "@/features/auth/types"
import { cn } from "@/lib/utils"

export function ForgotPasswordForm() {
  const forgotMutation = useForgotPasswordMutation()
  const [formError, setFormError] = React.useState<string | null>(null)
  const [submittedEmail, setSubmittedEmail] = React.useState<string | null>(
    null
  )

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: {
      email: "",
    },
  })

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setFormError(null)
    const email = values.email.trim().toLowerCase()
    try {
      await forgotMutation.mutateAsync({ email })
      setSubmittedEmail(email)
    } catch (error) {
      setFormError(
        mapStudentAuthError(
          error,
          "Unable to submit password reset request. Please try again."
        )
      )
    }
  }

  if (submittedEmail) {
    return (
      <div className="space-y-5 text-center" role="status" aria-live="polite">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-success-soft text-success-soft-foreground">
          <CheckCircle2Icon className="size-7" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-foreground">
            Check your email
          </h2>
          <p className="text-sm text-muted-foreground">
            If <span className="font-medium text-foreground">{submittedEmail}</span>{" "}
            is linked and verified on a StudentConnect account, we have sent a
            password reset link that expires in 1 hour.
          </p>
        </div>

        <div className="rounded-xl border border-border bg-surface-subtle p-3.5 text-left text-xs leading-relaxed text-muted-foreground">
          <p className="font-medium text-foreground">
            Did not receive an email?
          </p>
          <p className="mt-1">
            Self-service email recovery only works for verified email addresses.
            If your account does not have a verified email, contact your
            institute administrator for assistance. Shared accounts linked to
            multiple institutes without a verified email cannot use
            institute-assisted recovery yet.
          </p>
        </div>

        <div className="space-y-2.5">
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "w-full"
            )}
          >
            <ArrowLeftIcon className="size-4" aria-hidden="true" />
            <span>Back to Sign In</span>
          </Link>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="w-full"
            onClick={() => setSubmittedEmail(null)}
          >
            Try a different email
          </Button>
        </div>
      </div>
    )
  }

  const busy = isSubmitting || forgotMutation.isPending

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-4"
      aria-busy={busy}
    >
      {formError ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-error/25 bg-error-soft px-3.5 py-3 text-sm text-error-soft-foreground"
        >
          <AlertCircleIcon
            className="mt-0.5 size-4 shrink-0"
            aria-hidden="true"
          />
          <p>{formError}</p>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <Label
          htmlFor="forgot-email"
          className="text-sm font-medium text-foreground"
        >
          Verified email address
        </Label>
        <div className="relative">
          <MailIcon
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="forgot-email"
            type="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="student@example.com"
            disabled={busy}
            aria-invalid={Boolean(errors.email) || undefined}
            aria-describedby={errors.email ? "forgot-email-error" : undefined}
            className="pl-10"
            {...register("email")}
          />
        </div>
        {errors.email ? (
          <p
            id="forgot-email-error"
            role="alert"
            className="text-xs font-medium text-error"
          >
            {errors.email.message}
          </p>
        ) : null}
      </div>

      <Button type="submit" size="lg" disabled={busy} className="mt-2 w-full">
        {busy ? (
          <>
            <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
            <span>Sending Reset Link...</span>
          </>
        ) : (
          <span>Send Reset Link</span>
        )}
      </Button>

      <div className="flex items-start gap-2.5 rounded-xl border border-info/20 bg-info-soft/70 p-3.5 text-xs leading-relaxed text-info-soft-foreground">
        <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <p>
          No verified email on your account? Ask your institute administrator
          for a one-time recovery link. Note: institute-assisted recovery is
          unavailable for accounts shared across multiple institutes.
        </p>
      </div>

      <div className="pt-1 text-center">
        <Link
          href="/login"
          className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          <ArrowLeftIcon className="size-4" aria-hidden="true" />
          <span>Back to Sign In</span>
        </Link>
      </div>
    </form>
  )
}
