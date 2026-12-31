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
  studentInstituteContextResponseSchema,
  studentInstitutesResponseSchema,
} from "@/features/institutes/schema"
import {
  assertInstituteWritable,
  getInstituteAccessState,
  isInstituteAccessDeniedError,
  isInstituteReadable,
  isInstituteWritable,
} from "@/features/institutes/access"
import { mapInstituteContextError } from "@/features/institutes/errors"
import { getStudentInstituteContext } from "@/features/institutes/api"
import {
  mapAssignmentError,
  mapSubmissionError,
} from "@/features/assignments/utils"
import { mapAttemptError } from "@/features/exams/attempt-utils"
import { mapPracticeError } from "@/features/practice/utils"
import type { StudentInstituteContext } from "@/features/institutes/types"

const INSTITUTE_A = "8b05f173-9738-4dc7-bd91-6ed5bb3f010a"
const INSTITUTE_B = "11111111-2222-4333-8444-555555555555"
const STUDENT_A = "aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeee1111"

function makeContext(
  instituteId: string,
  accessMode: "full" | "read_only",
  restrictionReason: "INSTITUTE_SUBSCRIPTION_EXPIRED" | null = accessMode === "read_only"
    ? "INSTITUTE_SUBSCRIPTION_EXPIRED"
    : null
): StudentInstituteContext {
  return {
    institute: {
      id: instituteId,
      name: instituteId === INSTITUTE_A ? "Alpha Academy" : "Beta Institute",
      timezone: "Asia/Kolkata",
      branding: {
        logo_url: null,
        primary_color: "#4F46E5",
        secondary_color: null,
        accent_color: null,
      },
    },
    student: {
      id: STUDENT_A,
      student_code: "STU-001",
      first_name: "Asha",
      last_name: "Rao",
      photo_url: null,
    },
    enrollments: [],
    entitlements: [
      {
        feature_key: "student_portal.enabled",
        is_enabled: true,
        limit_value: null,
        unlimited: false,
      },
    ],
    access_mode: accessMode,
    restriction_reason: restrictionReason,
  }
}

describe("SUB-QA-03 institute subscription schemas", () => {
  it("parses full, read_only, and denied discovery memberships and strips commercial fields", () => {
    const parsed = studentInstitutesResponseSchema.parse({
      data: {
        institutes: [
          {
            institute_id: INSTITUTE_A,
            institute_name: "Alpha Academy",
            logo_url: null,
            student_id: STUDENT_A,
            student_code: "STU-001",
            membership_status: "active",
            portal_access_eligible: true,
            access_mode: "full",
            restriction_reason: null,
            // Commercial fields that must never survive Zod parsing
            plan_name: "Enterprise",
            subscription_price: 9999,
            subscription_id: "sub_secret",
          },
          {
            institute_id: INSTITUTE_B,
            institute_name: "Beta Institute",
            logo_url: null,
            student_id: STUDENT_A,
            student_code: "STU-002",
            membership_status: "active",
            portal_access_eligible: true,
            access_mode: "read_only",
            restriction_reason: "INSTITUTE_SUBSCRIPTION_EXPIRED",
          },
          {
            institute_id: "22222222-3333-4444-8555-666666666666",
            institute_name: "Gamma School",
            logo_url: null,
            student_id: STUDENT_A,
            student_code: "STU-003",
            membership_status: "active",
            portal_access_eligible: false,
            access_mode: "denied",
            restriction_reason: null,
          },
        ],
      },
    })

    assert.equal(parsed.data.institutes.length, 3)
    assert.equal(parsed.data.institutes[0]?.access_mode, "full")
    assert.equal(parsed.data.institutes[0]?.restriction_reason, null)
    assert.equal(parsed.data.institutes[1]?.access_mode, "read_only")
    assert.equal(
      parsed.data.institutes[1]?.restriction_reason,
      "INSTITUTE_SUBSCRIPTION_EXPIRED"
    )
    assert.equal(parsed.data.institutes[2]?.access_mode, "denied")
    assert.equal("plan_name" in parsed.data.institutes[0]!, false)
    assert.equal("subscription_price" in parsed.data.institutes[0]!, false)
    assert.equal("subscription_id" in parsed.data.institutes[0]!, false)
  })

  it("accepts full and read_only context responses and rejects denied or unknown values", () => {
    const full = studentInstituteContextResponseSchema.parse({
      data: makeContext(INSTITUTE_A, "full", null),
    })
    assert.equal(full.data.access_mode, "full")
    assert.equal(full.data.restriction_reason, null)

    const readOnly = studentInstituteContextResponseSchema.parse({
      data: makeContext(INSTITUTE_A, "read_only", "INSTITUTE_SUBSCRIPTION_EXPIRED"),
    })
    assert.equal(readOnly.data.access_mode, "read_only")
    assert.equal(
      readOnly.data.restriction_reason,
      "INSTITUTE_SUBSCRIPTION_EXPIRED"
    )

    assert.throws(() =>
      studentInstituteContextResponseSchema.parse({
        data: {
          ...makeContext(INSTITUTE_A, "full", null),
          access_mode: "denied",
        },
      })
    )

    assert.throws(() =>
      studentInstituteContextResponseSchema.parse({
        data: {
          ...makeContext(INSTITUTE_A, "read_only"),
          restriction_reason: "UNKNOWN_REASON",
        },
      })
    )
  })
})

