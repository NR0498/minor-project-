import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowRight,
  Cpu,
  Database,
  Gauge,
  Network,
  Radio,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import type { BenchmarkData, TabId } from '../data/types'

interface OverviewTabProps {
  data: BenchmarkData
  onNavigate: (tab: TabId) => void
}

const ARCH_STEPS = [
  {
    id: 'sensors',
    label: 'IoT Sensor Grid',
    sub: '20 distributed nodes',
    latency: 'Edge capture',
    color: '#2dd4bf',
    detail:
      'Geographically distributed sensor nodes emit multi-dimensional environmental telemetry: ambient temperature (°C), relative humidity (%), Air Quality Index (AQI), and GPS coordinates (lat/lon).',
  },
  {
    id: 'ingest',
    label: 'FastAPI + SQLite',
    sub: 'Real-time ingestion',
    latency: 'Async HTTP',
    color: '#38bdf8',
    detail:
      'Incoming JSON readings update the dynamic Haversine k-NN coordinate registry and append to SQLite (or local edge ring buffer) for sliding-window historical context.',
  },
  {
    id: 'features',
    label: 'DT · DS · DR Engine',
    sub: 'Temporal, Spatial, Rate',
    latency: '8 ms total',
    color: '#f59e0b',
    detail:
      'Three interpretable statistical signals are computed in parallel: Temporal deviation DT = |xt − μ| (2 ms), k-NN spatial deviation DS (5 ms), and rate-of-change DR = |xt − xt−1| (1 ms).',
  },
  {
    id: 'fusion',
    label: 'Weighted Fusion',
    sub: 'Score = αDT + βDS + γDR',
    latency: 'O(n + k)',
    color: '#a3e635',
    detail:
      'Linear fusion balances long-term drift (α), localized spatial outliers (β), and sudden hardware spikes (γ). Flagged when Score exceeds threshold, with normalized confidence in [0, 1].',
  },
  {
    id: 'ml',
    label: 'ML Cross-Check',
    sub: 'Isolation Forest baseline',
    latency: '8 ms',
    color: '#818cf8',
    detail:
      'An unsupervised Isolation Forest runs alongside the interpretable hybrid engine as a benchmark reference, enabling direct accuracy, latency, and significance comparisons.',
  },
  {
    id: 'action',
    label: 'Alerts & Showcase',
    sub: 'Explainable dashboard',
    latency: '16 ms e2e',
    color: '#fb7185',
    detail:
      'Every alert decomposes directly into DT, DS, and DR contributions so operators know immediately whether the cause is a regional heatwave, localized cluster event, spoofing, or sensor failure.',
  },
]

