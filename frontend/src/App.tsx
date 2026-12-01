import { useCallback, useEffect, useState } from 'react'
import { ApiRequestError, fetchAspirations, toggleUpvote } from './api/client'
import { AdminAdvocacyModal } from './components/AdminAdvocacyModal'
import { FeedView } from './components/FeedView'
import { Navbar, type ActiveView } from './components/Navbar'
import { SubmitView } from './components/SubmitView'
import { TrackTicketView } from './components/TrackTicketView'
import type { Aspiration, FeedMeta } from './types/aspiration'

const THEME_KEY = 'dpm_aspirasi_theme'

function getInitialTheme(): 'light' | 'dark' {
  const saved = localStorage.getItem(THEME_KEY)
  if (saved === 'light' || saved === 'dark') return saved
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark'
  }
  return 'light'
}

export function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme)
  const [activeView, setActiveView] = useState<ActiveView>('feed')
  const [selectedTicketCode, setSelectedTicketCode] = useState('ASP-2026-0418')
  const [adminOpen, setAdminOpen] = useState(false)
  const [trackRefreshKey, setTrackRefreshKey] = useState(0)

  const [category, setCategory] = useState('Semua')
  const [searchQuery, setSearchQuery] = useState('')
  const [sort, setSort] = useState<'newest' | 'popular'>('newest')

  const [items, setItems] = useState<Aspiration[]>([])
  const [meta, setMeta] = useState<FeedMeta>({
    total_public: 0,
    escalated_count: 0,
    resolved_count: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [upvotingCode, setUpvotingCode] = useState<string | null>(null)

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    localStorage.setItem(THEME_KEY, theme)
  }, [theme])

  const loadFeed = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetchAspirations({ category, q: searchQuery, sort })
      setItems(res.data)
      setMeta(res.meta)
    } catch (err) {
      setError(
        err instanceof ApiRequestError
          ? err.message
          : 'Tidak dapat terhubung ke API Go di port 8090.',
      )
    } finally {
      setLoading(false)
    }
  }, [category, searchQuery, sort])

  useEffect(() => {
    void loadFeed()
  }, [loadFeed])

  async function handleToggleUpvote(ticketCode: string) {
    setUpvotingCode(ticketCode)
    try {
      const res = await toggleUpvote(ticketCode)
      setItems((prev) =>
        prev.map((item) =>
          item.ticket_code === ticketCode
            ? { ...item, viewer_has_upvoted: res.upvoted, upvote_count: res.upvote_count }
            : item,
        ),
      )
    } catch {
      void loadFeed()
    } finally {
      setUpvotingCode(null)
    }
  }

  function handleTrackTicket(ticketCode: string) {
    setSelectedTicketCode(ticketCode)
    setActiveView('track')
    setTrackRefreshKey((k) => k + 1)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  function handleNavigate(view: ActiveView) {
    setActiveView(view)
    window.scrollTo({ top: 0, behavior: 'auto' })
  }

  return (
    <div className="app-shell">
      <a href="#main-content" className="skip-link">
        Lewati ke konten utama
      </a>

      <Navbar
        activeView={activeView}
        theme={theme}
        onNavigate={handleNavigate}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
        onOpenAdmin={() => setAdminOpen(true)}
      />

      <main id="main-content" className="main-content">
        {activeView === 'feed' && (
          <FeedView
            items={items}
            meta={meta}
            loading={loading}
            error={error}
            category={category}
            searchQuery={searchQuery}
            sort={sort}
            upvotingCode={upvotingCode}
            onCategoryChange={setCategory}
            onSearchChange={setSearchQuery}
            onSortChange={setSort}
            onResetFilters={() => {
              setCategory('Semua')
              setSearchQuery('')
            }}
            onRetry={() => void loadFeed()}
            onToggleUpvote={(code) => void handleToggleUpvote(code)}
            onTrackTicket={handleTrackTicket}
          />
        )}

        {activeView === 'submit' && (
          <SubmitView
            onBack={() => handleNavigate('feed')}
            onCreated={() => void loadFeed()}
            onTrackTicket={handleTrackTicket}
          />
        )}

        {activeView === 'track' && (
          <TrackTicketView
            initialCode={selectedTicketCode}
            refreshKey={trackRefreshKey}
            onRevised={() => void loadFeed()}
          />
        )}
      </main>

      <AdminAdvocacyModal
        open={adminOpen}
        onClose={() => setAdminOpen(false)}
        onUpdated={(updated) => {
          void loadFeed()
          setSelectedTicketCode(updated.ticket_code)
          setTrackRefreshKey((k) => k + 1)
        }}
      />
    </div>
  )
}

export default App
