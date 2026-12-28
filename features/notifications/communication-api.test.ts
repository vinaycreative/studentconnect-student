import assert from "node:assert/strict"
import { afterEach, beforeEach, describe, it } from "node:test"
import type { AxiosAdapter, InternalAxiosRequestConfig } from "axios"
import { AxiosError, AxiosHeaders } from "axios"

import {
  configureHttpAuth,
  configureHttpInstitute,
  http,
  HttpError,
} from "@/lib/http"
import {
  getCommunicationConsentStatus,
  getCommunicationPreferences,
  getEffectiveCommunicationPreferences,
  getNotificationUnreadCount,
  getStudentAnnouncementAttachmentUrl,
  getStudentAnnouncementDetail,
  getStudentAnnouncements,
  getStudentNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
  markSelectedNotificationsAsRead,
  updateCommunicationPreferences,
} from "@/features/notifications/api"
import { notificationsQueryKeys } from "@/features/notifications/query-keys"
import {
  communicationPreferencesPatchSchema,
  notificationListParamsSchema,
} from "@/features/notifications/schema"

const INSTITUTE_A = "8b05f173-9738-4dc7-bd91-6ed5bb3f010a"
const INSTITUTE_B = "11111111-2222-4333-8444-555555555555"
const NOTIFICATION_ID = "f1f3ec3b-85a8-4ee1-a886-e60b24ac693a"
const ANNOUNCEMENT_ID = "9701edca-485d-4f90-8f80-d4a068273002"
const FILE_ID = "9f41c75d-f82b-449c-a216-33052f494c00"
const AUTH_ID_1 = "aaaa1111-bbbb-4ccc-8ddd-eeee11111111"
const AUTH_ID_2 = "ffff2222-cccc-4ddd-8eee-aaaa22222222"

type RecordedRequest = {
  method: string | undefined
  url: string | undefined
  params: unknown
  data: unknown
  authHeader: string | undefined
}

let originalAdapter: AxiosAdapter | undefined
let recorded: RecordedRequest[] = []
let activeInstituteId: string | null = INSTITUTE_A
let activeToken: string | null = "test-student-jwt"
let isTransitioning = false
let epoch = 1

function installMockAdapter(
  handler: (
    config: InternalAxiosRequestConfig
  ) =>
    | { status?: number; data: unknown }
    | Promise<{ status?: number; data: unknown }>
) {
  http.defaults.adapter = async (config) => {
    const headers = AxiosHeaders.from(config.headers)
    recorded.push({
      method: config.method,
      url: config.url,
      params: config.params,
      data: typeof config.data === "string" ? JSON.parse(config.data) : config.data,
      authHeader: headers.get("Authorization") as string | undefined,
    })
    const result = await handler(config)
    const status = result.status ?? 200
    return {
      data: result.data,
      status,
      statusText: String(status),
      headers: {},
      config,
    }
  }
}

function installErrorAdapter(status: number, code: string, message: string) {
  http.defaults.adapter = async (config) => {
    const headers = AxiosHeaders.from(config.headers)
    recorded.push({
      method: config.method,
      url: config.url,
      params: config.params,
      data: typeof config.data === "string" ? JSON.parse(config.data) : config.data,
      authHeader: headers.get("Authorization") as string | undefined,
    })
    throw new AxiosError(message, code, config, undefined, {
      status,
      statusText: String(status),
      data: { error: { code, message } },
      headers: {},
      config,
    })
  }
}

beforeEach(() => {
  originalAdapter = http.defaults.adapter as AxiosAdapter | undefined
  recorded = []
  activeInstituteId = INSTITUTE_A
  activeToken = "test-student-jwt"
  isTransitioning = false
  epoch = 1

  configureHttpAuth({
    getAccessToken: () => activeToken,
    refreshAccessToken: async () => null,
  })
  configureHttpInstitute({
    getActiveInstituteId: () => activeInstituteId,
    isTransitioning: () => isTransitioning,
    getInstituteEpoch: () => epoch,
    getRequestSignal: () => undefined,
  })
})

afterEach(() => {
  http.defaults.adapter = originalAdapter
  configureHttpAuth(null)
  configureHttpInstitute(null)
})

