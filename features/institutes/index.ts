export { InstituteAvatar } from "@/features/institutes/components/institute-avatar"
export { InstituteSelectionView } from "@/features/institutes/components/institute-selection-view"
export { ActiveContextView } from "@/features/institutes/components/active-context-view"

export {
  useStudentMemberships,
  useStudentInstituteContext,
  useActiveInstituteContext,
} from "@/features/institutes/hooks/use-institute-context"

export {
  selectInstitute,
  clearInstituteSelection,
} from "@/features/institutes/context-manager"

export {
  applyInstituteBranding,
  resetInstituteBranding,
  normalizeHexColor,
} from "@/features/institutes/branding"

export {
  mapInstituteContextError,
  getMembershipRestrictionLabel,
  getMembershipRestrictionDescription,
} from "@/features/institutes/errors"

export { studentQueryKeys } from "@/features/institutes/query-keys"

export type {
  StudentInstituteMembership,
  StudentInstituteContext,
  StudentContextEnrollment,
  InstituteBranding,
  InstituteEntitlement,
  InstituteFeatureKey,
} from "@/features/institutes/types"
