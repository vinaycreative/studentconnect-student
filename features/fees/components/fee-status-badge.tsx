import { Badge } from "@/components/ui/badge"
import type { FeeAgreementStatus } from "@/features/fees/types"
import {
  getAdjustmentDirectionMeta,
  getAgreementStatusMeta,
  getInstallmentDueStatusMeta,
  getInstallmentPaymentStatusMeta,
  getPaymentStatusMeta,
  getReceiptStatusMeta,
} from "@/features/fees/utils"

export function AgreementStatusBadge({
  status,
}: {
  status: FeeAgreementStatus
}) {
  const meta = getAgreementStatusMeta(status)
  return <Badge variant={meta.variant}>{meta.label}</Badge>
}

export function InstallmentPaymentStatusBadge({
  status,
}: {
  status: string
}) {
  const meta = getInstallmentPaymentStatusMeta(status)
  return <Badge variant={meta.variant}>{meta.label}</Badge>
}

export function InstallmentDueStatusBadge({
  dueStatus,
  paymentStatus,
}: {
  dueStatus: string
  paymentStatus: string
}) {
  const meta = getInstallmentDueStatusMeta(dueStatus, paymentStatus)
  return <Badge variant={meta.variant}>{meta.label}</Badge>
}

export function PaymentStatusBadge({ status }: { status: string }) {
  const meta = getPaymentStatusMeta(status)
  return <Badge variant={meta.variant}>{meta.label}</Badge>
}

export function ReceiptStatusBadge({
  status,
}: {
  status: "issued" | "voided"
}) {
  const meta = getReceiptStatusMeta(status)
  return <Badge variant={meta.variant}>{meta.label}</Badge>
}

export function AdjustmentDirectionBadge({
  direction,
}: {
  direction: string
}) {
  const meta = getAdjustmentDirectionMeta(direction)
  return <Badge variant={meta.variant}>{meta.label}</Badge>
}
