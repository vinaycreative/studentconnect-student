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
import { useActivateAccountMutation } from "@/features/auth/hooks/use-student-auth"
import {
  activateAccountFormSchema,
  activationTokenSchema,
  STUDENT_PASSWORD_MIN_LENGTH,
} from "@/features/auth/schema"
import type { ActivateAccountFormValues } from "@/features/auth/types"
import { cn } from "@/lib/utils"

export function ActivateAccountForm() {
  const searchParams = useSearchParams()
  const rawToken = searchParams.get("token")?.trim() ?? ""
  const tokenCheck = activationTokenSchema.safeParse(rawToken)
  const activateMutation = useActivateAccountMutation()

  const [formError, setFormError] = React.useState<string | null>(null)
  const [tokenInvalidError, setTokenInvalidError] = React.useState<
    string | null
  >(null)
  const [activated, setActivated] = React.useState(false)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ActivateAccountFormValues>({
    resolver: zodResolver(activateAccountFormSchema),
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
            Activation link required
          </h2>
          <p className="text-sm text-muted-foreground">
            {rawToken
              ? "This activation link appears incomplete or malformed. Open the full link from your institute activation email or request a new one."
              : "No activation token was found in this link. Open the link sent to your email by your institute to set your initial password."}
          </p>
        </div>
        <div className="space-y-2.5 pt-1">
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "w-full"
            )}
          >
            <span>Go to Sign In</span>
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    )
  }

  if (activated) {
    return (
      <div className="space-y-5 text-center" role="status" aria-live="polite">
        <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-success-soft text-success-soft-foreground">
          <CheckCircle2Icon className="size-7" aria-hidden="true" />
        </div>
        <div className="space-y-1.5">
          <h2 className="text-lg font-semibold text-foreground">
            Account activated
          </h2>
          <p className="text-sm text-muted-foreground">
            Your password has been saved. Sign in with your student login code
            or verified email and the password you just created.
          </p>
        </div>
        <Link
          href="/login"
          className={cn(
            buttonVariants({ variant: "default", size: "lg" }),
            "w-full"
          )}
        >
          <span>Continue to Sign In</span>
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
            Activation link unavailable
          </h2>
          <p className="text-sm text-muted-foreground">{tokenInvalidError}</p>
          <p className="text-xs text-muted-foreground">
            Activation links expire after 24 hours and can only be used once.
          </p>
        </div>
        <div className="space-y-2.5 pt-1">
          <Link
            href="/login"
            className={cn(
              buttonVariants({ variant: "default", size: "lg" }),
              "w-full"
            )}
          >
            <span>Go to Sign In</span>
            <ArrowRightIcon className="size-4" aria-hidden="true" />
          </Link>
          <Button
            type="button"
            variant="secondary"
            size="default"
            className="w-full"
            onClick={() => setTokenInvalidError(null)}
          >
            Try Again
          </Button>
        </div>
      </div>
    )
  }

  const onSubmit = async (values: ActivateAccountFormValues) => {
    setFormError(null)
    try {
      await activateMutation.mutateAsync({
        token: tokenCheck.data,
        password: values.password,
      })
      setActivated(true)
      toast.success("Account activated successfully")
    } catch (error) {
      const code =
        error && typeof error === "object" && "code" in error
          ? String((error as { code?: unknown }).code ?? "")
          : ""
      const message = mapStudentAuthError(
        error,
        "Unable to activate your account. Please try again."
      )
      if (code === "ACTIVATION_INVALID") {
        setTokenInvalidError(message)
        return
      }
      setFormError(message)
    }
  }

  const busy = isSubmitting || activateMutation.isPending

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
        id="activate-password"
        label="New password"
        autoComplete="new-password"
        placeholder={`At least ${STUDENT_PASSWORD_MIN_LENGTH} characters`}
        hint={`Use ${STUDENT_PASSWORD_MIN_LENGTH}–128 characters.`}
        disabled={busy}
        error={errors.password?.message}
        {...register("password")}
      />

      <PasswordField
        id="activate-confirm-password"
        label="Confirm password"
        autoComplete="new-password"
        placeholder="Re-enter your password"
        disabled={busy}
        error={errors.confirmPassword?.message}
        {...register("confirmPassword")}
      />

      <Button type="submit" size="lg" disabled={busy} className="mt-2 w-full">
        {busy ? (
          <>
            <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
            <span>Activating Account...</span>
          </>
        ) : (
          <span>Set Password & Activate</span>
        )}
      </Button>

      <div className="pt-2 text-center">
        <Link
          href="/login"
          className="rounded-md px-2 py-1 text-sm font-medium text-primary underline-offset-4 outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          Already activated? Sign in
        </Link>
      </div>
    </form>
  )
}