describe("Notifications API", () => {
  it("constructs list query params including unread_only and parses pagination", async () => {
    installMockAdapter(() => ({
      data: {
        data: {
          notifications: [
            {
              id: NOTIFICATION_ID,
              institute_id: INSTITUTE_A,
              notification_type: "payment_confirmed",
              category: "payment_confirmed",
              title: "Payment confirmed",
              message: "Your payment was recorded.",
              action_data: {
                resource_type: "payment",
                resource_id: FILE_ID,
                action: "view",
              },
              read_at: null,
              created_at: "2026-12-28T10:00:00.000Z",
              expires_at: null,
            },
          ],
        },
        pagination: { total: 1, limit: 10, offset: 0 },
      },
    }))

    const result = await getStudentNotifications({
      institute_id: INSTITUTE_A,
      category: "payment_confirmed",
      read_status: "unread",
      unread_only: true,
      limit: 10,
      offset: 0,
    })

    assert.equal(result.notifications.length, 1)
    assert.equal(result.notifications[0]?.notification_type, "payment_confirmed")
    assert.deepEqual(result.pagination, { total: 1, limit: 10, offset: 0 })
    assert.equal(recorded[0]?.url, "/student/notifications")
    assert.equal(recorded[0]?.authHeader, "Bearer test-student-jwt")
    assert.deepEqual(recorded[0]?.params, {
      institute_id: INSTITUTE_A,
      category: "payment_confirmed",
      read_status: "unread",
      unread_only: "true",
      limit: 10,
      offset: 0,
    })
  })

  it("rejects combining unread_only=true with read_status=read before dispatch", async () => {
    const parsed = notificationListParamsSchema.safeParse({
      read_status: "read",
      unread_only: true,
    })
    assert.equal(parsed.success, false)

    await assert.rejects(() =>
      getStudentNotifications({ read_status: "read", unread_only: true })
    )
    assert.equal(recorded.length, 0)
  })

  it("fetches unread count with optional institute_id and category", async () => {
    installMockAdapter(() => ({
      data: {
        data: {
          unread_count: 3,
          institutes: [{ institute_id: INSTITUTE_A, unread_count: 3 }],
        },
      },
    }))

    const result = await getNotificationUnreadCount(
      INSTITUTE_A,
      undefined,
      "payment_confirmed"
    )

    assert.equal(result.unread_count, 3)
    assert.equal(recorded[0]?.url, "/student/notifications/unread-count")
    assert.deepEqual(recorded[0]?.params, {
      institute_id: INSTITUTE_A,
      category: "payment_confirmed",
    })
  })

  it("marks a single notification as read", async () => {
    installMockAdapter(() => ({
      data: {
        data: {
          notification: {
            id: NOTIFICATION_ID,
            read_at: "2026-12-28T11:00:00.000Z",
          },
        },
      },
    }))

    const result = await markNotificationAsRead(NOTIFICATION_ID, INSTITUTE_A)
    assert.equal(result.id, NOTIFICATION_ID)
    assert.equal(recorded[0]?.method, "patch")
    assert.equal(
      recorded[0]?.url,
      `/student/notifications/${NOTIFICATION_ID}/read`
    )
    assert.deepEqual(recorded[0]?.params, { institute_id: INSTITUTE_A })
  })

  it("marks selected notifications and all notifications as read", async () => {
    installMockAdapter(() => ({
      data: { data: { updated_count: 2 } },
    }))

    const selected = await markSelectedNotificationsAsRead(
      [NOTIFICATION_ID],
      INSTITUTE_A
    )
    assert.equal(selected.updated_count, 2)
    assert.equal(recorded[0]?.method, "post")
    assert.equal(recorded[0]?.url, "/student/notifications/read")
    assert.deepEqual(recorded[0]?.data, {
      notification_ids: [NOTIFICATION_ID],
      institute_id: INSTITUTE_A,
    })

    const all = await markAllNotificationsAsRead(INSTITUTE_A)
    assert.equal(all.updated_count, 2)
    assert.equal(recorded[1]?.method, "post")
    assert.equal(recorded[1]?.url, "/student/notifications/read-all")
    assert.deepEqual(recorded[1]?.params, { institute_id: INSTITUTE_A })
  })
})

