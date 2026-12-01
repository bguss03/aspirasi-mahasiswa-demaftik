import { AlertTriangle, Check, Edit3, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  ApiRequestError,
  fetchTicketByCode,
  getSavedTickets,
  reviseAspiration,
} from '../api/client'
import type { Aspiration } from '../types/aspiration'
import { StatusBadge } from './StatusBadge'

interface TrackTicketViewProps {
  initialCode: string
  refreshKey: number
  onRevised: (updated: Aspiration) => void
}

const REFERENCE_CODES = ['ASP-2026-0418', 'ASP-2026-0392', 'ASP-2026-0421']

const STEPPER_STAGES = [
  { key: 'received', num: '1', label: 'Diterima', fallback: 'Laporan masuk antrean resmi Komisi Advokasi DPM.' },
  { key: 'verified', num: '2', label: 'Diverifikasi', fallback: 'Menunggu validasi berkas dan bukti oleh komisi terkait.' },
  { key: 'escalated', num: '3', label: 'Diteruskan ke Kampus', fallback: 'Menunggu penyerahan nota advokasi ke unit atau rektorat.' },
  { key: 'resolved', num: '4', label: 'Selesai / Ada Tanggapan', fallback: 'Menunggu surat balasan resmi pihak kampus.' },
] as const

const STAGE_ORDER: Record<string, number> = {
  received: 1,
  verified: 2,
  escalated: 3,
  resolved: 4,
  rejected: 1,
}

function formatWIB(iso: string): string {
  try {
    const dt = new Date(iso)
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Jakarta',
    }).format(dt) + ' WIB'
  } catch {
    return iso
  }
}

