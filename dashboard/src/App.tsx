import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { BarChart3, Compass, Database, Layers, Radio } from 'lucide-react'
import ApplicationsTab from './components/ApplicationsTab'
import DataExplorerTab from './components/DataExplorerTab'
import MetricsTab from './components/MetricsTab'
import OverviewTab from './components/OverviewTab'
import SimulatorTab from './components/SimulatorTab'
import type { BenchmarkData, LaunchPreset, ReplayData, TabId } from './data/types'

const NAV_TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <Compass className="h-3.5 w-3.5" /> },
  { id: 'simulator', label: 'Live Simulator', icon: <Radio className="h-3.5 w-3.5" /> },
  { id: 'metrics', label: 'Metrics & Graphs', icon: <BarChart3 className="h-3.5 w-3.5" /> },
  { id: 'explorer', label: 'Data & Audit', icon: <Database className="h-3.5 w-3.5" /> },
  { id: 'applications', label: 'Use Cases', icon: <Layers className="h-3.5 w-3.5" /> },
]

export default function App() {
  const [tab, setTab] = useState<TabId>('overview')
  const [benchmark, setBenchmark] = useState<BenchmarkData | null>(null)
  const [replay, setReplay] = useState<ReplayData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pendingPreset, setPendingPreset] = useState<LaunchPreset | null>(null)
  const [scrolled, setScrolled] = useState(false)

  // Shared-element sliding active pill for navigation tabs
  const navRef = useRef<HTMLElement>(null)
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({})
  const [pill, setPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  })

  useLayoutEffect(() => {
    const updatePill = () => {
      const btn = tabRefs.current[tab]
      if (!btn) return
      setPill({ left: btn.offsetLeft, width: btn.offsetWidth, ready: true })
    }
    updatePill()
    window.addEventListener('resize', updatePill)
    return () => window.removeEventListener('resize', updatePill)
  }, [tab])

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    let cancelled = false
    Promise.all([
      fetch('/data/benchmark.json').then((r) => {
        if (!r.ok) throw new Error(`Failed to load benchmark.json (${r.status})`)
        return r.json() as Promise<BenchmarkData>
      }),
      fetch('/data/replay.json').then((r) => {
        if (!r.ok) throw new Error(`Failed to load replay.json (${r.status})`)
        return r.json() as Promise<ReplayData>
      }),
    ])
      .then(([b, rep]) => {
        if (!cancelled) {
          setBenchmark(b)
          setReplay(rep)
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load research datasets')
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  const switchTab = (next: TabId) => {
    if (next === tab) return
    setTab(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleLaunchPreset = (preset: LaunchPreset) => {
    setPendingPreset(preset)
    setTab('simulator')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-[#090f16] text-slate-100">
      {/* Top Sticky Navigation */}
      <header
        className={`sticky top-0 z-40 border-b backdrop-blur-md transition-[background-color,border-color] duration-300 ${
          scrolled
            ? 'border-[#25364a] bg-[#090f16]/95'
            : 'border-[#1a2736] bg-[#090f16]/85'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            onClick={() => switchTab('overview')}
            className="group flex items-center gap-3 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-400/35 bg-teal-400/10 font-mono text-xs font-bold text-teal-300 transition-colors duration-200 group-hover:border-teal-300/60 group-hover:bg-teal-400/20">
              ST
            </div>
            <div>
              <div className="font-display text-[15px] font-bold leading-tight tracking-tight text-white">
                EdgeIoT Anomaly Lab
              </div>
              <div className="text-[11px] font-medium text-slate-400">
                Hybrid Spatio-Temporal Research Showcase
              </div>
            </div>
          </button>

          <nav
            ref={navRef}
            role="tablist"
            aria-label="Dashboard sections"
            className="relative flex flex-wrap items-center gap-1 rounded-xl border border-[#203042] bg-[#0f1722] p-1"
          >
            {/* Sliding active pill */}
            {pill.ready && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute bottom-1 top-1 rounded-lg bg-teal-400 transition-[transform,width] duration-300 ease-expo-out"
                style={{
                  transform: `translateX(${pill.left - 4}px)`,
                  width: `${pill.width}px`,
                }}
              />
            )}
            {NAV_TABS.map((t) => {
              const active = tab === t.id
              return (
                <button
                  key={t.id}
                  ref={(el) => {
                    tabRefs.current[t.id] = el
                  }}
                  role="tab"
                  aria-selected={active}
                  onClick={() => switchTab(t.id)}
                  className={`relative z-10 inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors duration-200 ${
                    active ? 'text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {t.icon}
                  <span className="whitespace-nowrap">{t.label}</span>
                </button>
              )
            })}
          </nav>
        </div>
      </header>

      {/* Main Content with smooth keyed entrance transition */}
      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6">
        {error ? (
          <div className="panel animate-panel-swap border-rose-500/40 p-8 text-center">
            <h2 className="text-lg font-bold text-rose-300">Dataset Load Error</h2>
            <p className="mt-2 text-sm text-slate-300">{error}</p>
          </div>
        ) : !benchmark ? (
          <div className="panel p-14 text-center">
            <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-teal-400 border-t-transparent" />
            <p className="mt-3 text-sm text-slate-400">
              Loading benchmark data &amp; IoT replay…
            </p>
          </div>
        ) : (
          <div key={tab} className="animate-tab-enter">
            {tab === 'overview' && <OverviewTab data={benchmark} onNavigate={switchTab} />}
            {tab === 'simulator' && (
              <SimulatorTab
                replayData={replay}
                incomingPreset={pendingPreset}
                onPresetConsumed={() => setPendingPreset(null)}
              />
            )}
            {tab === 'metrics' && <MetricsTab data={benchmark} />}
            {tab === 'explorer' && <DataExplorerTab data={benchmark} />}
            {tab === 'applications' && <ApplicationsTab onLaunchPreset={handleLaunchPreset} />}
          </div>
        )}
      </main>

      <footer className="mt-12 border-t border-[#1a2736] bg-[#080d13] py-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-slate-400 sm:px-6">
          <span>
            Hybrid Spatio-Temporal Anomaly Detection in IoT Sensor Networks Using Edge Intelligence
          </span>
          <span className="font-mono text-slate-400">
            Nayan Raj · Rishav Tandon · Dr. R. Subash · SRMIST
          </span>
        </div>
      </footer>
    </div>
  )
}