describe("SUB-QA-03 shared access helpers", () => {
  it("evaluates full, read_only, transitioning, mismatched, and unresolved states", () => {
    const fullCtx = makeContext(INSTITUTE_A, "full")
    const readOnlyCtx = makeContext(INSTITUTE_A, "read_only")

    // Full access
    assert.equal(isInstituteReadable(fullCtx, INSTITUTE_A, false), true)
    assert.equal(isInstituteWritable(fullCtx, INSTITUTE_A, false), true)
    assert.doesNotThrow(() => assertInstituteWritable(fullCtx, INSTITUTE_A, false))

    // Read-only access: reads allowed, mutations rejected
    assert.equal(isInstituteReadable(readOnlyCtx, INSTITUTE_A, false), true)
    assert.equal(isInstituteWritable(readOnlyCtx, INSTITUTE_A, false), false)
    assert.throws(
      () => assertInstituteWritable(readOnlyCtx, INSTITUTE_A, false),
      (error: unknown) =>
        error instanceof HttpError &&
        error.status === 403 &&
        error.code === "SUBSCRIPTION_READ_ONLY"
    )

    // Mismatched institute fails closed
    assert.equal(isInstituteReadable(fullCtx, INSTITUTE_B, false), false)
    assert.equal(isInstituteWritable(fullCtx, INSTITUTE_B, false), false)
    assert.throws(
      () => assertInstituteWritable(fullCtx, INSTITUTE_B, false),
      (error: unknown) =>
        error instanceof HttpError && error.code === "INSTITUTE_CONTEXT_UNAVAILABLE"
    )

    // Transitioning fails closed
    assert.equal(isInstituteReadable(fullCtx, INSTITUTE_A, true), false)
    assert.equal(isInstituteWritable(fullCtx, INSTITUTE_A, true), false)

    // Unresolved context fails closed
    const unresolved = getInstituteAccessState({
      context: null,
      activeInstituteId: INSTITUTE_A,
      isTransitioning: false,
      isLoading: false,
      isError: false,
      error: null,
    })
    assert.equal(unresolved.accessMode, null)
    assert.equal(unresolved.canRead, false)
    assert.equal(unresolved.isWritable, false)
    assert.equal(unresolved.isAccessDenied, false)
    assert.equal(unresolved.isAccessUnresolved, true)
  })

  it("distinguishes denied errors from transient network and entitlement lookup errors", () => {
    const deniedErr = new HttpError("denied", {
      status: 403,
      code: "SUBSCRIPTION_REQUIRED",
    })
    const networkErr = new HttpError("network down", {
      status: null,
      code: "ERR_NETWORK",
    })
    const lookupErr = new HttpError("lookup failed", {
      status: 503,
      code: "ENTITLEMENT_LOOKUP_FAILED",
    })

    assert.equal(isInstituteAccessDeniedError(deniedErr), true)
    assert.equal(isInstituteAccessDeniedError(networkErr), false)
    assert.equal(isInstituteAccessDeniedError(lookupErr), false)

    const mappedDenied = mapInstituteContextError(deniedErr)
    assert.equal(mappedDenied.retryable, false)
    assert.equal(mappedDenied.title, "Institute access unavailable")
    assert.equal(/subscription|plan/i.test(mappedDenied.message), false)

    const mappedPortalDisabled = mapInstituteContextError(
      new HttpError("disabled", { status: 403, code: "STUDENT_PORTAL_DISABLED" })
    )
    assert.equal(mappedPortalDisabled.retryable, false)
    assert.equal(/subscription|plan/i.test(mappedPortalDisabled.message), false)

    const mappedNetwork = mapInstituteContextError(networkErr)
    assert.equal(mappedNetwork.retryable, true)
    assert.equal(mappedNetwork.title, "Connection issue")

    const mappedLookup = mapInstituteContextError(lookupErr)
    assert.equal(mappedLookup.retryable, true)
    assert.equal(mappedLookup.title, "Unable to verify access")
  })
})

