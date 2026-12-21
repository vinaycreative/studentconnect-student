"use client"

import { ArrowLeftRightIcon, Loader2Icon, LogOutIcon } from "lucide-react"

import { ThemeModeSwitcher } from "@/components/common/theme-mode-switcher"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

type AccountPreferencesCardProps = {
  canSwitchInstitute: boolean
  isLoggingOut: boolean
  onSwitchInstitute: () => void
  onLogout: () => void
}

export function AccountPreferencesCard({
  canSwitchInstitute,
  isLoggingOut,
  onSwitchInstitute,
  onLogout,
}: AccountPreferencesCardProps) {
  return (
    <Card aria-labelledby="account-preferences-title">
      <CardHeader>
        <CardTitle id="account-preferences-title">
          Appearance &amp; Account
        </CardTitle>
        <CardDescription className="text-xs">
          Theme preference, institute access, and sign out
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-muted-foreground">Theme</p>
          <ThemeModeSwitcher className="w-full justify-between sm:w-auto sm:justify-start" />
        </div>

        <div className="flex flex-col gap-2 border-t border-border pt-3">
          {canSwitchInstitute ? (
            <Button
              type="button"
              variant="secondary"
              onClick={onSwitchInstitute}
              className="w-full justify-center"
            >
              <ArrowLeftRightIcon className="size-4" aria-hidden="true" />
              <span>Switch Institute</span>
            </Button>
          ) : null}

          <Button
            type="button"
            variant="outline"
            onClick={onLogout}
            disabled={isLoggingOut}
            className="w-full justify-center text-destructive hover:bg-error-soft hover:text-error-soft-foreground"
          >
            {isLoggingOut ? (
              <>
                <Loader2Icon
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
                <span>Signing out...</span>
              </>
            ) : (
              <>
                <LogOutIcon className="size-4" aria-hidden="true" />
                <span>Sign Out</span>
              </>
            )}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
