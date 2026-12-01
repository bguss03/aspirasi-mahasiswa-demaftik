import { FileSearch, MessageSquare, Moon, Plus, Sun } from 'lucide-react'
import { btn } from '../lib/ui'

export type ActiveView = 'feed' | 'submit' | 'track'

interface NavbarProps {
  activeView: ActiveView
  theme: 'light' | 'dark'
  onNavigate: (view: ActiveView) => void
  onToggleTheme: () => void
}

export function Navbar({
  activeView,
  theme,
  onNavigate,
  onToggleTheme,
}: NavbarProps) {
  return (
    <>
      <header className="sticky top-0 z-40 border-b-2 border-ink bg-surface">
        <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-3 px-4 sm:h-16 sm:px-6 lg:px-8">
          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              className="inline-flex min-h-9 items-center justify-center whitespace-nowrap rounded-control border-2 border-ink bg-fg px-2.5 py-1 font-mono text-xs font-bold tracking-[0.02em] text-surface"
              onClick={() => onNavigate('feed')}
              aria-label="Kembali ke beranda Pengaduan dan Aspirasi Mahasiswa"
            >
              [LOGO] DPM/BEM
            </button>
            <span className="hidden text-[0.8125rem] font-bold tracking-[0.03em] text-fg-secondary uppercase sm:inline">Kanal Pengaduan &amp; Aspirasi Mahasiswa</span>
          </div>

          <nav className="hidden items-center gap-2 sm:flex" aria-label="Navigasi utama">
            <button
              type="button"
              className={btn(activeView === 'feed' ? 'navActive' : 'ghost')}
              onClick={() => onNavigate('feed')}
              aria-current={activeView === 'feed' ? 'page' : undefined}
            >
              <MessageSquare size={16} strokeWidth={2} aria-hidden="true" />
              <span>Pengaduan &amp; Aspirasi</span>
            </button>
            <button
              type="button"
              className={btn(activeView === 'track' ? 'navActive' : 'ghost')}
              onClick={() => onNavigate('track')}
              aria-current={activeView === 'track' ? 'page' : undefined}
            >
              <FileSearch size={16} strokeWidth={2} aria-hidden="true" />
              <span>Cek Tiket</span>
            </button>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              className={btn()}
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
              aria-pressed={theme === 'dark'}
            >
              {theme === 'dark' ? (
                <Sun size={18} strokeWidth={2} aria-hidden="true" />
              ) : (
                <Moon size={18} strokeWidth={2} aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              className={btn('primary', 'hidden sm:inline-flex')}
              onClick={() => onNavigate('submit')}
              aria-current={activeView === 'submit' ? 'page' : undefined}
            >
              <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
              <span>Buat Laporan</span>
            </button>
          </div>
        </div>
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-ink bg-surface px-3 pt-1.5 pb-[calc(6px+env(safe-area-inset-bottom))] sm:hidden" aria-label="Navigasi seluler">
        <div className="mx-auto grid max-w-[520px] grid-cols-3 items-center gap-2">
          <button
            type="button"
            className={btn(activeView === 'feed' ? 'navActive' : 'default')}
            onClick={() => onNavigate('feed')}
            aria-current={activeView === 'feed' ? 'page' : undefined}
          >
            <MessageSquare size={16} strokeWidth={2} aria-hidden="true" />
            <span>Laporan</span>
          </button>

          <button
            type="button"
            className={btn(activeView === 'track' ? 'default' : 'primary')}
            onClick={() => onNavigate('submit')}
            aria-current={activeView === 'submit' ? 'page' : undefined}
          >
            <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
            <span>Kirim</span>
          </button>

          <button
            type="button"
            className={btn(activeView === 'track' ? 'navActive' : 'default')}
            onClick={() => onNavigate('track')}
            aria-current={activeView === 'track' ? 'page' : undefined}
          >
            <FileSearch size={16} strokeWidth={2} aria-hidden="true" />
            <span>Cek Tiket</span>
          </button>
        </div>
      </nav>
    </>
  )
}
