import { ArrowUp, Check, ChevronRight, Lock, MapPin, Shield } from 'lucide-react'
import type { Aspiration } from '../types/aspiration'
import { bodyCopy, btn, card, cardTitle, cn, ticketChip } from '../lib/ui'
import { StatusBadge } from './StatusBadge'

interface AspirationCardProps {
  item: Aspiration
  isUpvoting: boolean
  onToggleUpvote: (ticketCode: string) => void
  onTrackTicket: (ticketCode: string) => void
}

const STAGE_INDEX: Record<string, number> = {
  received: 1,
  verified: 2,
  escalated: 3,
  resolved: 4,
  rejected: 1,
}

const STAGE_CAPTION: Record<string, string> = {
  received: 'Tahap 1/4: Laporan Diterima Sistem',
  verified: 'Tahap 2/4: Berkas Terverifikasi Komisi',
  escalated: 'Tahap 3/4: Diteruskan ke Pihak Kampus',
  resolved: 'Tahap 4/4: Selesai dan Ada Tanggapan Resmi',
  rejected: 'Status: Menunggu Perbaikan Pelapor',
}

export function AspirationCard({
  item,
  isUpvoting,
  onToggleUpvote,
  onTrackTicket,
}: AspirationCardProps) {
  const stageNum = STAGE_INDEX[item.current_status] ?? 1
  const privacyLabel =
    item.privacy_mode === 'anonymous'
      ? `${item.sender_faculty} (Anonim Terverifikasi)`
      : `Inisial ${item.sender_faculty}`

  return (
    <article className={card} aria-labelledby={`title-${item.ticket_code}`}>
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={ticketChip}>{item.ticket_code}</span>
            <span className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-fg-secondary">
              {item.privacy_mode === 'anonymous' ? (
                <Lock size={14} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Shield size={14} strokeWidth={2} aria-hidden="true" />
              )}
              <span>{privacyLabel}</span>
            </span>
          </div>
          <StatusBadge status={item.current_status} />
        </div>

        <h2 id={`title-${item.ticket_code}`} className={cardTitle}>
          {item.title}
        </h2>

        <p className={bodyCopy}>{item.description}</p>

        <div className="flex flex-wrap gap-3 text-[0.8125rem] font-semibold text-fg-muted">
          <span className="inline-flex items-center gap-1">
            <MapPin size={14} strokeWidth={2} aria-hidden="true" />
            <span>{item.location}</span>
          </span>
          <span>Kategori: {item.category}</span>
        </div>

        <div className="flex flex-col gap-2 border-2 border-ink bg-surface-muted px-3 py-2.5">
          <div className="grid grid-cols-4 gap-1.5" aria-hidden="true">
            {[1, 2, 3, 4].map((step) => {
              let cls = 'h-1.5 border border-ink bg-subtle'
              if (item.current_status === 'resolved') {
                cls = cn(cls, 'bg-resolved-text')
              } else if (step < stageNum) {
                cls = cn(cls, 'bg-fg')
              } else if (step === stageNum) {
                cls = cn(cls, item.current_status === 'escalated' ? 'bg-accent' : 'bg-fg')
              }
              return <div key={step} className={cls} />
            })}
          </div>
          <span
            className={cn(
              'text-[0.8125rem] font-bold',
              item.current_status === 'escalated' ? 'text-accent-text' : 'text-fg',
            )}
          >
            {STAGE_CAPTION[item.current_status]}
          </span>
        </div>

        {item.official_response && (
          <div className="flex flex-col gap-2 border-2 border-ink bg-surface-muted p-3.5">
            <div className="flex flex-wrap items-center gap-1.5 text-[0.8125rem] font-extrabold text-resolved-text">
              <Check size={15} strokeWidth={2.5} aria-hidden="true" />
              <span>
                Tanggapan Resmi Kampus
                {item.official_doc_ref ? ` (${item.official_doc_ref})` : ''}
              </span>
            </div>
            <p className={cn(bodyCopy, 'text-sm text-fg')}>
              {item.official_response}
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-subtle pt-2">
          <button
            type="button"
            className={btn(item.viewer_has_upvoted ? 'upvoteActive' : 'default')}
            onClick={() => onToggleUpvote(item.ticket_code)}
            disabled={isUpvoting}
            aria-pressed={item.viewer_has_upvoted}
          >
            <ArrowUp size={16} strokeWidth={2.5} aria-hidden="true" />
            <span>
              {item.viewer_has_upvoted ? 'Didukung' : 'Dukung'} ({item.upvote_count})
            </span>
          </button>

          <button
            type="button"
            className={btn()}
            onClick={() => onTrackTicket(item.ticket_code)}
          >
            <span>Lacak Tiket</span>
            <ChevronRight size={16} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  )
}
