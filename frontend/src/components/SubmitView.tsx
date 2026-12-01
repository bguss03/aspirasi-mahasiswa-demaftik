import { AlertCircle, ArrowLeft, Check, Copy, FileText, Lock, Paperclip, Shield } from 'lucide-react'
import { useState } from 'react'
import { ApiRequestError, createAspiration, saveTicketCode } from '../api/client'
import type { Aspiration, AspirationCategory, PrivacyMode } from '../types/aspiration'

const CATEGORIES: AspirationCategory[] = [
  'Fasilitas',
  'Akademik',
  'UKT & Beasiswa',
  'Kemahasiswaan',
  'Kebijakan Kampus',
]

const FACULTIES = [
  'Fakultas Teknik',
  'Fakultas Ilmu Komputer',
  'Fakultas Ekonomi dan Bisnis',
  'Fakultas Hukum',
  'Fakultas Ilmu Sosial dan Politik',
  'Fakultas Kedokteran',
  'Fakultas MIPA',
  'Lintas Fakultas',
]

interface SubmitViewProps {
  onBack: () => void
  onCreated: (created: Aspiration) => void
  onTrackTicket: (ticketCode: string) => void
}

export function SubmitView({ onBack, onCreated, onTrackTicket }: SubmitViewProps) {
  const [privacyMode, setPrivacyMode] = useState<PrivacyMode>('anonymous')
  const [studentId, setStudentId] = useState('')
  const [faculty, setFaculty] = useState('Fakultas Teknik')
  const [category, setCategory] = useState<AspirationCategory>('Fasilitas')
  const [location, setLocation] = useState('')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [attachmentName, setAttachmentName] = useState('')
  const [attachmentError, setAttachmentError] = useState('')

  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [createdTicket, setCreatedTicket] = useState<Aspiration | null>(null)
  const [copied, setCopied] = useState(false)

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    setAttachmentError('')
    const file = e.target.files?.[0]
    if (!file) {
      setAttachmentName('')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setAttachmentError('Ukuran berkas melebihi batas maksimal 5 MB.')
      setAttachmentName('')
      e.target.value = ''
      return
    }
    setAttachmentName(file.name)
  }

  function validateLocal(): Record<string, string> {
    const errs: Record<string, string> = {}
    if (studentId.trim().length < 4 || studentId.trim().length > 24) {
      errs.student_id = 'NIM atau kode SSO harus terdiri dari 4-24 karakter.'
    }
    if (!faculty.trim()) {
      errs.sender_faculty = 'Pilih fakultas pelapor.'
    }
    if (location.trim().length < 3 || location.trim().length > 120) {
      errs.location = 'Lokasi atau unit terkait minimal 3 karakter.'
    }
    if (title.trim().length < 10 || title.trim().length > 180) {
      errs.title = 'Judul aspirasi minimal 10 dan maksimal 180 karakter.'
    }
    if (description.trim().length < 20 || description.trim().length > 2000) {
      errs.description = 'Kronologi dan usulan tindak lanjut minimal 20 karakter.'
    }
    return errs
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setFormError(null)
    const localErrs = validateLocal()
    if (Object.keys(localErrs).length > 0) {
      setFieldErrors(localErrs)
      setFormError('Lengkapi kolom wajib sebelum mengirim laporan aspirasi.')
      return
    }

    setFieldErrors({})
    setSubmitting(true)
    try {
      const created = await createAspiration({
        title: title.trim(),
        category,
        location: location.trim(),
        description: description.trim(),
        privacy_mode: privacyMode,
        sender_faculty: faculty,
        student_id: studentId.trim(),
        attachment_name: attachmentName,
      })
      saveTicketCode(created.ticket_code)
      setCreatedTicket(created)
      onCreated(created)
    } catch (err) {
      if (err instanceof ApiRequestError) {
        setFormError(err.message)
        if (err.fields) setFieldErrors(err.fields)
      } else {
        setFormError('Gagal terhubung ke server backend.')
      }
    } finally {
      setSubmitting(false)
    }
  }

  async function handleCopyCode() {
    if (!createdTicket) return
    try {
      await navigator.clipboard.writeText(createdTicket.ticket_code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section aria-labelledby="submit-heading" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
        <button type="button" className="nb-btn" onClick={onBack}>
          <ArrowLeft size={16} strokeWidth={2.2} aria-hidden="true" />
          <span>Kembali ke Aspirasi</span>
        </button>
        <span className="mono-code" style={{ color: 'var(--text-muted)' }}>
          FORMULIR ADVOKASI
        </span>
      </div>

      {createdTicket ? (
        <div className="success-receipt-box" role="status" aria-live="polite">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '1.125rem' }}>
            <Check size={20} strokeWidth={2.5} aria-hidden="true" />
            <span>Aspirasi Berhasil Teregistrasi</span>
          </div>
          <p className="body-copy" style={{ color: 'inherit' }}>
            Simpan kode tiket di bawah ini untuk memantau proses verifikasi dan tindak lanjut dari
            Komisi Advokasi DPM/BEM.
          </p>
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              background: 'var(--bg-surface)',
              border: '2px solid var(--border-ink)',
              padding: '14px',
            }}
          >
            <div>
              <div className="field-hint">Kode Tiket Anda</div>
              <div
                style={{
                  fontFamily: 'var(--font-mono)',
                  fontSize: '1.375rem',
                  fontWeight: 800,
                  color: 'var(--text-primary)',
                }}
              >
                {createdTicket.ticket_code}
              </div>
            </div>
            <button type="button" className="nb-btn" onClick={handleCopyCode}>
              {copied ? <Check size={16} strokeWidth={2.2} aria-hidden="true" /> : <Copy size={16} strokeWidth={2.2} aria-hidden="true" />}
              <span>{copied ? 'Tersalin' : 'Salin Kode'}</span>
            </button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <button
              type="button"
              className="nb-btn nb-btn-primary"
              onClick={() => onTrackTicket(createdTicket.ticket_code)}
            >
              <FileText size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>Lihat Stepper Tiket Ini</span>
            </button>
            <button
              type="button"
              className="nb-btn"
              onClick={() => {
                setCreatedTicket(null)
                setTitle('')
                setLocation('')
                setDescription('')
                setAttachmentName('')
              }}
            >
              Buat Laporan Lain
            </button>
          </div>
        </div>
      ) : (
        <form className="nb-card" onSubmit={handleSubmit} noValidate style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h1 id="submit-heading" className="page-title">
              Kirim Aspirasi Baru
            </h1>
            <p className="body-copy" style={{ marginTop: '6px' }}>
              Identitas NIM hanya dihash untuk validasi mahasiswa aktif dan tidak pernah ditampilkan
              ke publik.
            </p>
          </div>

          {formError && (
            <div className="moderation-alert-box" role="alert">
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
                <AlertCircle size={18} strokeWidth={2.2} aria-hidden="true" />
                <span>{formError}</span>
              </div>
            </div>
          )}

          <fieldset style={{ border: 0, padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <legend className="field-label" style={{ marginBottom: '6px' }}>
              Mode Tampilan Identitas Publik
            </legend>
            <div className="segmented-grid">
              <label className={`nb-seg-label ${privacyMode === 'anonymous' ? 'active' : ''}`} htmlFor="priv-anon">
                <input
                  id="priv-anon"
                  type="radio"
                  name="privacy_mode"
                  value="anonymous"
                  checked={privacyMode === 'anonymous'}
                  onChange={() => setPrivacyMode('anonymous')}
                  className="sr-only"
                />
                <Lock size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>Anonim Terenkripsi</span>
              </label>

              <label className={`nb-seg-label ${privacyMode === 'faculty_initial' ? 'active' : ''}`} htmlFor="priv-fac">
                <input
                  id="priv-fac"
                  type="radio"
                  name="privacy_mode"
                  value="faculty_initial"
                  checked={privacyMode === 'faculty_initial'}
                  onChange={() => setPrivacyMode('faculty_initial')}
                  className="sr-only"
                />
                <Shield size={16} strokeWidth={2.2} aria-hidden="true" />
                <span>Inisial Fakultas</span>
              </label>
            </div>
          </fieldset>

          <div className="form-two-col">
            <div className="field-group">
              <label htmlFor="student-id-input" className="field-label">
                NIM / ID Mahasiswa SSO
              </label>
              <input
                id="student-id-input"
                type="text"
                className="nb-input mono-code"
                placeholder="Contoh: 2306123456"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                aria-invalid={Boolean(fieldErrors.student_id)}
              />
              {fieldErrors.student_id ? (
                <p className="field-error" role="alert">
                  {fieldErrors.student_id}
                </p>
              ) : (
                <p className="field-hint">Disimpan sebagai hash SHA-256 tergarami.</p>
              )}
            </div>

            <div className="field-group">
              <label htmlFor="faculty-select" className="field-label">
                Fakultas Asal
              </label>
              <select
                id="faculty-select"
                className="nb-select"
                value={faculty}
                onChange={(e) => setFaculty(e.target.value)}
                aria-invalid={Boolean(fieldErrors.sender_faculty)}
              >
                {FACULTIES.map((fac) => (
                  <option key={fac} value={fac}>
                    {fac}
                  </option>
                ))}
              </select>
              {fieldErrors.sender_faculty && (
                <p className="field-error" role="alert">
                  {fieldErrors.sender_faculty}
                </p>
              )}
            </div>
          </div>

          <div className="form-two-col">
            <div className="field-group">
              <label htmlFor="category-select" className="field-label">
                Kategori Advokasi
              </label>
              <select
                id="category-select"
                className="nb-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as AspirationCategory)}
              >
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div className="field-group">
              <label htmlFor="location-input" className="field-label">
                Lokasi / Unit Terkait
              </label>
              <input
                id="location-input"
                type="text"
                className="nb-input"
                placeholder="Contoh: Gedung Kuliah Bersama Lt. 2"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                aria-invalid={Boolean(fieldErrors.location)}
              />
              {fieldErrors.location && (
                <p className="field-error" role="alert">
                  {fieldErrors.location}
                </p>
              )}
            </div>
          </div>

          <div className="field-group">
            <label htmlFor="title-input" className="field-label">
              Judul Aspirasi
            </label>
            <input
              id="title-input"
              type="text"
              className="nb-input"
              placeholder="Ringkasan masalah secara spesifik dan jelas (min. 10 karakter)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={Boolean(fieldErrors.title)}
            />
            {fieldErrors.title && (
              <p className="field-error" role="alert">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="description-input" className="field-label">
              Kronologi &amp; Usulan Tindak Lanjut
            </label>
            <textarea
              id="description-input"
              className="nb-textarea"
              placeholder="Uraikan fakta kejadian, dampak yang dirasakan mahasiswa, dan solusi yang diharapkan (min. 20 karakter)..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              aria-invalid={Boolean(fieldErrors.description)}
            />
            {fieldErrors.description && (
              <p className="field-error" role="alert">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className="field-group">
            <label htmlFor="attachment-input" className="field-label">
              Bukti Pendukung (Opsional, Foto atau PDF maks. 5 MB)
            </label>
            <input
              id="attachment-input"
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              className="nb-input"
              onChange={handleFileChange}
            />
            {attachmentError && (
              <p className="field-error" role="alert">
                {attachmentError}
              </p>
            )}
            {attachmentName && (
              <p className="field-hint" style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Paperclip size={14} strokeWidth={2} aria-hidden="true" />
                <span>Berkas terlampir: {attachmentName}</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            className="nb-btn nb-btn-primary nb-btn-full"
            style={{ minHeight: '48px', fontSize: '0.9375rem' }}
            disabled={submitting}
          >
            {submitting ? 'Mengirim ke Sistem Tiket...' : 'Kirim Aspirasi'}
          </button>
        </form>
      )}
    </section>
  )
}
