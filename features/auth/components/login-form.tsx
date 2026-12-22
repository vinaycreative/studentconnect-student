"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { zodResolver } from "@hookform/resolvers/zod"
import {
  AlertCircleIcon,
  InfoIcon,
  Loader2Icon,
  UserIcon,
} from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { PasswordField } from "@/features/auth/components/password-field"
import {
  getSafeNextPath,
  getSessionNoticeMessage,
  isSessionReasonParam,
  mapStudentAuthError,
} from "@/features/auth/errors"
import {
  useLoginMutation,
  useStudentAuth,
} from "@/features/auth/hooks/use-student-auth"
import { loginFormSchema } from "@/features/auth/schema"
import { bootstrapStudentSession } from "@/features/auth/session-manager"
import type { LoginFormValues } from "@/features/auth/types"

export function LoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { isAuthenticated, sessionEndReason } = useStudentAuth()
  const loginMutation = useLoginMutation()
  const [formError, setFormError] = React.useState<string | null>(null)

  const nextPath = getSafeNextPath(searchParams.get("next"))
  const reasonParam = isSessionReasonParam(searchParams.get("reason"))
  const manualSignIn = searchParams.get("manual") === "1"
  const [isCheckingSession, setIsCheckingSession] = React.useState(
    !manualSignIn
  )
  const sessionNotice = getSessionNoticeMessage(reasonParam ?? sessionEndReason)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      identifier: "",
      password: "",
    },
  })

  React.useEffect(() => {
    if (manualSignIn) {
      return
    }
    let active = true
    void bootstrapStudentSession({ requireCheck: false }).then((result) => {
      if (!active) {
        return
      }
      if (result.status === "authenticated") {
        router.replace(nextPath)
        return
      }
      setIsCheckingSession(false)
    })
    return () => {
      active = false
    }
  }, [manualSignIn, nextPath, router])

  React.useEffect(() => {
    if (isAuthenticated && !isCheckingSession) {
      router.replace(nextPath)
    }
  }, [isAuthenticated, isCheckingSession, nextPath, router])

  const onSubmit = async (values: LoginFormValues) => {
    setFormError(null)
    try {
      await loginMutation.mutateAsync({
        identifier: values.identifier.trim(),
        password: values.password,
      })
      toast.success("Signed in successfully")
      router.replace(nextPath)
    } catch (error) {
      setFormError(
        mapStudentAuthError(error, "Unable to sign in. Please try again.")
      )
    }
  }

  const busy = isSubmitting || loginMutation.isPending

  if (isCheckingSession) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-3 py-8 text-sm text-muted-foreground"
        role="status"
        aria-live="polite"
      >
        <Loader2Icon
          className="size-5 animate-spin text-primary"
          aria-hidden="true"
        />
        <span>Checking your session...</span>
      </div>
    )
  }

  return (
    <form
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="space-y-4"
      aria-busy={busy}
    >
      {sessionNotice && !formError ? (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-warning/25 bg-warning-soft px-3.5 py-3 text-sm text-warning-soft-foreground"
        >
          <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{sessionNotice}</p>
        </div>
      ) : null}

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
          htmlFor="login-identifier"
          className="text-sm font-medium text-foreground"
        >
          Login code or verified email
        </Label>
        <div className="relative">
          <UserIcon
            className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <Input
            id="login-identifier"
            type="text"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="e.g. SC7A9E... or student@example.com"
            disabled={busy}
            aria-invalid={Boolean(errors.identifier) || undefined}
            aria-describedby={
              errors.identifier ? "login-identifier-error" : undefined
            }
            className="pl-10"
            {...register("identifier")}
          />
        </div>
        {errors.identifier ? (
          <p
            id="login-identifier-error"
            role="alert"
            className="text-xs font-medium text-error"
          >
            {errors.identifier.message}
          </p>
        ) : null}
      </div>

      <PasswordField
        id="login-password"
        label="Password"
        autoComplete="current-password"
        placeholder="Enter your password"
        disabled={busy}
        error={errors.password?.message}
        {...register("password")}
      />

      <Button type="submit" size="lg" disabled={busy} className="mt-2 w-full">
        {busy ? (
          <>
            <Loader2Icon className="size-4 animate-spin" aria-hidden="true" />
            <span>Signing In...</span>
          </>
        ) : (
          <span>Sign In</span>
        )}
      </Button>

      <div className="flex flex-col items-center gap-3 pt-2 text-center">
        <Link
          href="/forgot-password"
          className="rounded-md px-2 py-1 text-sm font-medium text-primary underline-offset-4 transition-colors outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring/40"
        >
          Forgot your password?
        </Link>
        <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
          New to StudentConnect? Student portal accounts are activated by your
          institute. Check your email for an activation link.
        </p>
      </div>
    </form>
  )
}
