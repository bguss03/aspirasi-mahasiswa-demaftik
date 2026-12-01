import { AlertTriangle, ArrowUpRight, CheckCircle2, Clock, ShieldCheck } from 'lucide-react'
import type { AspirationStatus } from '../types/aspiration'
import { cn } from '../lib/ui'

interface StatusMeta {
  label: string
  className: string
  Icon: typeof Clock
}

export const STATUS_META: Record<AspirationStatus, StatusMeta> = {
  received: {
    label: 'Diterima',
    className: 'border-received-border bg-received-bg text-received-text',
    Icon: Clock,
  },
  verified: {
    label: 'Diverifikasi',
    className: 'border-verified-border bg-verified-bg text-verified-text',
    Icon: ShieldCheck,
  },
  escalated: {
    label: 'Diteruskan ke Kampus',
    className: 'border-escalated-border bg-escalated-bg text-escalated-text',
    Icon: ArrowUpRight,
  },
  resolved: {
    label: 'Selesai / Ada Tanggapan',
    className: 'border-resolved-border bg-resolved-bg text-resolved-text',
    Icon: CheckCircle2,
  },
  rejected: {
    label: 'Perlu Revisi Moderasi',
    className: 'border-rejected-border bg-rejected-bg text-rejected-text',
    Icon: AlertTriangle,
  },
}

export function StatusBadge({ status }: { status: AspirationStatus }) {
  const meta = STATUS_META[status]
  const Icon = meta.Icon
  return (
    <span
      className={cn(
        'inline-flex min-h-7 items-center gap-1.5 whitespace-nowrap rounded-control border-2 px-2.5 py-1 text-xs leading-[1.2] font-bold',
        meta.className,
      )}
    >
      <Icon size={14} strokeWidth={2.2} aria-hidden="true" />
      <span>{meta.label}</span>
    </span>
  )
}
