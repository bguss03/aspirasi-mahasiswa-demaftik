import { useCallback, useEffect, useState } from 'react'
import { ApiRequestError, fetchAspirations, toggleUpvote } from './api/client'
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
    <div className="flex min-h-dvh flex-col">
      <a href="#main-content" className="absolute top-2 -left-[9999px] z-[100] min-h-11 border-2 border-ink bg-fg px-4 py-3 font-bold text-surface no-underline focus:left-4">
        Lewati ke konten utama
      </a>

      <Navbar
        activeView={activeView}
        theme={theme}
        onNavigate={handleNavigate}
        onToggleTheme={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
      />

      <main id="main-content" className="mx-auto flex w-full max-w-measure flex-1 flex-col gap-5 px-4 pt-5 pb-[calc(88px+env(safe-area-inset-bottom))] sm:px-6 sm:pt-7 sm:pb-14 lg:px-4 lg:pt-8 lg:pb-16">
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
    </div>
  )
}

export default App
