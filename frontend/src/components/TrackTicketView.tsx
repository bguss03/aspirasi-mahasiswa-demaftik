import { AlertTriangle, Check, Edit3, Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import {
  ApiRequestError,
  fetchTicketByCode,
  getSavedTickets,
  reviseAspiration,
} from '../api/client'
import type { Aspiration } from '../types/aspiration'
import {
  bodyCopy,
  btn,
  card,
  cardTitle,
  cn,
  fieldError,
  fieldGroup,
  fieldHint,
  fieldLabel,
  input,
  monoCode,
  pageTitle,
  sectionTitle,
  textarea,
  ticketChip,
} from '../lib/ui'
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
    <section aria-labelledby="track-heading" className="flex flex-col gap-5">
      <div className={cn(card, 'flex flex-col gap-3.5')}>
        <div>
          <h1 id="track-heading" className={pageTitle}>
            Cek Tiket Pengaduan &amp; Aspirasi
          </h1>
          <p className={cn(bodyCopy, 'mt-1.5')}>
            Masukkan nomor registrasi tiket untuk memeriksa tahap penanganan dan surat balasan resmi
            kampus.
          </p>
        </div>

        <form className="flex flex-col gap-2 sm:flex-row sm:items-stretch" onSubmit={handleSearch}>
          <div className="flex-1">
            <label htmlFor="ticket-lookup-input" className="sr-only">
              Nomor tiket aspirasi
            </label>
            <input
              id="ticket-lookup-input"
              type="text"
              className={cn(input, 'tracking-[0.02em]')}
              placeholder="Contoh: ASP-2026-0418"
              value={queryCode}
              onChange={(e) => setQueryCode(e.target.value)}
            />
          </div>
          <button type="submit" className={btn('ink')}>
            <Search size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>Cari Tiket</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2" aria-label="Pilih tiket cepat">
          <span className={cn(fieldHint, 'font-bold')}>
            Tiket Tersedia:
          </span>
          {quickChips.map((code) => (
            <button
              key={code}
              type="button"
              className={btn(ticket?.ticket_code === code ? 'ink' : 'default', monoCode)}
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
        <div className={card} role="status" aria-live="polite">
          <p className={cn(monoCode, 'm-0 text-fg-muted')}>
            Memuat detail tiket {queryCode.toUpperCase()}...
          </p>
        </div>
      )}

      {!loading && error && (
        <div
          className={cn(
            card,
            'flex flex-col gap-1.5 border-rejected-border bg-rejected-bg p-3.5 text-rejected-text',
          )}
          role="alert"
        >
          <div className="flex items-center gap-2 font-extrabold">
            <AlertTriangle size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>Tiket Tidak Ditemukan</span>
          </div>
          <p className={cn(bodyCopy, 'text-inherit')}>
            {error}
          </p>
        </div>
      )}

      {!loading && !error && ticket && (
        <>
          <div className={cn(card, 'flex flex-col gap-3')}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={ticketChip}>{ticket.ticket_code}</span>
              <StatusBadge status={ticket.current_status} />
            </div>
            <h2 className={sectionTitle}>{ticket.title}</h2>
            <p className={bodyCopy}>{ticket.description}</p>
            <div className="flex flex-wrap gap-3 text-[0.8125rem] font-semibold text-fg-muted">
              <span>Kategori: {ticket.category}</span>
              <span>Lokasi: {ticket.location}</span>
              <span>Fakultas: {ticket.sender_faculty}</span>
              {ticket.attachment_name && <span>Lampiran: {ticket.attachment_name}</span>}
            </div>
          </div>

          {ticket.current_status === 'rejected' && (
            <div className={cn(card, 'flex flex-col gap-4')}>
              <div className="flex flex-col gap-1.5 border-2 border-rejected-border bg-rejected-bg p-3.5 text-rejected-text">
                <div className="flex items-center gap-2 font-extrabold">
                  <AlertTriangle size={18} strokeWidth={2.2} aria-hidden="true" />
                  <span>Catatan Revisi Moderasi</span>
                </div>
                <p className={cn(bodyCopy, 'text-inherit')}>
                  {ticket.moderation_note}
                </p>
              </div>

              <form onSubmit={handleRevise} className="flex flex-col gap-3">
                <h3 className={cn(cardTitle, 'flex items-center gap-2')}>
                  <Edit3 size={16} strokeWidth={2.2} aria-hidden="true" />
                  <span>Perbarui &amp; Kirim Ulang Laporan</span>
                </h3>
                {revError && (
                  <p className={fieldError} role="alert">
                    {revError}
                  </p>
                )}
                <div className={fieldGroup}>
                  <label htmlFor="rev-title" className={fieldLabel}>
                    Judul Pengaduan / Aspirasi
                  </label>
                  <input
                    id="rev-title"
                    type="text"
                    className={input}
                    value={revTitle}
                    onChange={(e) => setRevTitle(e.target.value)}
                  />
                </div>
                <div className={fieldGroup}>
                  <label htmlFor="rev-location" className={fieldLabel}>
                    Lokasi Spesifik
                  </label>
                  <input
                    id="rev-location"
                    type="text"
                    className={input}
                    value={revLocation}
                    onChange={(e) => setRevLocation(e.target.value)}
                  />
                </div>
                <div className={fieldGroup}>
                  <label htmlFor="rev-desc" className={fieldLabel}>
                    Kronologi (Tanpa Data Pribadi Pihak Ketiga)
                  </label>
                  <textarea
                    id="rev-desc"
                    className={textarea}
                    value={revDescription}
                    onChange={(e) => setRevDescription(e.target.value)}
                  />
                </div>
                <button type="submit" className={btn('primary')} disabled={revising}>
                  {revising ? 'Mengirim Revisi...' : 'Perbarui & Kirim Ulang'}
                </button>
              </form>
            </div>
          )}

          <div className={cn(card, 'flex flex-col gap-4')}>
            <h2 className={sectionTitle}>Stepper Progres Penanganan (4 Tahap)</h2>
            <div className="flex flex-col gap-3">
              {STEPPER_STAGES.map((st, idx) => {
                const stepNum = idx + 1
                const matchingEv = [...(ticket.timeline ?? [])]
                  .reverse()
                  .find((ev) => ev.stage === st.key)
                const isResolvedAll = ticket.current_status === 'resolved'
                const isDone = isResolvedAll || (ticket.current_status !== 'rejected' && stepNum < currentOrder)
                const isActive = !isResolvedAll && ticket.current_status !== 'rejected' && stepNum === currentOrder

                const nodeClass = cn(
                  'flex h-8 w-8 items-center justify-center border-2 border-ink bg-surface-muted font-mono text-[0.8125rem] font-bold text-fg-muted',
                  isResolvedAll && st.key === 'resolved'
                    ? 'bg-resolved-text text-white'
                    : isActive
                      ? 'bg-accent text-on-accent'
                      : isDone && 'bg-fg text-surface',
                )

                return (
                  <div key={st.key} className="grid grid-cols-[32px_1fr] items-start gap-3">
                    <div className={nodeClass} aria-hidden="true">
                      {isDone ? <Check size={16} strokeWidth={2.5} /> : st.num}
                    </div>
                    <div
                      className={cn(
                        'flex flex-col gap-1 border-2 border-subtle bg-surface p-3',
                        isActive && 'border-accent-text bg-accent-subtle shadow-[2px_2px_0px_var(--color-accent-text)]',
                      )}
                    >
                      <div className="flex flex-wrap justify-between gap-1.5">
                        <strong className={cn('text-[0.9375rem]', isActive ? 'text-accent-text' : 'text-fg')}>
                          {st.label}
                        </strong>
                        {matchingEv && (
                          <span className={cn(monoCode, 'text-fg-muted')}>
                            {formatWIB(matchingEv.created_at)}
                          </span>
                        )}
                      </div>
                      <p className={cn(bodyCopy, 'text-sm leading-[1.6]')}>
                        {matchingEv ? matchingEv.note : st.fallback}
                      </p>
                      {matchingEv && (
                        <span className={fieldHint}>Pelaksana: {matchingEv.actor}</span>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>

            {ticket.official_response && (
              <div className="flex flex-col gap-2 border-2 border-ink bg-surface-muted p-3.5">
                <div className="flex items-center gap-1.5 font-extrabold text-resolved-text">
                  <Check size={16} strokeWidth={2.5} aria-hidden="true" />
                  <span>
                    Tanggapan Resmi Kampus
                    {ticket.official_doc_ref ? ` (${ticket.official_doc_ref})` : ''}
                  </span>
                </div>
                <p className={cn(bodyCopy, 'text-fg')}>
                  {ticket.official_response}
                </p>
              </div>
            )}
          </div>

          {ticket.timeline && ticket.timeline.length > 0 && (
            <div className={cn(card, 'flex flex-col gap-3')}>
              <h3 className={cardTitle}>Log Audit Kronologis ({ticket.timeline.length} Catatan)</h3>
              <ul className="m-0 flex list-disc flex-col gap-2 pl-4.5">
                {ticket.timeline.map((ev) => (
                  <li key={ev.id} className="text-sm text-fg-secondary">
                    <strong className="text-fg">{ev.title}</strong> ({formatWIB(ev.created_at)}, {ev.actor}): {ev.note}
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
