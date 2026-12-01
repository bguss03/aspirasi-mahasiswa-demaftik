import { AlertCircle, RefreshCw, Search } from 'lucide-react'
import { useState } from 'react'
import type { Aspiration, FeedMeta } from '../types/aspiration'
import { AspirationCard } from './AspirationCard'

const CATEGORIES = [
  'Semua',
  'Fasilitas',
  'Akademik',
  'UKT & Beasiswa',
  'Kemahasiswaan',
  'Kebijakan Kampus',
] as const

interface FeedViewProps {
  items: Aspiration[]
  meta: FeedMeta
  loading: boolean
  error: string | null
  category: string
  searchQuery: string
  sort: 'newest' | 'popular'
  upvotingCode: string | null
  onCategoryChange: (cat: string) => void
  onSearchChange: (q: string) => void
  onSortChange: (sort: 'newest' | 'popular') => void
  onResetFilters: () => void
  onRetry: () => void
  onToggleUpvote: (ticketCode: string) => void
  onTrackTicket: (ticketCode: string) => void
}

export function FeedView({
  items,
  meta,
  loading,
  error,
  category,
  searchQuery,
  sort,
  upvotingCode,
  onCategoryChange,
  onSearchChange,
  onSortChange,
  onResetFilters,
  onRetry,
  onToggleUpvote,
  onTrackTicket,
}: FeedViewProps) {
  const [quickTicket, setQuickTicket] = useState('')

  function handleQuickLookup(e: React.FormEvent) {
    e.preventDefault()
    if (!quickTicket.trim()) return
    onTrackTicket(quickTicket.trim().toUpperCase())
  }

  return (
    <section aria-labelledby="feed-heading" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
      <div className="nb-card masthead-card">
        <div>
          <h1 id="feed-heading" className="page-title">
            Ruang Aspirasi &amp; Advokasi Mahasiswa
          </h1>
          <p className="body-copy" style={{ marginTop: '8px' }}>
            Arsip terbuka pengawalan isu akademik, fasilitas, dan kesejahteraan mahasiswa oleh
            Komisi Advokasi DPM dan BEM.
          </p>
        </div>

        <div className="docket-stats-grid" aria-label="Ringkasan tiket terbuka dari basis data">
          <div className="stat-cell">
            <span className="stat-value">{meta.total_public}</span>
            <span className="stat-label">Tiket Publik</span>
          </div>
          <div className="stat-cell">
            <span className="stat-value">{meta.escalated_count}</span>
            <span className="stat-label">Dikawal ke Kampus</span>
          </div>
          <div className="stat-cell">
            <span className="stat-value">{meta.resolved_count}</span>
            <span className="stat-label">Ada Tanggapan</span>
          </div>
        </div>

        <form className="search-row" onSubmit={handleQuickLookup} role="search" aria-label="Lacak cepat kode tiket">
          <div style={{ flex: 1 }}>
            <label htmlFor="quick-ticket-input" className="sr-only">
              Masukkan nomor tiket untuk pelacakan cepat
            </label>
            <input
              id="quick-ticket-input"
              type="text"
              className="nb-input mono-code"
              placeholder="Cek cepat kode tiket (contoh: ASP-2026-0418)"
              value={quickTicket}
              onChange={(e) => setQuickTicket(e.target.value)}
            />
          </div>
          <button type="submit" className="nb-btn nb-btn-ink">
            <Search size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>Cek Status Tiket</span>
          </button>
        </form>
      </div>

      <div className="nb-card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div className="filter-strip" role="group" aria-label="Filter kategori aspirasi">
          {CATEGORIES.map((cat) => {
            const active = category === cat
            return (
              <button
                key={cat}
                type="button"
                className={`nb-btn ${active ? 'nb-btn-ink' : ''}`}
                onClick={() => onCategoryChange(cat)}
                aria-pressed={active}
              >
                {cat}
              </button>
            )
          })}
        </div>

        <div className="controls-bar">
          <div style={{ flex: 1 }}>
            <label htmlFor="feed-search-input" className="sr-only">
              Cari kata kunci judul atau lokasi aspirasi
            </label>
            <input
              id="feed-search-input"
              type="search"
              className="nb-input"
              placeholder="Cari kata kunci judul, lokasi, atau kode tiket..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          <div style={{ minWidth: '210px' }}>
            <label htmlFor="feed-sort-select" className="sr-only">
              Urutkan daftar aspirasi
            </label>
            <select
              id="feed-sort-select"
              className="nb-select"
              value={sort}
              onChange={(e) => onSortChange(e.target.value as 'newest' | 'popular')}
            >
              <option value="newest">Urutkan: Terbaru</option>
              <option value="popular">Urutkan: Dukungan Terbanyak</option>
            </select>
          </div>
        </div>
      </div>

      {loading && (
        <div className="nb-card" role="status" aria-live="polite">
          <p className="mono-code" style={{ margin: '0 0 12px', color: 'var(--text-muted)' }}>
            Memuat arsip aspirasi dari server PostgreSQL...
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} aria-hidden="true">
            <div style={{ height: '20px', width: '40%', background: 'var(--bg-surface-muted)', border: '1px solid var(--border-subtle)' }} />
            <div style={{ height: '24px', width: '85%', background: 'var(--bg-surface-muted)', border: '1px solid var(--border-subtle)' }} />
            <div style={{ height: '48px', width: '100%', background: 'var(--bg-surface-muted)', border: '1px solid var(--border-subtle)' }} />
          </div>
        </div>
      )}

      {!loading && error && (
        <div className="nb-card moderation-alert-box" role="alert">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800 }}>
            <AlertCircle size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>Gagal Memuat Daftar Aspirasi</span>
          </div>
          <p className="body-copy" style={{ color: 'inherit' }}>
            {error}
          </p>
          <div>
            <button type="button" className="nb-btn" onClick={onRetry}>
              <RefreshCw size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>Coba Muat Ulang</span>
            </button>
          </div>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className="nb-card" style={{ textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px' }}>
          <Search size={28} strokeWidth={2} color="var(--text-muted)" aria-hidden="true" />
          <h2 className="section-title">
            Belum Ada Laporan di Filter {category !== 'Semua' ? `"${category}"` : 'Saat Ini'}
          </h2>
          <p className="body-copy">
            Filter kategori atau kata kunci pencarian saat ini belum memiliki tiket terpublikasi.
            Hapus filter untuk melihat seluruh arsip advokasi yang aktif.
          </p>
          <button type="button" className="nb-btn nb-btn-ink" onClick={onResetFilters}>
            Reset Filter Kategori
          </button>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {items.map((item) => (
            <AspirationCard
              key={item.ticket_code}
              item={item}
              isUpvoting={upvotingCode === item.ticket_code}
              onToggleUpvote={onToggleUpvote}
              onTrackTicket={onTrackTicket}
            />
          ))}
        </div>
      )}
    </section>
  )
}
