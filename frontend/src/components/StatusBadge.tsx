import { AlertTriangle, ArrowUpRight, CheckCircle2, Clock, ShieldCheck } from 'lucide-react'
import type { AspirationStatus } from '../types/aspiration'

interface StatusMeta {
  label: string
  className: string
  Icon: typeof Clock
}

export const STATUS_META: Record<AspirationStatus, StatusMeta> = {
  received: {
    label: 'Diterima',
    className: 'status-stamp status-received',
    Icon: Clock,
  },
  verified: {
    label: 'Diverifikasi',
    className: 'status-stamp status-verified',
    Icon: ShieldCheck,
  },
  escalated: {
    label: 'Diteruskan ke Kampus',
    className: 'status-stamp status-escalated',
    Icon: ArrowUpRight,
  },
  resolved: {
    label: 'Selesai / Ada Tanggapan',
    className: 'status-stamp status-resolved',
    Icon: CheckCircle2,
  },
  rejected: {
    label: 'Perlu Revisi Moderasi',
    className: 'status-stamp status-rejected',
    Icon: AlertTriangle,
  },
}

export function StatusBadge({ status }: { status: AspirationStatus }) {
  const meta = STATUS_META[status]
  const Icon = meta.Icon
  return (
    <span className={meta.className}>
      <Icon size={14} strokeWidth={2.2} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  )
}
