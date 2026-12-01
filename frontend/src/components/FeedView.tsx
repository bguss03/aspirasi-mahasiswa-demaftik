import { AlertCircle, RefreshCw, Search } from 'lucide-react'
import { useState } from 'react'
import type { Aspiration, FeedMeta } from '../types/aspiration'
import { bodyCopy, btn, card, cn, input, monoCode, pageTitle, sectionTitle, select } from '../lib/ui'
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
    <section aria-labelledby="feed-heading" className="flex flex-col gap-5">
      <div className={cn(card, 'flex flex-col gap-4')}>
        <div>
          <h1 id="feed-heading" className={pageTitle}>
            Ruang Pengaduan &amp; Aspirasi Mahasiswa
          </h1>
          <p className={cn(bodyCopy, 'mt-2')}>
            Wadah terbuka penyampaian pengaduan dan aspirasi mahasiswa terkait fasilitas, akademik,
            serta kebijakan kampus.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2" aria-label="Ringkasan tiket terbuka dari basis data">
          <div className="flex flex-col gap-0.5 border-2 border-ink bg-surface-muted px-3 py-2.5">
            <span className="font-mono text-xl leading-[1.2] font-bold text-fg">{meta.total_public}</span>
            <span className="text-xs font-semibold text-fg-muted">Tiket Publik</span>
          </div>
          <div className="flex flex-col gap-0.5 border-2 border-ink bg-surface-muted px-3 py-2.5">
            <span className="font-mono text-xl leading-[1.2] font-bold text-fg">{meta.escalated_count}</span>
            <span className="text-xs font-semibold text-fg-muted">Dikawal ke Kampus</span>
          </div>
          <div className="flex flex-col gap-0.5 border-2 border-ink bg-surface-muted px-3 py-2.5">
            <span className="font-mono text-xl leading-[1.2] font-bold text-fg">{meta.resolved_count}</span>
            <span className="text-xs font-semibold text-fg-muted">Ada Tanggapan</span>
          </div>
        </div>

        <form className="flex flex-col gap-2 sm:flex-row sm:items-stretch" onSubmit={handleQuickLookup} role="search" aria-label="Lacak cepat kode tiket">
          <div className="flex-1">
            <label htmlFor="quick-ticket-input" className="sr-only">
              Masukkan nomor tiket untuk pelacakan cepat
            </label>
            <input
              id="quick-ticket-input"
              type="text"
              className={cn(input, monoCode)}
              placeholder="Cek cepat kode tiket (contoh: ASP-2026-0418)"
              value={quickTicket}
              onChange={(e) => setQuickTicket(e.target.value)}
            />
          </div>
          <button type="submit" className={btn('ink')}>
            <Search size={16} strokeWidth={2.2} aria-hidden="true" />
            <span>Cek Status Tiket</span>
          </button>
        </form>
      </div>

      <div className={cn(card, 'flex flex-col gap-3')}>
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter kategori aspirasi">
          {CATEGORIES.map((cat) => {
            const active = category === cat
            return (
              <button
                key={cat}
                type="button"
                className={btn(active ? 'ink' : 'default')}
                onClick={() => onCategoryChange(cat)}
                aria-pressed={active}
              >
                {cat}
              </button>
            )
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex-1">
            <label htmlFor="feed-search-input" className="sr-only">
              Cari kata kunci judul atau lokasi aspirasi
            </label>
            <input
              id="feed-search-input"
              type="search"
              className={input}
              placeholder="Cari kata kunci judul, lokasi, atau kode tiket..."
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
          </div>

          <div className="min-w-[210px]">
            <label htmlFor="feed-sort-select" className="sr-only">
              Urutkan daftar aspirasi
            </label>
            <select
              id="feed-sort-select"
              className={select}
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
        <div className={card} role="status" aria-live="polite">
          <p className={cn(monoCode, 'mt-0 mb-3 text-fg-muted')}>
            Memuat arsip aspirasi dari server PostgreSQL...
          </p>
          <div className="flex flex-col gap-2.5" aria-hidden="true">
            <div className="h-5 w-2/5 border border-subtle bg-surface-muted" />
            <div className="h-6 w-[85%] border border-subtle bg-surface-muted" />
            <div className="h-12 w-full border border-subtle bg-surface-muted" />
          </div>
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
            <AlertCircle size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>Gagal Memuat Pengaduan &amp; Aspirasi</span>
          </div>
          <p className={cn(bodyCopy, 'text-inherit')}>
            {error}
          </p>
          <div>
            <button type="button" className={btn()} onClick={onRetry}>
              <RefreshCw size={16} strokeWidth={2.2} aria-hidden="true" />
              <span>Coba Muat Ulang</span>
            </button>
          </div>
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div className={cn(card, 'flex flex-col items-center gap-3 text-center')}>
          <Search size={28} strokeWidth={2} className="text-fg-muted" aria-hidden="true" />
          <h2 className={sectionTitle}>
            Belum Ada Laporan di Filter {category !== 'Semua' ? `"${category}"` : 'Saat Ini'}
          </h2>
          <p className={bodyCopy}>
            Filter kategori atau kata kunci pencarian saat ini belum memiliki tiket terpublikasi.
            Hapus filter untuk melihat seluruh arsip advokasi yang aktif.
          </p>
          <button type="button" className={btn('ink')} onClick={onResetFilters}>
            Reset Filter Kategori
          </button>
        </div>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="flex flex-col gap-4">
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
