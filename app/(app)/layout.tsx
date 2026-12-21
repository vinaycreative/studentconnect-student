import { StudentAppShell } from "@/components/layout"
import { ProtectedRoute } from "@/features/auth"

export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <ProtectedRoute>
      <StudentAppShell>{children}</StudentAppShell>
    </ProtectedRoute>
  )
}
