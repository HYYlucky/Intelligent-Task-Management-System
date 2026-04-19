import { Link, Outlet, useLocation } from 'react-router-dom'

export function RootLayout() {
  const location = useLocation()
  const nav = [
    { to: '/', label: 'Home' },
    { to: '/tasks', label: 'Tasks' },
    { to: '/ai', label: 'AI' },
  ]

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-10 border-b border-brand-primary/10 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="h-8 w-8 rounded-lg bg-brand-primary shadow-soft" aria-hidden="true" />
            <div className="leading-tight">
              <div className="text-sm font-semibold text-brand-text">Intelligent Task Management</div>
              <div className="text-xs text-brand-text/70">Phase 4 workbench</div>
            </div>
          </div>
          <nav className="flex items-center gap-2">
            {nav.map((n) => {
              const active = location.pathname === n.to
              return (
                <Link
                  key={n.to}
                  to={n.to}
                  className={[
                    'rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
                    active ? 'bg-brand-bg text-brand-text' : 'text-brand-text/70 hover:bg-brand-bg',
                  ].join(' ')}
                >
                  {n.label}
                </Link>
              )
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-10">
        <Outlet />
      </main>

      <footer className="border-t border-brand-primary/10 bg-white/50">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-6 text-xs text-brand-text/70 md:flex-row md:items-center md:justify-between">
          <div>Built for AI/LLM Developer Track</div>
          <div>Frontend workbench MVP</div>
        </div>
      </footer>
    </div>
  )
}