describe("Announcements API", () => {
  it("lists announcements with pagination inside data", async () => {
    installMockAdapter(() => ({
      data: {
        data: {
          announcements: [
            {
              id: ANNOUNCEMENT_ID,
              title: "Schedule update",
              content: "Classes resume Monday.",
              priority: "important",
              published_at: "2026-12-28T10:00:00.000Z",
              expires_at: null,
              corrected_from_announcement_id: null,
              attachments: [
                {
                  file_id: FILE_ID,
                  original_filename: "schedule.pdf",
                  mime_type: "application/pdf",
                  size_bytes: 48210,
                },
              ],
            },
          ],
          pagination: { limit: 20, offset: 0, total: 1, has_more: false },
        },
      },
    }))

    const result = await getStudentAnnouncements(INSTITUTE_A, {
      limit: 20,
      offset: 0,
    })

    assert.equal(result.announcements.length, 1)
    assert.equal(result.announcements[0]?.priority, "important")
    assert.equal(result.pagination.has_more, false)
    assert.equal(
      recorded[0]?.url,
      `/student/institutes/${INSTITUTE_A}/announcements`
    )
    assert.deepEqual(recorded[0]?.params, { limit: 20, offset: 0 })
  })

  it("fetches announcement detail including publication_revision", async () => {
    installMockAdapter(() => ({
      data: {
        data: {
          announcement: {
            id: ANNOUNCEMENT_ID,
            title: "Schedule update",
            content: "Classes resume Monday.",
            priority: "normal",
            published_at: "2026-12-28T10:00:00.000Z",
            expires_at: null,
            corrected_from_announcement_id: null,
            publication_revision: 2,
            attachments: [],
          },
        },
      },
    }))

    const detail = await getStudentAnnouncementDetail(
      INSTITUTE_A,
      ANNOUNCEMENT_ID
    )
    assert.equal(detail.publication_revision, 2)
    assert.equal(
      recorded[0]?.url,
      `/student/institutes/${INSTITUTE_A}/announcements/${ANNOUNCEMENT_ID}`
    )
  })

  it("requests signed attachment URL", async () => {
    installMockAdapter(() => ({
      data: {
        data: {
          url: "https://storage.example.com/signed/schedule.pdf?token=abc",
          expires_in_seconds: 60,
        },
      },
    }))

    const signed = await getStudentAnnouncementAttachmentUrl(
      INSTITUTE_A,
      ANNOUNCEMENT_ID,
      FILE_ID
    )
    assert.equal(signed.expires_in_seconds, 60)
    assert.equal(
      recorded[0]?.url,
      `/student/institutes/${INSTITUTE_A}/announcements/${ANNOUNCEMENT_ID}/attachments/${FILE_ID}`
    )
  })
})