describe("SUB-QA-03 module error mapping", () => {
  it("maps SUBSCRIPTION_READ_ONLY distinctly from generic 403 and 404", () => {
    const readOnlyErr = new HttpError("Read-only mode", {
      status: 403,
      code: "SUBSCRIPTION_READ_ONLY",
    })
    const genericForbidden = new HttpError("Forbidden", {
      status: 403,
      code: "FORBIDDEN",
    })
    const notFound = new HttpError("Not found", {
      status: 404,
      code: "NOT_FOUND",
    })

    // Assignments
    const assignReadOnly = mapAssignmentError(readOnlyErr)
    assert.equal(assignReadOnly.title, "Limited access")
    assert.equal(assignReadOnly.retryable, false)

    const assignForbidden = mapAssignmentError(genericForbidden)
    assert.equal(assignForbidden.title, "Academic access unavailable")

    const subReadOnly = mapSubmissionError(readOnlyErr)
    assert.equal(subReadOnly.title, "Limited access")
    assert.equal(subReadOnly.isLocked, true)
    assert.equal(subReadOnly.retryable, false)

    const subForbidden = mapSubmissionError(genericForbidden)
    assert.equal(subForbidden.title, "Access restricted")

    // Exams
    const examReadOnly = mapAttemptError(readOnlyErr)
    assert.equal(examReadOnly.title, "Limited access")
    assert.equal(examReadOnly.code, "SUBSCRIPTION_READ_ONLY")
    assert.equal(examReadOnly.retryable, false)

    const examForbidden = mapAttemptError(genericForbidden)
    assert.equal(examForbidden.title, "Access denied")
    assert.equal(examForbidden.notEligible, true)

    const examNotFound = mapAttemptError(notFound)
    assert.equal(examNotFound.notFound, true)

    // Practice
    const practiceReadOnly = mapPracticeError(readOnlyErr)
    assert.equal(practiceReadOnly.title, "Limited access")
    assert.equal(practiceReadOnly.code, "SUBSCRIPTION_READ_ONLY")
    assert.equal(practiceReadOnly.retryable, false)
  })
})

describe("SUB-QA-03 institute context switching & stale-response isolation", () => {
  let originalAdapter: AxiosAdapter | undefined
  let activeInstitute: string | null = INSTITUTE_A
  let epoch = 1

  beforeEach(() => {
    originalAdapter = http.defaults.adapter as AxiosAdapter | undefined
    activeInstitute = INSTITUTE_A
    epoch = 1

    configureHttpAuth({
      getAccessToken: () => "test-token",
      refreshAccessToken: async () => null,
    })

    configureHttpInstitute({
      getActiveInstituteId: () => activeInstitute,
      isTransitioning: () => false,
      getInstituteEpoch: () => epoch,
      getRequestSignal: () => undefined,
    })
  })

  afterEach(() => {
    http.defaults.adapter = originalAdapter
    configureHttpAuth(null)
    configureHttpInstitute(null)
  })

  it("rejects delayed institute-scoped response after switching from full to read_only institute", async () => {
    http.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
      if (config.url?.includes("/dashboard") && config.url.includes(INSTITUTE_A)) {
        // Simulate switching away to INSTITUTE_B before A responds
        activeInstitute = INSTITUTE_B
        epoch = 2
        return {
          data: { data: {} },
          status: 200,
          statusText: "OK",
          headers: new AxiosHeaders(),
          config,
        }
      }

      if (config.url?.includes(`/institutes/${INSTITUTE_B}/context`)) {
        return {
          data: { data: makeContext(INSTITUTE_B, "read_only") },
          status: 200,
          statusText: "OK",
          headers: new AxiosHeaders(),
          config,
        }
      }

      throw new AxiosError("Unexpected URL", "ERR_BAD_REQUEST", config)
    }

    // Institute-scoped request for INSTITUTE_A resolves after epoch advances -> rejected as stale
    await assert.rejects(() =>
      http.get(`/student/institutes/${INSTITUTE_A}/dashboard`)
    )

    // Subsequent context request for INSTITUTE_B succeeds with read_only
    const bCtx = await getStudentInstituteContext(INSTITUTE_B)
    assert.equal(bCtx.institute.id, INSTITUTE_B)
    assert.equal(bCtx.access_mode, "read_only")
    assert.equal(bCtx.restriction_reason, "INSTITUTE_SUBSCRIPTION_EXPIRED")
  })
})
