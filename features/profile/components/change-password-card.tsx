"use client"

import * as React from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { KeyRoundIcon, Loader2Icon } from "lucide-react"
import { useForm } from "react-hook-form"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { PasswordField } from "@/features/auth/components/password-field"
import { STUDENT_PASSWORD_MIN_LENGTH } from "@/features/auth/schema"
import { useChangePasswordMutation } from "@/features/profile/hooks/use-profile-account"
import { changePasswordFormSchema } from "@/features/profile/schema"
import type { ChangePasswordFormValues } from "@/features/profile/types"
import { mapChangePasswordError } from "@/features/profile/utils"

export function ChangePasswordCard() {
  const changePasswordMutation = useChangePasswordMutation()
  const [formError, setFormError] = React.useState<string | null>(null)

  const form = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  })

  const onSubmit = async (values: ChangePasswordFormValues) => {
    setFormError(null)
    try {
      await changePasswordMutation.mutateAsync({
        current_password: values.currentPassword,
        new_password: values.newPassword,
      })
      form.reset()
      toast.success("Password updated", {
        description: "Other active sessions have been signed out.",
      })
    } catch (error) {
      setFormError(mapChangePasswordError(error))
    }
  }

  return (
    <Card aria-labelledby="change-password-title">
      <CardHeader>
        <div className="flex items-center gap-2.5">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-purple-soft text-purple-soft-foreground"
            aria-hidden="true"
          >
            <KeyRoundIcon className="size-4" />
          </div>
          <div className="min-w-0">
            <CardTitle id="change-password-title">Change Password</CardTitle>
            <CardDescription className="text-xs">
              Keeps this device signed in and signs out other sessions
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <form
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
          className="space-y-3.5"
        >
          {formError ? (
            <div
              role="alert"
              className="rounded-xl border border-error/25 bg-error-soft px-3.5 py-2.5 text-xs font-medium text-error-soft-foreground"
            >
              {formError}
            </div>
          ) : null}

          <PasswordField
            id="profile-current-password"
            label="Current password"
            autoComplete="current-password"
            placeholder="Enter current password"
            disabled={changePasswordMutation.isPending}
            error={form.formState.errors.currentPassword?.message}
            {...form.register("currentPassword")}
          />

          <PasswordField
            id="profile-new-password"
            label="New password"
            autoComplete="new-password"
            placeholder={`At least ${STUDENT_PASSWORD_MIN_LENGTH} characters`}
            hint={`Use ${STUDENT_PASSWORD_MIN_LENGTH}–128 characters.`}
            disabled={changePasswordMutation.isPending}
            error={form.formState.errors.newPassword?.message}
            {...form.register("newPassword")}
          />

          <PasswordField
            id="profile-confirm-password"
            label="Confirm new password"
            autoComplete="new-password"
            placeholder="Re-enter new password"
            disabled={changePasswordMutation.isPending}
            error={form.formState.errors.confirmPassword?.message}
            {...form.register("confirmPassword")}
          />

          <Button
            type="submit"
            disabled={changePasswordMutation.isPending}
            className="w-full"
          >
            {changePasswordMutation.isPending ? (
              <>
                <Loader2Icon
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
                <span>Updating password...</span>
              </>
            ) : (
              <span>Update Password</span>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
