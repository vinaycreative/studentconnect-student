"use client"

import * as React from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  AlertCircleIcon,
  ArrowRightIcon,
  CheckCircle2Icon,
  KeyRoundIcon,
  Loader2Icon,
} from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button, buttonVariants } from "@/components/ui/button"
import { PasswordField } from "@/features/auth/components/password-field"
import { mapStudentAuthError } from "@/features/auth/errors"
import { useResetPasswordMutation } from "@/features/auth/hooks/use-student-auth"
import {
  resetPasswordFormSchema,
  resetTokenSchema,
  STUDENT_PASSWORD_MIN_LENGTH,
} from "@/features/auth/schema"
import type { ResetPasswordFormValues } from "@/features/auth/types"
import { cn } from "@/lib/utils"

export function ResetPasswordForm() {
  const searchParams = useSearchParams()
  const rawToken = searchParams.get("token")?.trim() ?? ""
  const tokenCheck = resetTokenSchema.safeParse(rawToken)
  const resetMutation = useResetPasswordMutation()

  const [formError, setFormError] = React.useState<string | null>(null)
  const [tokenInvalidError, setTokenInvalidError] = React.useState<
    string | null
  >(null)
  const [resetDone, setResetDone] = React.useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  })

  if (!tokenCheck.success) {
    return (
      <div className="space-y-5 text-center">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-error-soft text-error-soft-foreground">
          <KeyRoundIcon className="size-6" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-foreground">
            Reset link required
          </h2>
          <p className="text-sm text-muted-foreground">
            {rawToken
              ? "This password reset link is incomplete or invalid. Request a new link using your verified email address."
              : "No password reset token was found in this link. Open the full link from your email or request a new one below."}
          </p>
        </div>
        <div className="space-y-2.5 pt-1">
          <Link
            href="/forgot-password"
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "w-full"
            )}
          >
            <span>Request New Reset Link</span>
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "secondary", size: "default" }),
              "w-full"
            )}
          >
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    )
  }

  if (resetDone) {
    return (
      <div className="space-y-5 text-center" role="status" aria-live="polite">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-success-soft text-success-soft-foreground">
          <CheckCircle2Icon className="size-7" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-foreground">
            Password updated
          </h2>
          <p className="text-sm text-muted-foreground">
            Your password has been changed and any previous active sessions have
            been signed out for security. Sign in with your new password to
            continue.
          </p>
        </div>
        <Link
          href="/login"
          className={cn(
            buttonVariants({ variant: "default", size: "lg" }),
            "w-full"
          )}
        >
          <span>Sign In</span>
          <ArrowRightIcon className="size-4" aria-hidden="true" />
        </Link>
      </div>
    )
  }

  if (tokenInvalidError) {
    return (
      <div className="space-y-5 text-center" role="alert">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-error-soft text-error-soft-foreground">
          <AlertCircleIcon className="size-7" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-foreground">
            Reset link expired or invalid
          </h2>
          <p className="text-sm text-muted-foreground">{tokenInvalidError}</p>
          <p className="text-xs text-muted-foreground">
            Password reset links expire after 1 hour and can only be used once.
          </p>
        </div>
        <div className="space-y-2.5 pt-1">
          <Link
            href="/forgot-password"
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "w-full"
            )}
          >
            <span>Request New Reset Link</span>
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </Link>
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "secondary", size: "default" }),
              "w-full"
            )}
          >
            <span>Back to Sign In</span>
          </Link>
        </div>
      </div>
    )
  }

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setFormError(null)
    try {
      await resetMutation.mutateAsync({
        token: tokenCheck.data,
        password: values.password,
      })
      setResetDone(true)
      toast.success("Password updated successfully")
    } catch (error) {
      const code =
        error && typeof error === "object" && "code" in error
          ? String((error as { code?: unknown }).code ?? "")
          : ""
      const message = mapStudentAuthError(
        error,
        "Unable to reset your password. Please try again."
      )
      if (code === "RESET_INVALID") {
        setTokenInvalidError(message)
        return
      }
      setFormError(message)
    }
  }

  const busy = isSubmitting || resetMutation.isPending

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

      <PasswordField
        id="reset-password"
        label="New password"
        autoComplete="new-password"
        placeholder={`At least ${STUDENT_PASSWORD_MIN_LENGTH} characters`}
        hint={`Use ${STUDENT_PASSWORD_MIN_LENGTH}–128 characters. All other sessions will be signed out.`}
        disabled={busy}
        error={errors.password?.message}
        {...register("password")}
      />

      <PasswordField
        id="reset-confirm-password"
        label="Confirm new password"
        autoComplete="new-password"
        placeholder="Re-enter your new password"
        disabled={busy}
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />

      <Button type="submit" size="lg" disabled={busy} className="mt-2 w-full">
        {busy ? (
          <>
            <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
            <span>Updating Password...</span>
          </>
        ) : (
          <span>Reset Password</span>
        )}
      </Button>

      <div className="pt-2 text-center">
        <Link
          href="/login"
          className="rounded-md px-2 py-1 text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          Back to Sign In
        </Link>
      </div>
    </form>
  )
}
