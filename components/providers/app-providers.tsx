"use client"

import * as React from "react"

import { QueryProvider } from "@/components/providers/query-provider"
import { ThemeProvider } from "@/components/providers/theme-provider"
import { Toaster } from "@/components/ui/sonner"
import { StudentAuthProvider } from "@/features/auth/components/auth-provider"

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <QueryProvider>
        <StudentAuthProvider>
          {children}
          <Toaster />
        </StudentAuthProvider>
      </QueryProvider>
    </ThemeProvider>
  )
}
