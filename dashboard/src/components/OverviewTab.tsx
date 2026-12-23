import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowRight,
  Cpu,
  Database,
  Gauge,
  Network,
  ShieldAlert,
  Sparkles,
  TrendingUp,
} from 'lucide-react'
import type { BenchmarkData, TabId } from '../data/types'
import { Reveal, useCountUp } from './motion'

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
      'Incoming JSON readings update the dynamic Haversine k-NN coordinate registry and append to SQLite (or a local edge ring buffer) for sliding-window historical context.',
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

  const animRows = useCountUp(data.meta.megaDatasetRows / 1000, 820)
  const animF1 = useCountUp(hybridRow.f1, 760)
  const animPrec = useCountUp(hybridRow.precision * 100, 760)
  const animLat = useCountUp(8, 600)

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
    <div className="space-y-7">
      {/* Hero Banner — clean title without eyebrow kicker, subtle orbital sensor motif */}
      <section className="panel grid-bg animate-hero-reveal relative overflow-hidden p-7 sm:p-9 lg:p-11">
        {/* Ambient orbital sensor geometry on the right */}
        <svg
          aria-hidden="true"
          viewBox="0 0 320 320"
          className="pointer-events-none absolute -right-16 top-1/2 hidden h-[340px] w-[340px] -translate-y-1/2 opacity-40 lg:block"
        >
          <g className="animate-radar-orbit">
            <circle cx="160" cy="160" r="130" fill="none" stroke="rgba(45,212,191,0.18)" strokeDasharray="6 8" />
            <circle cx="160" cy="160" r="90" fill="none" stroke="rgba(56,189,248,0.16)" />
            <circle cx="160" cy="160" r="48" fill="none" stroke="rgba(245,158,11,0.18)" strokeDasharray="3 5" />
            <circle cx="160" cy="30" r="5" fill="#2dd4bf" />
            <circle cx="246" cy="182" r="4" fill="#38bdf8" />
            <circle cx="122" cy="128" r="4" fill="#f59e0b" />
            <line x1="160" y1="160" x2="160" y2="30" stroke="rgba(45,212,191,0.28)" strokeWidth="1" />
            <line x1="160" y1="160" x2="246" y2="182" stroke="rgba(56,189,248,0.22)" strokeWidth="1" />
          </g>
          <circle cx="160" cy="160" r="6" fill="#2dd4bf" />
        </svg>

        <div className="relative flex flex-col gap-7 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl space-y-4">
            <h1 className="font-display text-[clamp(2.1rem,4.6vw,3.65rem)] font-bold leading-[1.06] text-white">
              Hybrid Spatio-Temporal Anomaly Detection
            </h1>
            <p className="max-w-[66ch] text-base leading-[1.65] text-slate-300 sm:text-[17px]">
              A lightweight, transparent edge-intelligence framework that fuses{' '}
              <span className="font-medium text-sky-300">temporal deviation</span>,{' '}
              <span className="font-medium text-amber-300">k-NN spatial correlation</span>, and{' '}
              <span className="font-medium text-lime-300">rate-of-change detection</span> to
              catch sensor faults, heatwaves, pollution spikes, and spoofed readings in real time.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
              <span className="font-medium text-slate-300">{data.meta.authors.join(' · ')}</span>
              <span className="hidden text-slate-600 sm:inline">|</span>
              <span>{data.meta.affiliation}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={() => onNavigate('simulator')}
              className="group inline-flex items-center gap-2 rounded-xl bg-teal-400 px-5 py-2.5 text-sm font-semibold text-slate-950 transition-colors duration-200 hover:bg-teal-300 active:scale-[0.98]"
            >
              <span className="hover-lift-surface inline-flex items-center gap-2">
                Launch Live Simulator
                <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
              </span>
            </button>
            <button
              onClick={() => onNavigate('metrics')}
              className="group inline-flex items-center gap-2 rounded-xl border border-[#2d4056] bg-[#141f2d] px-5 py-2.5 text-sm font-semibold text-slate-100 transition-colors duration-200 hover:border-slate-400 hover:bg-[#1a283a] active:scale-[0.98]"
            >
              <span className="hover-lift-surface">Explore Benchmarks</span>
            </button>
          </div>
        </div>
      </section>

      {/* Headline KPI Strip — full hairline borders (no one-sided bar), count-up numerals */}
      <section className="stagger-in grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          icon={<Database className="h-4 w-4 text-sky-300" />}
          iconBg="bg-sky-400/10 border-sky-400/25"
          label="Unified Dataset Scale"
          value={`${animRows.toFixed(1)}K`}
          sub={`${data.meta.testSetSize.toLocaleString()} balanced test samples`}
        />
        <KpiCard
          icon={<TrendingUp className="h-4 w-4 text-teal-300" />}
          iconBg="bg-teal-400/10 border-teal-400/25"
          label="Hybrid F1 Score"
          value={animF1.toFixed(4)}
          sub={`+${((hybridRow.f1 - (ifRow?.f1 ?? 0)) * 100).toFixed(1)} pts vs Isolation Forest`}
        />
        <KpiCard
          icon={<ShieldAlert className="h-4 w-4 text-amber-300" />}
          iconBg="bg-amber-400/10 border-amber-400/25"
          label="Hybrid Precision"
          value={`${animPrec.toFixed(1)}%`}
          sub={`${(hybridRow.accuracy * 100).toFixed(1)}% accuracy · ${hybridRow.fp} false alarms`}
        />
        <KpiCard
          icon={<Gauge className="h-4 w-4 text-lime-300" />}
          iconBg="bg-lime-400/10 border-lime-400/25"
          label="Edge Pipeline Latency"
          value={`${Math.round(animLat)} ms`}
          sub="Hybrid rule score (16 ms incl. ML)"
        />
      </section>

      {/* Interactive System Architecture Flow */}
      <Reveal>
        <section className="panel p-6 sm:p-7">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                End-to-End Architecture Pipeline
              </h2>
              <p className="mt-1 text-sm text-slate-400">
                Select any stage in the sequence to inspect its role, equations, and edge latency.
              </p>
            </div>
            <span className="font-mono text-xs text-teal-300">Paper Section 3 · Algorithm 1</span>
          </div>

          <div className="stagger-in grid grid-cols-1 gap-3 md:grid-cols-3 lg:grid-cols-6">
            {ARCH_STEPS.map((stage, idx) => {
              const isSelected = stage.id === activeStage
              return (
                <button
                  key={stage.id}
                  onClick={() => setActiveStage(stage.id)}
                  className={`group rounded-xl border p-4 text-left transition-colors duration-200 ${
                    isSelected
                      ? 'border-teal-400/70 bg-[#152434]'
                      : 'border-[#213044] bg-[#0b121b] hover:border-[#344d69] hover:bg-[#101a26]'
                  }`}
                >
                  <div className="hover-lift-surface">
                    <div className="mb-2.5 flex items-center justify-between">
                      <span className="font-mono text-[11px] font-semibold text-slate-400">
                        0{idx + 1}
                      </span>
                      <span
                        className={`h-2 w-2 rounded-full transition-transform duration-300 ${
                          isSelected ? 'scale-125' : ''
                        }`}
                        style={{ backgroundColor: stage.color }}
                      />
                    </div>
                    <div className="font-display text-sm font-semibold text-white">
                      {stage.label}
                    </div>
                    <div className="mt-0.5 text-xs text-slate-400">{stage.sub}</div>
                    <div
                      className="mt-3 inline-block rounded-md px-2 py-0.5 font-mono text-[10px] font-medium"
                      style={{
                        color: stage.color,
                        backgroundColor: `${stage.color}1a`,
                      }}
                    >
                      {stage.latency}
                    </div>
                  </div>
                </button>
              )
            })}
          </div>

          <div
            key={selectedStage.id}
            className="animate-panel-swap mt-4 rounded-xl border border-[#213044] bg-[#0b121b] p-4"
          >
            <div className="flex items-start gap-3">
              <div
                className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ backgroundColor: selectedStage.color }}
              />
              <div>
                <h3 className="font-display text-sm font-semibold text-white">
                  {selectedStage.label}{' '}
                  <span className="font-mono text-xs font-normal text-slate-400">
                    ({selectedStage.latency})
                  </span>
                </h3>
                <p className="mt-1 max-w-[75ch] text-sm leading-relaxed text-slate-300">
                  {selectedStage.detail}
                </p>
              </div>
            </div>
          </div>
        </section>
      </Reveal>

      {/* Interactive Formula Sandbox + Why Hybrid */}
      <Reveal delayMs={60}>
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="panel p-6 sm:p-7 lg:col-span-7">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-bold text-white">
                  Interactive Scoring Equation
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  Drag components or weights to see how each signal drives the alert decision.
                </p>
              </div>
              <span className="rounded-lg border border-[#243548] bg-[#0b121b] px-3 py-1.5 font-mono text-xs text-slate-200">
                Score = <span className="text-sky-300">αDᴛ</span> +{' '}
                <span className="text-amber-300">βDꜱ</span> +{' '}
                <span className="text-lime-300">γDʀ</span>
              </span>
            </div>

            <div className="mb-6 rounded-xl border border-[#213044] bg-[#0b121b] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-3">
                  <span className="font-display text-3xl font-bold tabular-nums text-white transition-colors duration-200">
                    {totalScore.toFixed(2)}
                  </span>
                  <span className="text-xs text-slate-400">
                    vs threshold{' '}
                    <span className="font-mono font-semibold text-slate-200">
                      {calcThr.toFixed(2)}
                    </span>
                  </span>
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-all duration-200 ${
                    isAnomaly
                      ? 'border-rose-400/45 bg-rose-500/15 text-rose-300'
                      : 'border-teal-400/40 bg-teal-500/12 text-teal-300'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      isAnomaly ? 'animate-live-dot bg-rose-400' : 'bg-teal-400'
                    }`}
                  />
                  {isAnomaly ? 'Anomaly Flagged' : 'Normal Reading'}
                </span>
              </div>

              <div className="relative h-7 w-full overflow-hidden rounded-lg bg-[#162232]">
                <div className="flex h-full">
                  <div
                    className="h-full bg-sky-400 transition-[width] duration-200 ease-expo-out"
                    style={{ width: `${(weighted.dt / barMax) * 100}%` }}
                    title={`α·DT = ${weighted.dt.toFixed(2)}`}
                  />
                  <div
                    className="h-full bg-amber-400 transition-[width] duration-200 ease-expo-out"
                    style={{ width: `${(weighted.ds / barMax) * 100}%` }}
                    title={`β·DS = ${weighted.ds.toFixed(2)}`}
                  />
                  <div
                    className="h-full bg-lime-400 transition-[width] duration-200 ease-expo-out"
                    style={{ width: `${(weighted.dr / barMax) * 100}%` }}
                    title={`γ·DR = ${weighted.dr.toFixed(2)}`}
                  />
                </div>
                <div
                  className="absolute bottom-0 top-0 w-0.5 bg-rose-400 transition-[left] duration-200 ease-expo-out"
                  style={{ left: `${Math.min((calcThr / barMax) * 100, 99)}%` }}
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-4 font-mono text-xs text-slate-300">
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

          <div className="panel flex flex-col justify-between p-6 sm:p-7 lg:col-span-5">
            <div>
              <h2 className="font-display text-xl font-bold text-white">What Problems It Solves</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-400">
                Pure threshold rules miss context; black-box ML obscures root causes. Hybrid scoring
                bridges both on constrained edge hardware.
              </p>

              <div className="mt-5 divide-y divide-[#1c2938]">
                <FeatureRow
                  icon={<Cpu className="h-4 w-4 text-teal-300" />}
                  title="Edge-Ready Footprint"
                  desc="Runs in ~8 ms per reading with O(n + k) complexity — deployable on gateways or microcontrollers without cloud round-trips."
                />
                <FeatureRow
                  icon={<Network className="h-4 w-4 text-amber-300" />}
                  title="Spatial Cross-Validation"
                  desc="Compares each sensor against its k nearest Haversine neighbors to isolate broken probes, microclimate hotspots, or spoofed nodes."
                />
                <FeatureRow
                  icon={<Activity className="h-4 w-4 text-sky-300" />}
                  title="Transparent Root-Cause Attribution"
                  desc="Every alert pinpoints whether Temporal drift, Spatial divergence, or a Rate-of-change spike triggered it."
                />
                <FeatureRow
                  icon={<Sparkles className="h-4 w-4 text-lime-300" />}
                  title="Adaptable Across Domains"
                  desc="Retune (α, β, γ) without retraining to shift between heatwaves, industrial spikes, or spoofing defense."
                />
              </div>
            </div>

            <button
              onClick={() => onNavigate('applications')}
              className="group mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl border border-teal-400/30 bg-teal-400/10 px-4 py-2.5 text-sm font-semibold text-teal-200 transition-colors duration-200 hover:bg-teal-400/20"
            >
              Explore Real-World Use Cases
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </button>
          </div>
        </section>
      </Reveal>
    </div>
  )
}

function KpiCard({
  icon,
  iconBg,
  label,
  value,
  sub,
}: {
  icon: React.ReactNode
  iconBg: string
  label: string
  value: string
  sub: string
}) {
  return (
    <div className="panel-interactive group p-5">
      <div className="hover-lift-surface">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-slate-400">{label}</span>
          <span className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border ${iconBg}`}>
            {icon}
          </span>
        </div>
        <div className="mt-3 font-display text-3xl font-bold tabular-nums text-white">{value}</div>
        <div className="mt-1 text-xs text-slate-400">{sub}</div>
      </div>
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

function FeatureRow({
  icon,
  title,
  desc,
}: {
  icon: React.ReactNode
  title: string
  desc: string
}) {
  return (
    <div className="flex gap-3.5 py-3.5 first:pt-0 last:pb-0">
      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#162232]">
        {icon}
      </div>
      <div>
        <div className="font-display text-sm font-semibold text-white">{title}</div>
        <p className="mt-0.5 text-xs leading-relaxed text-slate-400">{desc}</p>
      </div>
    </div>
  )
}
