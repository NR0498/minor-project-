import { useEffect, useState } from 'react'
import {
  BarChart3,
  Compass,
  Database,
  Layers,
  Radio,
} from 'lucide-react'
import ApplicationsTab from './components/ApplicationsTab'
import DataExplorerTab from './components/DataExplorerTab'
import MetricsTab from './components/MetricsTab'
import OverviewTab from './components/OverviewTab'
import SimulatorTab from './components/SimulatorTab'
import type { BenchmarkData, LaunchPreset, ReplayData, TabId } from './data/types'

const NAV_TABS: { id: TabId; label: string; icon: React.ReactNode }[] = [
  { id: 'overview', label: 'Overview', icon: <Compass className="h-4 w-4" /> },
  { id: 'simulator', label: 'Live Simulator', icon: <Radio className="h-4 w-4" /> },
  { id: 'metrics', label: 'Metrics & Graphs', icon: <BarChart3 className="h-4 w-4" /> },
  { id: 'explorer', label: 'Data & Audit', icon: <Database className="h-4 w-4" /> },
  { id: 'applications', label: 'Use Cases', icon: <Layers className="h-4 w-4" /> },
]

export default function App() {
  const [tab, setTab] = useState<TabId>('overview')
  const [benchmark, setBenchmark] = useState<BenchmarkData | null>(null)
  const [replay, setReplay] = useState<ReplayData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [pendingPreset, setPendingPreset] = useState<LaunchPreset | null>(null)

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

  const handleLaunchPreset = (preset: LaunchPreset) => {
    setPendingPreset(preset)
    setTab('simulator')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div className="min-h-screen bg-[#0b1117] text-slate-100">
      {/* Top Sticky Navigation */}
      <header className="sticky top-0 z-40 border-b border-[#1d2a38] bg-[#0b1117]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button
            onClick={() => setTab('overview')}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-400/40 bg-teal-400/15 font-mono text-xs font-extrabold text-teal-300">
              ST
            </div>
            <div>
              <div className="text-sm font-bold leading-tight text-white">
                EdgeIoT Anomaly Lab
              </div>
              <div className="text-[10px] font-medium text-slate-400">
                Hybrid Spatio-Temporal Research Showcase
              </div>
            </div>
          </button>

          <nav className="flex flex-wrap items-center gap-1 rounded-xl border border-[#1f2d3d] bg-[#111923] p-1">
            {NAV_TABS.map((t) => {
              const active = tab === t.id
              return (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? 'bg-teal-400 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:bg-[#1a2634] hover:text-white'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              )
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
        {error ? (
          <div className="panel border-rose-500/40 p-8 text-center">
            <h2 className="text-lg font-bold text-rose-300">Dataset Load Error</h2>
            <p className="mt-2 text-sm text-slate-300">{error}</p>
          </div>
        ) : !benchmark ? (
          <div className="panel p-12 text-center">
            <div className="mx-auto h-7 w-7 animate-spin rounded-full border-2 border-teal-400 border-t-transparent" />
            <p className="mt-3 text-sm text-slate-400">Loading benchmark data &amp; IoT replay…</p>
          </div>
        ) : (
          <>
            {tab === 'overview' && <OverviewTab data={benchmark} onNavigate={setTab} />}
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
          </>
        )}
      </main>

      <footer className="mt-10 border-t border-[#1d2a38] bg-[#0a0f15] py-5">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:px-6">
          <span>
            Hybrid Spatio-Temporal Anomaly Detection in IoT Sensor Networks Using Edge Intelligence
          </span>
          <span className="font-mono">
            Nayan Raj · Rishav Tandon · Dr. R. Subash · SRMIST
          </span>
        </div>
      </footer>
    </div>
  )
}
