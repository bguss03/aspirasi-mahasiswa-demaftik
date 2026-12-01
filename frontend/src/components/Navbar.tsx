import { FileSearch, MessageSquare, Moon, Plus, Shield, Sun } from 'lucide-react'

export type ActiveView = 'feed' | 'submit' | 'track'

interface NavbarProps {
  activeView: ActiveView
  theme: 'light' | 'dark'
  onNavigate: (view: ActiveView) => void
  onToggleTheme: () => void
  onOpenAdmin: () => void
}

export function Navbar({
  activeView,
  theme,
  onNavigate,
  onToggleTheme,
  onOpenAdmin,
}: NavbarProps) {
  return (
    <>
      <header className="top-nav">
        <div className="top-nav-inner">
          <div className="brand-lockup">
            <button
              type="button"
              className="logo-stamp"
              onClick={() => onNavigate('feed')}
              aria-label="Kembali ke beranda Aspirasi DPM BEM"
            >
              [LOGO] DPM/BEM
            </button>
            <span className="brand-subtitle">Kanal Advokasi Mahasiswa</span>
          </div>

          <nav className="desktop-nav-links" aria-label="Navigasi utama">
            <button
              type="button"
              className={`nb-btn ${activeView === 'feed' ? 'nb-btn-nav-active' : 'nb-btn-ghost'}`}
              onClick={() => onNavigate('feed')}
              aria-current={activeView === 'feed' ? 'page' : undefined}
            >
              <MessageSquare size={16} strokeWidth={2} aria-hidden="true" />
              <span>Aspirasi Publik</span>
            </button>
            <button
              type="button"
              className={`nb-btn ${activeView === 'track' ? 'nb-btn-nav-active' : 'nb-btn-ghost'}`}
              onClick={() => onNavigate('track')}
              aria-current={activeView === 'track' ? 'page' : undefined}
            >
              <FileSearch size={16} strokeWidth={2} aria-hidden="true" />
              <span>Cek Tiket</span>
            </button>
            <button
              type="button"
              className="nb-btn nb-btn-ghost"
              onClick={onOpenAdmin}
            >
              <Shield size={16} strokeWidth={2} aria-hidden="true" />
              <span>Komisi DPM</span>
            </button>
          </nav>

          <div className="top-nav-actions">
            <button
              type="button"
              className="nb-btn mobile-only-btn"
              onClick={onOpenAdmin}
              aria-label="Buka Panel Komisi DPM"
            >
              <Shield size={16} strokeWidth={2} aria-hidden="true" />
              <span>DPM</span>
            </button>

            <button
              type="button"
              className="nb-btn"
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
              className="nb-btn nb-btn-primary desktop-only-cta"
              onClick={() => onNavigate('submit')}
              aria-current={activeView === 'submit' ? 'page' : undefined}
            >
              <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
              <span>Kirim Aspirasi</span>
            </button>
          </div>
        </div>
      </header>

      <nav className="bottom-nav" aria-label="Navigasi seluler">
        <div className="bottom-nav-inner">
          <button
            type="button"
            className={`nb-btn ${activeView === 'feed' ? 'nb-btn-nav-active' : ''}`}
            onClick={() => onNavigate('feed')}
            aria-current={activeView === 'feed' ? 'page' : undefined}
          >
            <MessageSquare size={16} strokeWidth={2} aria-hidden="true" />
            <span>Aspirasi</span>
          </button>

          <button
            type="button"
            className={`nb-btn ${activeView === 'track' ? '' : 'nb-btn-primary'}`}
            onClick={() => onNavigate('submit')}
            aria-current={activeView === 'submit' ? 'page' : undefined}
          >
            <Plus size={16} strokeWidth={2.5} aria-hidden="true" />
            <span>Kirim</span>
          </button>

          <button
            type="button"
            className={`nb-btn ${activeView === 'track' ? 'nb-btn-nav-active' : ''}`}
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
