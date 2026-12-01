import { AlertCircle, Shield, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { ApiRequestError, fetchAspirations, updateAspirationStatus } from '../api/client'
import type { Aspiration, AspirationStatus } from '../types/aspiration'

interface AdminAdvocacyModalProps {
  open: boolean
  onClose: () => void
  onUpdated: (updated: Aspiration) => void
}

export function AdminAdvocacyModal({ open, onClose, onUpdated }: AdminAdvocacyModalProps) {
  const [tickets, setTickets] = useState<Aspiration[]>([])
  const [selectedCode, setSelectedCode] = useState('')
  const [passcode, setPasscode] = useState('')
  const [status, setStatus] = useState<AspirationStatus>('verified')
  const [note, setNote] = useState('')
  const [docRef, setDocRef] = useState('')
  const [officialResponse, setOfficialResponse] = useState('')
  const [moderationNote, setModerationNote] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [successMsg, setSuccessMsg] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    let active = true
    void (async () => {
      try {
        const res = await fetchAspirations({ includeRejected: true, sort: 'newest' })
        if (!active) return
        setTickets(res.data)
        if (res.data.length > 0 && !selectedCode) {
          setSelectedCode(res.data[0].ticket_code)
        }
      } catch {
        // Keep current list on transient load error
      }
    })()

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      active = false
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [open, onClose, selectedCode])

  if (!open) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccessMsg(null)
    if (!selectedCode) {
      setError('Pilih kode tiket yang akan diperbarui.')
      return
    }
    setSubmitting(true)
    try {
      const updated = await updateAspirationStatus(selectedCode, passcode, {
        status,
        title: '',
        note: note.trim(),
        actor: 'Komisi Advokasi DPM',
        official_response: officialResponse.trim(),
        official_doc_ref: docRef.trim(),
        moderation_note: moderationNote.trim(),
      })
      setSuccessMsg(`Status ${updated.ticket_code} diperbarui menjadi "${updated.current_status}".`)
      onUpdated(updated)
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Gagal memperbarui status tiket.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div
        className="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-modal-title"
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
          <h2 id="admin-modal-title" className="section-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Shield size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>Panel Moderasi Komisi Advokasi DPM</span>
          </h2>
          <button
            type="button"
            className="nb-btn"
            onClick={onClose}
            aria-label="Tutup panel Komisi DPM"
          >
            <X size={18} strokeWidth={2.2} aria-hidden="true" />
          </button>
        </div>

        <p className="field-hint">
          Gunakan panel ini untuk memperbarui status tindak lanjut ke PostgreSQL. Kode akses
          lingkungan lokal: <span className="mono-code">dpm2026</span>
        </p>

        {error && (
          <div className="moderation-alert-box" role="alert">
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 700 }}>
              <AlertCircle size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>{error}</span>
            </div>
          </div>
        )}

        {successMsg && (
          <div className="success-receipt-box" role="status">
            <strong>{successMsg}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div className="form-two-col">
            <div className="field-group">
              <label htmlFor="admin-passcode" className="field-label">
                Kode Akses Komisi
              </label>
              <input
                id="admin-passcode"
                type="password"
                className="nb-input mono-code"
                placeholder="Masukkan kode akses"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
              />
            </div>

            <div className="field-group">
              <label htmlFor="admin-ticket-select" className="field-label">
                Pilih Tiket
              </label>
              <select
                id="admin-ticket-select"
                className="nb-select mono-code"
                value={selectedCode}
                onChange={(e) => setSelectedCode(e.target.value)}
              >
                {tickets.map((t) => (
                  <option key={t.ticket_code} value={t.ticket_code}>
                    {t.ticket_code} ({t.current_status})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="admin-status-select" className="field-label">
              Tahap Advokasi Baru
            </label>
            <select
              id="admin-status-select"
              className="nb-select"
              value={status}
              onChange={(e) => setStatus(e.target.value as AspirationStatus)}
            >
              <option value="received">Diterima</option>
              <option value="verified">Diverifikasi</option>
              <option value="escalated">Diteruskan ke Kampus</option>
              <option value="resolved">Selesai / Ada Tanggapan</option>
              <option value="rejected">Perlu Revisi Moderasi</option>
            </select>
          </div>

          <div className="field-group">
            <label htmlFor="admin-audit-note" className="field-label">
              Catatan Progres Timeline
            </label>
            <input
              id="admin-audit-note"
              type="text"
              className="nb-input"
              placeholder="Contoh: Berkas foto ruang kelas diverifikasi oleh Komisi III."
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>

          {status === 'resolved' && (
            <>
              <div className="field-group">
                <label htmlFor="admin-doc-ref" className="field-label">
                  Nomor Surat Tanggapan Kampus
                </label>
                <input
                  id="admin-doc-ref"
                  type="text"
                  className="nb-input mono-code"
                  placeholder="Contoh: #WR2-045/XII/2026"
                  value={docRef}
                  onChange={(e) => setDocRef(e.target.value)}
                />
              </div>
              <div className="field-group">
                <label htmlFor="admin-official-resp" className="field-label">
                  Isi Tanggapan Resmi Kampus
                </label>
                <textarea
                  id="admin-official-resp"
                  className="nb-textarea"
                  placeholder="Tuliskan ringkasan jawaban resmi dari pimpinan atau unit terkait..."
                  value={officialResponse}
                  onChange={(e) => setOfficialResponse(e.target.value)}
                />
              </div>
            </>
          )}

          {status === 'rejected' && (
            <div className="field-group">
              <label htmlFor="admin-mod-note" className="field-label">
                Alasan Revisi Moderasi (Wajib)
              </label>
              <textarea
                id="admin-mod-note"
                className="nb-textarea"
                placeholder="Jelaskan bagian laporan yang perlu diperbaiki oleh pelapor..."
                value={moderationNote}
                onChange={(e) => setModerationNote(e.target.value)}
              />
            </div>
          )}

          <button type="submit" className="nb-btn nb-btn-primary nb-btn-full" disabled={submitting}>
            {submitting ? 'Menyimpan Pembaruan...' : 'Simpan Perubahan Status'}
          </button>
        </form>
      </div>
    </div>
  )
}
