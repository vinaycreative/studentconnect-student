import type { Metadata } from "next"

import { AnnouncementDetailView } from "@/features/notifications/components/announcement-detail-view"

export const instant = false

export const metadata: Metadata = {
  title: "Announcement — StudentConnect Student Portal",
}

export default async function AnnouncementDetailPage({
  params,
}: {
  params: Promise<{ announcementId: string }>
}) {
  const { announcementId } = await params
  return <AnnouncementDetailView announcementId={announcementId} />
}
