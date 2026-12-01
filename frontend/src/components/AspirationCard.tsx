import { ArrowUp, Check, ChevronRight, Lock, MapPin, Shield } from 'lucide-react'
import type { Aspiration } from '../types/aspiration'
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
    <article className="nb-card" aria-labelledby={`title-${item.ticket_code}`}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div className="card-meta-row">
          <div className="card-meta-left">
            <span className="ticket-chip">{item.ticket_code}</span>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '0.8125rem',
                fontWeight: 600,
                color: 'var(--text-secondary)',
              }}
            >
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

        <h2 id={`title-${item.ticket_code}`} className="card-title">
          {item.title}
        </h2>

        <p className="body-copy">{item.description}</p>

        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: '12px',
            fontSize: '0.8125rem',
            fontWeight: 600,
            color: 'var(--text-muted)',
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
            <MapPin size={14} strokeWidth={2} aria-hidden="true" />
            <span>{item.location}</span>
          </span>
          <span>Kategori: {item.category}</span>
        </div>

        <div className="mini-stepper">
          <div className="mini-stepper-bars" aria-hidden="true">
            {[1, 2, 3, 4].map((step) => {
              let cls = 'mini-bar'
              if (item.current_status === 'resolved') {
                cls += ' resolved'
              } else if (step < stageNum) {
                cls += ' done'
              } else if (step === stageNum) {
                cls += item.current_status === 'escalated' ? ' active' : ' done'
              }
              return <div key={step} className={cls} />
            })}
          </div>
          <span
            style={{
              fontSize: '0.8125rem',
              fontWeight: 700,
              color:
                item.current_status === 'escalated'
                  ? 'var(--brand-accent-text)'
                  : 'var(--text-primary)',
            }}
          >
            {STAGE_CAPTION[item.current_status]}
          </span>
        </div>

        {item.official_response && (
          <div className="official-response-box">
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '6px',
                color: 'var(--status-resolved-text)',
                fontSize: '0.8125rem',
                fontWeight: 800,
              }}
            >
              <Check size={15} strokeWidth={2.5} aria-hidden="true" />
              <span>
                Tanggapan Resmi Kampus
                {item.official_doc_ref ? ` (${item.official_doc_ref})` : ''}
              </span>
            </div>
            <p className="body-copy" style={{ color: 'var(--text-primary)', fontSize: '0.875rem' }}>
              {item.official_response}
            </p>
          </div>
        )}

        <div className="card-footer-row">
          <button
            type="button"
            className={`nb-btn ${item.viewer_has_upvoted ? 'nb-btn-upvote-active' : ''}`}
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
            className="nb-btn"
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