describe("Communication Preferences & Consent API", () => {
  it("fetches and patches personal preferences", async () => {
    installMockAdapter((config) => {
      if (config.method === "patch") {
        return {
          data: {
            data: {
              version: 1,
              updated_at: "2026-12-28T12:00:00.000Z",
              channels: { in_app: true, email: false },
              categories: { fees: true },
            },
          },
        }
      }
      return {
        data: {
          data: {
            version: 1,
            updated_at: null,
            channels: {},
            categories: {},
          },
        },
      }
    })

    const initial = await getCommunicationPreferences(INSTITUTE_A)
    assert.equal(initial.version, 1)

    const updated = await updateCommunicationPreferences(INSTITUTE_A, {
      channels: { email: false },
    })
    assert.equal(updated.channels.email, false)
    assert.equal(recorded[1]?.method, "patch")
    assert.deepEqual(recorded[1]?.data, { channels: { email: false } })
  })

  it("rejects empty preference patches client-side", async () => {
    assert.equal(communicationPreferencesPatchSchema.safeParse({}).success, false)
    await assert.rejects(() => updateCommunicationPreferences(INSTITUTE_A, {}))
    assert.equal(recorded.length, 0)
  })

  it("fetches effective availability and read-only consent status", async () => {
    installMockAdapter((config) => {
      if (config.url?.endsWith("/effective")) {
        return {
          data: {
            data: {
              category: "fees",
              channels: [
                { channel: "in_app", status: "available", reason: null },
                {
                  channel: "email",
                  status: "unavailable",
                  reason: "external_delivery_unavailable",
                },
                {
                  channel: "sms",
                  status: "deferred",
                  reason: "quiet_hours",
                  available_at: "2026-12-29T03:00:00.000Z",
                },
              ],
            },
          },
        }
      }
      return {
        data: {
          data: {
            channel: "email",
            category: "fees",
            contacts: [
              {
                contact_ref: "a".repeat(64),
                state: "missing",
                effective_at: null,
              },
            ],
          },
        },
      }
    })

    const effective = await getEffectiveCommunicationPreferences(
      INSTITUTE_A,
      "fees"
    )
    assert.equal(effective.channels[0]?.status, "available")
    assert.equal(effective.channels[2]?.status, "deferred")
    assert.deepEqual(recorded[0]?.params, { category: "fees" })

    const consent = await getCommunicationConsentStatus(INSTITUTE_A, {
      channel: "email",
      category: "fees",
    })
    assert.equal(consent.contacts[0]?.state, "missing")
    assert.deepEqual(recorded[1]?.params, {
      channel: "email",
      category: "fees",
    })
  })
})

describe("Session Isolation & Error Handling", () => {
  it("blocks institute-scoped requests when active institute mismatches", async () => {
    activeInstituteId = INSTITUTE_B
    installMockAdapter(() => ({ data: { data: {} } }))

    await assert.rejects(
      () => getStudentAnnouncements(INSTITUTE_A),
      (err: unknown) =>
        err instanceof HttpError && err.code === "INSTITUTE_CONTEXT_MISMATCH"
    )
    assert.equal(recorded.length, 0)
  })

  it("blocks institute-scoped requests when no active institute is selected", async () => {
    activeInstituteId = null
    installMockAdapter(() => ({ data: { data: {} } }))

    await assert.rejects(
      () => getCommunicationPreferences(INSTITUTE_A),
      (err: unknown) =>
        err instanceof HttpError && err.code === "INSTITUTE_CONTEXT_MISSING"
    )
    assert.equal(recorded.length, 0)
  })

  it("preserves backend error status and code via HttpError", async () => {
    installErrorAdapter(404, "NOTIFICATION_NOT_FOUND", "Notification not found")

    await assert.rejects(
      () => markNotificationAsRead(NOTIFICATION_ID, INSTITUTE_A),
      (err: unknown) =>
        err instanceof HttpError &&
        err.status === 404 &&
        err.code === "NOTIFICATION_NOT_FOUND"
    )
  })

  it("scopes query keys by authId and instituteId with isolated sibling subtrees", () => {
    const notifKey = notificationsQueryKeys.list(AUTH_ID_1, INSTITUTE_A, {
      unread_only: true,
    })
    const otherUserNotifKey = notificationsQueryKeys.list(AUTH_ID_2, INSTITUTE_A)
    const annKey = notificationsQueryKeys.announcementsList(AUTH_ID_1, INSTITUTE_A)
    const prefKey = notificationsQueryKeys.preferences(AUTH_ID_1, INSTITUTE_A)
    const effKey = notificationsQueryKeys.effectivePreferences(
      AUTH_ID_1,
      INSTITUTE_A,
      "fees"
    )

    assert.equal(notifKey[0], "student")
    assert.equal(notifKey[1], "institute-scoped")
    assert.equal(notifKey[2], AUTH_ID_1)
    assert.equal(otherUserNotifKey[2], AUTH_ID_2)
    assert.equal(annKey[4], "announcements")
    assert.equal(prefKey[4], "communication-preferences")
    assert.equal(effKey[4], "communication-preferences")
    assert.equal(effKey[5], "effective")
    assert.notDeepEqual(
      notificationsQueryKeys.root(AUTH_ID_1, INSTITUTE_A),
      notificationsQueryKeys.announcementsRoot(AUTH_ID_1, INSTITUTE_A)
    )
  })
})