export default function OverviewTab({ data, onNavigate }: OverviewTabProps) {
  const [activeStage, setActiveStage] = useState(ARCH_STEPS[2].id)
  const [calcDt, setCalcDt] = useState(4.2)
  const [calcDs, setCalcDs] = useState(2.8)
  const [calcDr, setCalcDr] = useState(5.1)
  const [calcAlpha, setCalcAlpha] = useState(0.7)
  const [calcBeta, setCalcBeta] = useState(0.1)
  const [calcGamma, setCalcGamma] = useState(0.2)
  const [calcThr, setCalcThr] = useState(3.5)

  const hybridRow = useMemo(
    () => data.models.find((m) => m.name === 'Hybrid') ?? data.models[0],
    [data.models]
  )
  const ifRow = useMemo(
    () => data.models.find((m) => m.name === 'IsolationForest'),
    [data.models]
  )

  const weighted = {
    dt: calcAlpha * calcDt,
    ds: calcBeta * calcDs,
    dr: calcGamma * calcDr,
  }
  const totalScore = weighted.dt + weighted.ds + weighted.dr
  const isAnomaly = totalScore > calcThr
  const barMax = Math.max(totalScore, calcThr, 1) * 1.15
  const selectedStage = ARCH_STEPS.find((s) => s.id === activeStage) ?? ARCH_STEPS[0]

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="panel grid-bg relative overflow-hidden p-6 sm:p-8 lg:p-10">
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-teal-400/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-sky-400/10 blur-3xl" />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3 py-1 text-xs font-medium text-teal-300">
              <Radio className="h-3.5 w-3.5" />
              Edge-Native IoT Anomaly Detection Research Showcase
            </div>
            <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl">
              Hybrid Spatio-Temporal Anomaly Detection
            </h1>
            <p className="text-base leading-relaxed text-slate-300 sm:text-lg">
              A lightweight, transparent edge-intelligence framework that fuses{' '}
              <span className="font-semibold text-sky-300">temporal deviation</span>,{' '}
              <span className="font-semibold text-amber-300">k-NN spatial correlation</span>, and{' '}
              <span className="font-semibold text-lime-300">rate-of-change detection</span> to
              catch sensor faults, heatwaves, pollution spikes, and spoofed readings in real time.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
              <span>{data.meta.authors.join(' · ')}</span>
              <span className="hidden text-slate-600 sm:inline">|</span>
              <span>{data.meta.affiliation}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate('simulator')}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition hover:bg-teal-300"
            >
              Launch Live Simulator
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={() => onNavigate('metrics')}
              className="inline-flex items-center gap-2 rounded-lg border border-[#2d4056] bg-[#172230] px-5 py-2.5 text-sm font-semibold text-slate-100 transition hover:border-slate-500 hover:bg-[#1e2d3f]"
            >
              Explore Benchmarks
            </button>
          </div>
        </div>
      </section>

      {/* Headline KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={<Database className="h-4 w-4 text-sky-300" />}
          label="Unified Dataset Scale"
          value={`${(data.meta.megaDatasetRows / 1000).toFixed(1)}K`}
          sub={`${data.meta.testSetSize.toLocaleString()} balanced test samples`}
          accent="border-t-sky-400/70"
        />
        <KpiCard
          icon={<TrendingUp className="h-4 w-4 text-teal-300" />}
          label="Hybrid F1 Score"
          value={hybridRow.f1.toFixed(4)}
          sub={`+${((hybridRow.f1 - (ifRow?.f1 ?? 0)) * 100).toFixed(1)} pts vs Isolation Forest`}
          accent="border-t-teal-400/70"
        />
        <KpiCard
          icon={<ShieldAlert className="h-4 w-4 text-amber-300" />}
          label="Hybrid Precision / Acc"
          value={`${(hybridRow.precision * 100).toFixed(1)}%`}
          sub={`${(hybridRow.accuracy * 100).toFixed(1)}% accuracy · ${hybridRow.fp} false alarms`}
          accent="border-t-amber-400/70"
        />
        <KpiCard
          icon={<Gauge className="h-4 w-4 text-lime-300" />}
          label="Edge Pipeline Latency"
          value="8 ms"
          sub="Hybrid rule score (16 ms incl. ML)"
          accent="border-t-lime-400/70"
        />
      </section>

      {/* Interactive System Architecture Flow */}
      <section className="panel p-6">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-white">End-to-End Architecture Pipeline</h2>
            <p className="text-sm text-slate-400">
              Click any stage to inspect its role, equations, and edge latency footprint.
            </p>
          </div>
          <span className="font-mono text-xs text-teal-300">Paper Section 3 · Algorithm 1</span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-6">
          {ARCH_STEPS.map((stage, idx) => {
            const isSelected = stage.id === activeStage
            return (
              <button
                key={stage.id}
                onClick={() => setActiveStage(stage.id)}
                className={`group relative rounded-xl border p-4 text-left transition ${
                  isSelected
                    ? 'border-teal-400/70 bg-[#182636] shadow-lg shadow-teal-950/30'
                    : 'border-[#233243] bg-[#0e151f] hover:border-[#344b64]'
                }`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-[11px] font-semibold text-slate-500">
                    0{idx + 1}
                  </span>
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: stage.color }}
                  />
                </div>
                <div className="text-sm font-semibold text-white">{stage.label}</div>
                <div className="mt-0.5 text-xs text-slate-400">{stage.sub}</div>
                <div
                  className="mt-3 inline-block rounded px-1.5 py-0.5 font-mono text-[10px] font-medium"
                  style={{
                    color: stage.color,
                    backgroundColor: `${stage.color}1a`,
                  }}
                >
                  {stage.latency}
                </div>
              </button>
            )
          })}
        </div>

        <div className="mt-4 rounded-xl border border-[#233243] bg-[#0d141d] p-4">
          <div className="flex items-start gap-3">
            <div
              className="mt-1 h-3 w-3 shrink-0 rounded-full"
              style={{ backgroundColor: selectedStage.color }}
            />
            <div>
              <h3 className="text-sm font-semibold text-white">
                {selectedStage.label}{' '}
                <span className="font-mono text-xs font-normal text-slate-400">
                  ({selectedStage.latency})
                </span>
              </h3>
              <p className="mt-1 text-sm leading-relaxed text-slate-300">{selectedStage.detail}</p>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Formula Sandbox + Why Hybrid */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="panel p-6 lg:col-span-7">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-white">Interactive Scoring Equation</h2>
              <p className="text-sm text-slate-400">
                Adjust components or weights to see how each signal drives an alert decision.
              </p>
            </div>
            <span className="rounded-lg border border-[#243243] bg-[#0d141d] px-3 py-1.5 font-mono text-xs text-slate-200">
              Score = <span className="text-sky-300">αDᴛ</span> +{' '}
              <span className="text-amber-300">βDꜱ</span> +{' '}
              <span className="text-lime-300">γDʀ</span>
            </span>
          </div>

          {/* Stacked visual bar */}
          <div className="mb-6 rounded-xl border border-[#233243] bg-[#0d141d] p-4">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="font-mono text-2xl font-bold tabular-nums text-white">
                  {totalScore.toFixed(2)}
                </span>
                <span className="text-xs text-slate-400">
                  vs threshold <span className="font-mono text-slate-200">{calcThr.toFixed(2)}</span>
                </span>
              </div>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  isAnomaly
                    ? 'border border-rose-400/40 bg-rose-500/15 text-rose-300'
                    : 'border border-teal-400/40 bg-teal-500/15 text-teal-300'
                }`}
              >
                {isAnomaly ? 'ANOMALY FLAGGED' : 'NORMAL READING'}
              </span>
            </div>

            <div className="relative h-7 w-full overflow-hidden rounded-lg bg-[#172230]">
              <div className="flex h-full">
                <div
                  className="h-full bg-sky-400 transition-all duration-150"
                  style={{ width: `${(weighted.dt / barMax) * 100}%` }}
                  title={`α·DT = ${weighted.dt.toFixed(2)}`}
                />
                <div
                  className="h-full bg-amber-400 transition-all duration-150"
                  style={{ width: `${(weighted.ds / barMax) * 100}%` }}
                  title={`β·DS = ${weighted.ds.toFixed(2)}`}
                />
                <div
                  className="h-full bg-lime-400 transition-all duration-150"
                  style={{ width: `${(weighted.dr / barMax) * 100}%` }}
                  title={`γ·DR = ${weighted.dr.toFixed(2)}`}
                />
              </div>
              <div
                className="absolute bottom-0 top-0 w-0.5 bg-rose-400 shadow-[0_0_8px_#fb7185]"
                style={{ left: `${Math.min((calcThr / barMax) * 100, 99)}%` }}
              />
            </div>

            <div className="mt-2.5 flex flex-wrap gap-4 font-mono text-xs text-slate-300">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-sky-400" />
                α·Dᴛ = {weighted.dt.toFixed(2)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
                β·Dꜱ = {weighted.ds.toFixed(2)}
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-lime-400" />
                γ·Dʀ = {weighted.dr.toFixed(2)}
              </span>
              <span className="ml-auto flex items-center gap-1.5 text-rose-300">
                <span className="h-2.5 w-0.5 bg-rose-400" />
                Threshold
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <SliderRow
              label="Temporal Deviation (Dᴛ)"
              value={calcDt}
              min={0}
              max={15}
              step={0.1}
              cls="range-sky"
              onChange={setCalcDt}
            />
            <SliderRow
              label="Weight α (Temporal)"
              value={calcAlpha}
              min={0}
              max={1}
              step={0.05}
              cls="range-sky"
              onChange={setCalcAlpha}
            />
            <SliderRow
              label="Spatial Deviation (Dꜱ)"
              value={calcDs}
              min={0}
              max={15}
              step={0.1}
              cls="range-amber"
              onChange={setCalcDs}
            />
            <SliderRow
              label="Weight β (Spatial)"
              value={calcBeta}
              min={0}
              max={1}
              step={0.05}
              cls="range-amber"
              onChange={setCalcBeta}
            />
            <SliderRow
              label="Rate of Change (Dʀ)"
              value={calcDr}
              min={0}
              max={15}
              step={0.1}
              cls="range-lime"
              onChange={setCalcDr}
            />
            <SliderRow
              label="Weight γ (Rate)"
              value={calcGamma}
              min={0}
              max={1}
              step={0.05}
              cls="range-lime"
              onChange={setCalcGamma}
            />
          </div>
          <div className="mt-4">
            <SliderRow
              label="Alert Threshold"
              value={calcThr}
              min={0.5}
              max={12}
              step={0.1}
              cls="range-rose"
              onChange={setCalcThr}
            />
          </div>
        </div>

        <div className="panel flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <h2 className="text-lg font-bold text-white">What Problems It Solves</h2>
            <p className="mt-1 text-sm text-slate-400">
              Pure threshold rules miss context; black-box ML obscures root causes. Hybrid scoring
              bridges both on constrained edge hardware.
            </p>

            <div className="mt-5 space-y-3">
              <FeatureItem
                icon={<Cpu className="h-4 w-4 text-teal-300" />}
                title="Edge-Ready Footprint"
                desc="Runs in ~8 ms per reading with O(n + k) complexity — deployable on Raspberry Pi gateways or microcontrollers without cloud round-trips."
              />
              <FeatureItem
                icon={<Network className="h-4 w-4 text-amber-300" />}
                title="Spatial Cross-Validation"
                desc="Compares each sensor against its k nearest Haversine neighbors to isolate broken probes, microclimate hotspots, or spoofed nodes."
              />
              <FeatureItem
                icon={<Activity className="h-4 w-4 text-sky-300" />}
                title="Transparent Root-Cause Attribution"
                desc="Every alert pinpoints whether Temporal drift, Spatial divergence, or a Rate-of-change spike triggered it — zero black-box guesswork."
              />
              <FeatureItem
                icon={<Sparkles className="h-4 w-4 text-lime-300" />}
                title="Adaptable Across Domains"
                desc="Retune (α, β, γ) without retraining to shift between heatwave monitoring, industrial spike detection, or cyber intrusion alerts."
              />
            </div>
          </div>

          <button
            onClick={() => onNavigate('applications')}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-teal-400/30 bg-teal-400/10 px-4 py-2.5 text-sm font-semibold text-teal-200 transition hover:bg-teal-400/20"
          >
            Explore Real-World Use Cases
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  )
}

function KpiCard({
  icon,
  label,
  value,
  sub,
  accent,
}: {
  icon: React.ReactNode
  label: string
  value: string
  sub: string
  accent: string
}) {
  return (
    <div className={`panel border-t-2 p-5 ${accent}`}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-400">{label}</span>
        {icon}
      </div>
      <div className="mt-2 font-mono text-3xl font-bold tabular-nums text-white">{value}</div>
      <div className="mt-1 text-xs text-slate-400">{sub}</div>
    </div>
  )
}

function SliderRow({
  label,
  value,
  min,
  max,
  step,
  cls,
  onChange,
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  cls: string
  onChange: (v: number) => void
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono font-semibold tabular-nums text-white">{value.toFixed(2)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className={`styled-range w-full ${cls}`}
      />
    </div>
  )
}

function FeatureItem({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode
  title: string
  desc: string
}) {
  return (
    <div className="flex gap-3 rounded-xl border border-[#233243] bg-[#0e151f] p-3.5">
      <div className="mt-0.5 shrink-0">{icon}</div>
      <div>
        <div className="text-sm font-semibold text-white">{title}</div>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{desc}</p>
      </div>
    </div>
  )
}