export function TrackTicketView({ initialCode, refreshKey, onRevised }: TrackTicketViewProps) {
  const [queryCode, setQueryCode] = useState(initialCode || 'ASP-2026-0418')
  const [ticket, setTicket] = useState<Aspiration | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [savedCodes, setSavedCodes] = useState<string[]>(() => getSavedTickets())

  const [revTitle, setRevTitle] = useState('')
  const [revLocation, setRevLocation] = useState('')
  const [revDescription, setRevDescription] = useState('')
  const [revising, setRevising] = useState(false)
  const [revError, setRevError] = useState<string | null>(null)

  async function lookup(codeToFetch: string) {
    const clean = codeToFetch.trim().toUpperCase()
    if (!clean) return
    setLoading(true)
    setError(null)
    try {
      const data = await fetchTicketByCode(clean)
      setTicket(data)
      setRevTitle(data.title)
      setRevLocation(data.location)
      setRevDescription(data.description)
      setRevError(null)
      setSavedCodes(getSavedTickets())
    } catch (err) {
      setTicket(null)
      setError(err instanceof ApiRequestError ? err.message : 'Gagal menghubungi server tiket.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    const target = initialCode || 'ASP-2026-0418'
    setQueryCode(target)
    void lookup(target)
  }, [initialCode, refreshKey])

  function handleSearch(e: React.FormEvent) {
    e.preventDefault()
    void lookup(queryCode)
  }

  async function handleRevise(e: React.FormEvent) {
    e.preventDefault()
    if (!ticket) return
    setRevError(null)
    setRevising(true)
    try {
      const updated = await reviseAspiration(ticket.ticket_code, {
        title: revTitle.trim(),
        location: revLocation.trim(),
        description: revDescription.trim(),
      })
      setTicket(updated)
      onRevised(updated)
    } catch (err) {
      setRevError(err instanceof ApiRequestError ? err.message : 'Gagal memperbarui laporan.')
    } finally {
      setRevising(false)
    }
  }

  const quickChips = Array.from(new Set([...savedCodes, ...REFERENCE_CODES]))
  const currentOrder = ticket ? (STAGE_ORDER[ticket.current_status] ?? 1) : 1

  return (
    <section aria-labelledby="track-heading" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="nb-card" style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        <div>
          <h1 id="track-heading" className="page-title">
            Cek Tiket &amp; Riwayat Advokasi
          </h1>
          <p className="body-copy" style={{ marginTop: '6px' }}>
            Masukkan nomor registrasi tiket untuk memeriksa tahap penanganan dan surat balasan resmi
            kampus.
          </p>
        </div>

        <form className="search-row" onSubmit={handleSearch}>
          <div style={{ flex: 1 }}>
            <label htmlFor="ticket-lookup-input" className="sr-only">
              Nomor tiket aspirasi
            </label>
            <input
              id="ticket-lookup-input"
              type="text"
              className="nb-input mono-code"
              placeholder="Contoh: ASP-2026-0418"
              value={queryCode}
              onChange={(e) => setQueryCode(e.target.value)}
            />
          </div>
          <button type="submit" className="nb-btn nb-btn-ink">
            <Search size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>Cari Tiket</span>
          </button>
        </form>

        <div className="filter-strip" aria-label="Pilih tiket cepat">
          <span className="field-hint" style={{ fontWeight: 700 }}>
            Tiket Tersedia:
          </span>
          {quickChips.map((code) => (
            <button
              key={code}
              type="button"
              className={`nb-btn mono-code ${ticket?.ticket_code === code ? 'nb-btn-ink' : ''}`}
              onClick={() => {
                setQueryCode(code)
                void lookup(code)
              }}
            >
              {code}
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="nb-card" role="status" aria-live="polite">
          <p className="mono-code" style={{ margin: 0, color: 'var(--text-muted)' }}>
            Memuat detail tiket {queryCode.toUpperCase()}...
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="nb-card moderation-alert-box" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
            <AlertTriangle size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>Tiket Tidak Ditemukan</span>
          </div>
          <p className="body-copy" style={{ color: 'inherit' }}>
            {error}
          </p>
        </div>
      )}

      {!loading && !error && ticket && (
        <>
          <div className="nb-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div className="card-meta-row">
              <span className="ticket-chip">{ticket.ticket_code}</span>
              <StatusBadge status={ticket.current_status} />
            </div>
            <h2 className="section-title">{ticket.title}</h2>
            <p className="body-copy">{ticket.description}</p>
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
              <span>Kategori: {ticket.category}</span>
              <span>Lokasi: {ticket.location}</span>
              <span>Fakultas: {ticket.sender_faculty}</span>
              {ticket.attachment_name && <span>Lampiran: {ticket.attachment_name}</span>}
            </div>
          </div>

          {ticket.current_status === 'rejected' && (
            <div className="nb-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div className="moderation-alert-box">
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
                  <AlertTriangle size={18} strokeWidth={2.2} aria-hidden="true" />
                  <span>Catatan Revisi Moderasi</span>
                </div>
                <p className="body-copy" style={{ color: 'inherit' }}>
                  {ticket.moderation_note}
                </p>
              </div>

              <form onSubmit={handleRevise} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                <h3 className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Edit3 size={16} strokeWidth={2.2} aria-hidden="true" />
                  <span>Perbarui &amp; Kirim Ulang Laporan</span>
                </h3>
                {revError && (
                  <p className="field-error" role="alert">
                    {revError}
                  </p>
                )}
                <div className="field-group">
                  <label htmlFor="rev-title" className="field-label">
                    Judul Aspirasi
                  </label>
                  <input
                    id="rev-title"
                    type="text"
                    className="nb-input"
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="rev-location" className="field-label">
                    Lokasi Spesifik
                  </label>
                  <input
                    id="rev-location"
                    type="text"
                    className="nb-input"
                    value={revLocation}
                    onChange={(e) => setRevLocation(e.target.value)}
                  />
                </div>
                <div className="field-group">
                  <label htmlFor="rev-desc" className="field-label">
                    Kronologi (Tanpa Data Pribadi Pihak Ketiga)
                  </label>
                  <textarea
                    id="rev-desc"
                    className="nb-textarea"
                    value={revDescription}
                    onChange={(e) => setRevDescription(e.target.value)}
                  />
                </div>
                <button type="submit" className="nb-btn nb-btn-primary" disabled={revising}>
                  {revising ? 'Mengirim Revisi...' : 'Perbarui & Kirim Ulang'}
                </button>
              </form>
            </div>
          )}

          <div className="nb-card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h2 className="section-title">Stepper Progres Advokasi (4 Tahap)</h2>
            <div className="vertical-stepper">
              {STEPPER_STAGES.map((st, idx) => {
                const stepNum = idx + 1
                const matchingEv = [...(ticket.timeline ?? [])]
                  .reverse()
                  .find((ev) => ev.stage === st.key)
                const isResolvedAll = ticket.current_status === 'resolved'
                const isDone = isResolvedAll || (ticket.current_status !== 'rejected' && stepNum < currentOrder)
                const isActive = !isResolvedAll && ticket.current_status !== 'rejected' && stepNum === currentOrder

                let nodeClass = 'step-node'
                if (isResolvedAll && st.key === 'resolved') nodeClass += ' resolved'
                else if (isActive) nodeClass += ' active'
                else if (isDone) nodeClass += ' done'

                return (
                  <div key={st.key} className="step-row">
                    <div className={nodeClass} aria-hidden="true">
                      {isDone ? <Check size={16} strokeWidth={2.5} /> : st.num}
                    </div>
                    <div className={`step-body ${isActive ? 'active' : ''}`}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '6px' }}>
                        <strong
                          style={{
                            color: isActive ? 'var(--brand-accent-text)' : 'var(--text-primary)',
                            fontSize: '0.9375rem',
                          }}
                        >
                          {st.label}
                        </strong>
                        {matchingEv && (
                          <span className="mono-code" style={{ color: 'var(--text-muted)' }}>
                            {formatWIB(matchingEv.created_at)}
                          </span>
                        )}
                      </div>
                      <p className="body-copy" style={{ fontSize: '0.875rem' }}>
                        {matchingEv ? matchingEv.note : st.fallback}
                      </p>
                      {matchingEv && (
                        <span className="field-hint">Pelaksana: {matchingEv.actor}</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {ticket.official_response && (
              <div className="official-response-box">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    fontWeight: 800,
                    color: 'var(--status-resolved-text)',
                  }}
                >
                  <Check size={16} strokeWidth={2.5} aria-hidden="true" />
                  <span>
                    Tanggapan Resmi Kampus
                    {ticket.official_doc_ref ? ` (${ticket.official_doc_ref})` : ''}
                  </span>
                </div>
                <p className="body-copy" style={{ color: 'var(--text-primary)' }}>
                  {ticket.official_response}
                </p>
              </div>
            )}
          </div>

          {ticket.timeline && ticket.timeline.length > 0 && (
            <div className="nb-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <h3 className="card-title">Log Audit Kronologis ({ticket.timeline.length} Catatan)</h3>
              <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                {ticket.timeline.map((ev) => (
                  <li key={ev.id} style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>{ev.title}</strong> ({formatWIB(ev.created_at)}, {ev.actor}): {ev.note}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  )
}
