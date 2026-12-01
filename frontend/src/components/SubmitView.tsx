import { AlertCircle, ArrowLeft, Check, Copy, FileText, Lock, Paperclip, Shield } from 'lucide-react'
import { useState } from 'react'
import { ApiRequestError, createAspiration, saveTicketCode } from '../api/client'
import type { Aspiration, AspirationCategory, PrivacyMode } from '../types/aspiration'
import {
  bodyCopy,
  btn,
  card,
  cn,
  fieldError,
  fieldGroup,
  fieldHint,
  fieldLabel,
  input,
  monoCode,
  pageTitle,
  select,
  textarea,
} from '../lib/ui'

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

function segLabel(active: boolean) {
  return cn(
    'flex min-h-11 items-center justify-center gap-2 rounded-control border-2 border-ink bg-surface-muted px-3 py-2 text-sm font-bold text-fg-secondary',
    active && 'bg-fg text-surface shadow-sm',
  )
}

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
    <section aria-labelledby="submit-heading" className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <button type="button" className={btn()} onClick={onBack}>
          <ArrowLeft size={16} strokeWidth={2.2} aria-hidden="true" />
          <span>Kembali ke Daftar Laporan</span>
        </button>
        <span className={cn(monoCode, 'text-fg-muted')}>
          FORMULIR PENGADUAN &amp; ASPIRASI
        </span>
      </div>

      {createdTicket ? (
        <div
          className="flex flex-col gap-3 border-2 border-resolved-border bg-resolved-bg p-5 text-resolved-text shadow-[4px_4px_0px_var(--color-resolved-border)]"
          role="status"
          aria-live="polite"
        >
          <div className="flex items-center gap-2 text-[1.125rem] font-extrabold">
            <Check size={20} strokeWidth={2.5} aria-hidden="true" />
            <span>Laporan Berhasil Teregistrasi</span>
          </div>
          <p className={cn(bodyCopy, 'text-inherit')}>
            Simpan kode tiket di bawah ini untuk memantau proses verifikasi dan tindak lanjut
            pengaduan atau aspirasi Anda.
          </p>
          <div className="flex flex-wrap items-center justify-between gap-3 border-2 border-ink bg-surface p-3.5">
            <div>
              <div className={fieldHint}>Kode Tiket Anda</div>
              <div className="font-mono text-[1.375rem] font-extrabold text-fg">
                {createdTicket.ticket_code}
              </div>
            </div>
            <button type="button" className={btn()} onClick={handleCopyCode}>
              {copied ? <Check size={16} strokeWidth={2.2} aria-hidden="true" /> : <Copy size={16} strokeWidth={2.2} aria-hidden="true" />}
              <span>{copied ? 'Tersalin' : 'Salin Kode'}</span>
            </button>
          </div>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              className={btn('primary')}
              onClick={() => onTrackTicket(createdTicket.ticket_code)}
            >
              <FileText size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>Lihat Stepper Tiket Ini</span>
            </button>
            <button
              type="button"
              className={btn()}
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
        <form className={cn(card, 'flex flex-col gap-5')} onSubmit={handleSubmit} noValidate>
          <div>
            <h1 id="submit-heading" className={pageTitle}>
              Kirim Pengaduan &amp; Aspirasi
            </h1>
            <p className={cn(bodyCopy, 'mt-1.5')}>
              Identitas NIM hanya dihash untuk validasi mahasiswa aktif dan tidak pernah ditampilkan
              ke publik.
            </p>
          </div>

          {formError && (
            <div
              className="flex flex-col gap-1.5 border-2 border-rejected-border bg-rejected-bg p-3.5 text-rejected-text"
              role="alert"
            >
              <div className="flex items-center gap-2 font-extrabold">
                <AlertCircle size={18} strokeWidth={2.2} aria-hidden="true" />
                <span>{formError}</span>
              </div>
            </div>
          )}

          <fieldset className="m-0 flex flex-col gap-2 border-0 p-0">
            <legend className={cn(fieldLabel, 'mb-1.5')}>
              Mode Tampilan Identitas Publik
            </legend>
            <div className="grid grid-cols-2 gap-2">
              <label className={segLabel(privacyMode === 'anonymous')} htmlFor="priv-anon">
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

              <label className={segLabel(privacyMode === 'faculty_initial')} htmlFor="priv-fac">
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className={fieldGroup}>
              <label htmlFor="student-id-input" className={fieldLabel}>
                NIM / ID Mahasiswa SSO
              </label>
              <input
                id="student-id-input"
                type="text"
                className={cn(input, 'tracking-[0.02em]')}
                placeholder="Contoh: 2306123456"
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                aria-invalid={Boolean(fieldErrors.student_id)}
              />
              {fieldErrors.student_id ? (
                <p className={fieldError} role="alert">
                  {fieldErrors.student_id}
                </p>
              ) : (
                <p className={fieldHint}>Disimpan sebagai hash SHA-256 tergarami.</p>
              )}
            </div>

            <div className={fieldGroup}>
              <label htmlFor="faculty-select" className={fieldLabel}>
                Fakultas Asal
              </label>
              <select
                id="faculty-select"
                className={select}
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
                <p className={fieldError} role="alert">
                  {fieldErrors.sender_faculty}
                </p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className={fieldGroup}>
              <label htmlFor="category-select" className={fieldLabel}>
                Kategori Laporan
              </label>
              <select
                id="category-select"
                className={select}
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

            <div className={fieldGroup}>
              <label htmlFor="location-input" className={fieldLabel}>
                Lokasi / Unit Terkait
              </label>
              <input
                id="location-input"
                type="text"
                className={input}
                placeholder="Contoh: Gedung Kuliah Bersama Lt. 2"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                aria-invalid={Boolean(fieldErrors.location)}
              />
              {fieldErrors.location && (
                <p className={fieldError} role="alert">
                  {fieldErrors.location}
                </p>
              )}
            </div>
          </div>

          <div className={fieldGroup}>
            <label htmlFor="title-input" className={fieldLabel}>
              Judul Pengaduan / Aspirasi
            </label>
            <input
              id="title-input"
              type="text"
              className={input}
              placeholder="Ringkasan masalah secara spesifik dan jelas (min. 10 karakter)"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              aria-invalid={Boolean(fieldErrors.title)}
            />
            {fieldErrors.title && (
              <p className={fieldError} role="alert">
                {fieldErrors.title}
              </p>
            )}
          </div>

          <div className={fieldGroup}>
            <label htmlFor="description-input" className={fieldLabel}>
              Kronologi &amp; Usulan Tindak Lanjut
            </label>
            <textarea
              id="description-input"
              className={textarea}
              placeholder="Uraikan fakta kejadian, dampak yang dirasakan mahasiswa, dan solusi yang diharapkan (min. 20 karakter)..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              aria-invalid={Boolean(fieldErrors.description)}
            />
            {fieldErrors.description && (
              <p className={fieldError} role="alert">
                {fieldErrors.description}
              </p>
            )}
          </div>

          <div className={fieldGroup}>
            <label htmlFor="attachment-input" className={fieldLabel}>
              Bukti Pendukung (Opsional, Foto atau PDF maks. 5 MB)
            </label>
            <input
              id="attachment-input"
              type="file"
              accept=".jpg,.jpeg,.png,.pdf"
              className={cn(
                input,
                'file:mr-3 file:cursor-pointer file:rounded-control file:border-2 file:border-ink file:bg-surface-muted file:px-3 file:py-1 file:text-xs file:font-bold file:text-fg',
              )}
              onChange={handleFileChange}
            />
            {attachmentError && (
              <p className={fieldError} role="alert">
                {attachmentError}
              </p>
            )}
            {attachmentName && (
              <p className={cn(fieldHint, 'flex items-center gap-1.5')}>
                <Paperclip size={14} strokeWidth={2} aria-hidden="true" />
                <span>Berkas terlampir: {attachmentName}</span>
              </p>
            )}
          </div>

          <button
            type="submit"
            className={btn('primary', 'min-h-12 w-full text-[0.9375rem]')}
            disabled={submitting}
          >
            {submitting ? 'Mengirim ke Sistem Tiket...' : 'Kirim Pengaduan / Aspirasi'}
          </button>
        </form>
      )}
    </section>
  )
}
