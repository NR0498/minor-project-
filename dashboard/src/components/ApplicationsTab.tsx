import { useState } from 'react'
import {
  ArrowRight,
  Building2,
  CloudSun,
  Factory,
  Flame,
  ShieldCheck,
} from 'lucide-react'
import type { LaunchPreset } from '../data/types'

interface ApplicationsTabProps {
  onLaunchPreset: (preset: LaunchPreset) => void
}

interface UseCaseDef {
  id: string
  title: string
  shortLabel: string
  icon: React.ReactNode
  accent: string
  summary: string
  whyHybrid: string
  signals: { name: string; role: string; share: number; color: string }[]
  preset: LaunchPreset
  examples: string[]
  expectedOutcome: string
}

const USE_CASES: UseCaseDef[] = [
  {
    id: 'environment',
    title: 'Environmental & Air Quality Monitoring',
    shortLabel: 'Environment',
    icon: <CloudSun className="h-5 w-5" />,
    accent: '#2dd4bf',
    summary:
      'Continuous regional tracking of temperature, humidity, and AQI across distributed weather stations to detect heatwaves, smoke plumes, and urban pollution pockets.',
    whyHybrid:
      'Temporal deviation (α = 0.70) captures sustained heatwaves even when every neighbor warms together, while spatial and rate terms catch localized plumes and broken probes.',
    signals: [
      { name: 'Temporal (α)', role: 'Seasonal & heatwave drift', share: 70, color: '#38bdf8' },
      { name: 'Spatial (β)', role: 'Microclimate pocket check', share: 10, color: '#f59e0b' },
      { name: 'Rate (γ)', role: 'Sudden smoke spike', share: 20, color: '#a3e635' },
    ],
    preset: {
      label: 'Environmental Heatwave (Paper Optimal)',
      params: { alpha: 0.7, beta: 0.1, gamma: 0.2, threshold: 3.0, k: 3, window: 20 },
      fault: 'heatwave',
      mode: 'live',
    },
    examples: [
      'Regional heatwave early alerts across urban monitoring grids',
      'Crop-burning & wildfire smoke corridor tracking (e.g. India AQI stations)',
      'Automated bad-sensor quarantine before polluting public dashboards',
    ],
    expectedOutcome: 'Matches paper-optimal weights (α=0.7, β=0.1, γ=0.2) for broad climate anomalies.',
  },
  {
    id: 'smart_city',
    title: 'Smart City Infrastructure',
    shortLabel: 'Smart Cities',
    icon: <Building2 className="h-5 w-5" />,
    accent: '#38bdf8',
    summary:
      'Street-level microclimate nodes spanning transit corridors, industrial blocks, and residential wards where localized anomalies affect energy load and public health.',
    whyHybrid:
      'Equal emphasis on temporal and spatial terms (α = 0.40, β = 0.40) immediately flags isolated heat islands or neighborhood pollution clusters (like Nodes 5, 6, 7).',
    signals: [
      { name: 'Temporal (α)', role: 'Ward baseline shift', share: 40, color: '#38bdf8' },
      { name: 'Spatial (β)', role: 'Block-to-block divergence', share: 40, color: '#f59e0b' },
      { name: 'Rate (γ)', role: 'Traffic rush surges', share: 20, color: '#a3e635' },
    ],
    preset: {
      label: 'Smart City Cluster Event',
      params: { alpha: 0.4, beta: 0.4, gamma: 0.2, threshold: 2.8, k: 4, window: 20 },
      fault: 'cluster',
      selectedNode: 5,
      mode: 'live',
    },
    examples: [
      'Urban heat-island detection & adaptive district cooling control',
      'Transit-corridor NO2/AQI hotspot advisories',
      'Cross-ward sensor calibration drift monitoring',
    ],
    expectedOutcome: 'High cluster recall with interpretable node-to-neighbor distance evidence.',
  },
  {
    id: 'iiot',
    title: 'Industrial IoT & Equipment Health',
    shortLabel: 'Industrial IoT',
    icon: <Factory className="h-5 w-5" />,
    accent: '#a3e635',
    summary:
      'Factory-floor thermal, vibration, or pressure sensor arrays where sudden transducer failures or runaway heating demand millisecond edge response without cloud latency.',
    whyHybrid:
      'Weighting rate-of-change highest (γ = 0.60) instantaneously exposes failing probes, abrupt oscillations, or thermal shock before machinery sustains damage.',
    signals: [
      { name: 'Temporal (α)', role: 'Slow bearing wear drift', share: 20, color: '#38bdf8' },
      { name: 'Spatial (β)', role: 'Adjacent line comparison', share: 20, color: '#f59e0b' },
      { name: 'Rate (γ)', role: 'Immediate jump/drop fault', share: 60, color: '#a3e635' },
    ],
    preset: {
      label: 'IIoT Transducer Failure',
      params: { alpha: 0.2, beta: 0.2, gamma: 0.6, threshold: 4.5, k: 3, window: 15 },
      fault: 'sensor_failure',
      selectedNode: 7,
      mode: 'live',
    },
    examples: [
      'Cold-chain warehouse probe disconnect or spike alerts',
      'Reactor & turbine thermal runaway cutoff triggers',
      'Predictive maintenance filtering noisy vs genuine fault spikes',
    ],
    expectedOutcome: 'Sub-10 ms local edge scoring triggers failsafes even offline.',
  },
  {
    id: 'disaster',
    title: 'Disaster Detection & Early Warning',
    shortLabel: 'Early Warning',
    icon: <Flame className="h-5 w-5" />,
    accent: '#f59e0b',
    summary:
      'Rapid detection of hazardous chemical leaks, fire fronts, or extreme smoke plumes by watching fast-rising multi-node disturbances across a perimeter network.',
    whyHybrid:
      'Balanced pipeline weights (α = 0.60, β = 0.25, γ = 0.15) suppress single-reading noise while escalating sustained multi-node smoke/AQI events rapidly.',
    signals: [
      { name: 'Temporal (α)', role: 'Sustained excursion', share: 60, color: '#38bdf8' },
      { name: 'Spatial (β)', role: 'Perimeter contrast', share: 25, color: '#f59e0b' },
      { name: 'Rate (γ)', role: 'Front arrival velocity', share: 15, color: '#a3e635' },
    ],
    preset: {
      label: 'Early Warning Smoke Front',
      params: { alpha: 0.6, beta: 0.25, gamma: 0.15, threshold: 2.6, k: 3, window: 16 },
      fault: 'aqi_spike',
      selectedNode: 10,
      mode: 'live',
    },
    examples: [
      'Forest edge temperature & smoke plume early detection',
      'Industrial zone hazardous gas/particulate plume alerting',
      'Flood/storm micro-station rapid pressure-drop warning',
    ],
    expectedOutcome: 'Keeps false alarms low while reacting immediately when smoke fronts hit.',
  },
  {
    id: 'security',
    title: 'IoT Security & Spoofing Defense',
    shortLabel: 'Cyber / Spoofing',
    icon: <ShieldCheck className="h-5 w-5" />,
    accent: '#fb7185',
    summary:
      'Physical-consistency anomaly defense (Paper Sections 8.3 & 15) detecting malicious data injection, compromised edge nodes, and spoofed telemetry packets.',
    whyHybrid:
      'Elevating spatial deviation (β = 0.60) uses honest geographic neighbors as cryptographic-free witnesses — a spoofed node immediately diverges from surrounding physics.',
    signals: [
      { name: 'Temporal (α)', role: 'Sudden deviation vs past', share: 20, color: '#38bdf8' },
      { name: 'Spatial (β)', role: 'Neighbor consensus check', share: 60, color: '#f59e0b' },
      { name: 'Rate (γ)', role: 'Packet step discontinuity', share: 20, color: '#a3e635' },
    ],
    preset: {
      label: 'Spoofed Node Defense',
      params: { alpha: 0.2, beta: 0.6, gamma: 0.2, threshold: 3.5, k: 4, window: 20 },
      fault: 'spoofing',
      selectedNode: 14,
      mode: 'live',
    },
    examples: [
      'False data injection attacks targeting smart-grid or HVAC controllers',
      'Compromised IoT gateway sending forged extreme readings',
      'Neighbor-corroborated intrusion scoring for zero-trust sensor meshes',
    ],
    expectedOutcome: 'Pinpoints the exact spoofed node with high spatial attribution confidence.',
  },
]

export default function ApplicationsTab({ onLaunchPreset }: ApplicationsTabProps) {
  const [selectedId, setSelectedId] = useState(USE_CASES[0].id)
  const active = USE_CASES.find((u) => u.id === selectedId) ?? USE_CASES[0]

  return (
    <div className="space-y-6">
      <section className="panel p-6">
        <h2 className="text-xl font-bold text-white">Real-World Use Cases & Domain Tuning</h2>
        <p className="mt-1 max-w-3xl text-sm text-slate-400">
          One key advantage of the hybrid linear formulation is adaptability: shifting{' '}
          <span className="font-mono text-slate-200">(α, β, γ, k)</span> repurposes the exact same
          edge engine across five domains without collecting new labels or retraining a model.
          Select a domain to inspect its optimal weights and launch it directly inside the live
          simulator.
        </p>

        <div className="stagger-in mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {USE_CASES.map((u) => {
            const isActive = u.id === active.id
            return (
              <button
                key={u.id}
                onClick={() => setSelectedId(u.id)}
                className={`group rounded-xl border p-4 text-left transition-colors duration-200 ${
                  isActive
                    ? 'bg-[#162434]'
                    : 'border-[#213044] bg-[#0b121b] hover:border-[#344d69] hover:bg-[#101a26]'
                }`}
                style={{ borderColor: isActive ? u.accent : undefined }}
              >
                <div className="hover-lift-surface">
                  <div
                    className="mb-3 inline-flex rounded-lg p-2 transition-transform duration-200 group-hover:scale-105"
                    style={{ color: u.accent, backgroundColor: `${u.accent}1f` }}
                  >
                    {u.icon}
                  </div>
                  <div className="font-display text-sm font-semibold text-white">{u.shortLabel}</div>
                  <div className="mt-1 font-mono text-[11px] text-slate-400">
                    α={u.preset.params.alpha} · β={u.preset.params.beta} · γ={u.preset.params.gamma}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      <section key={active.id} className="animate-panel-swap grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="panel p-6 lg:col-span-7">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                className="rounded-xl p-2.5"
                style={{ color: active.accent, backgroundColor: `${active.accent}1f` }}
              >
                {active.icon}
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">{active.title}</h3>
                <p className="font-mono text-xs text-slate-400">
                  Preset: α={active.preset.params.alpha} · β={active.preset.params.beta} · γ=
                  {active.preset.params.gamma} · k={active.preset.params.k} · thr=
                  {active.preset.params.threshold}
                </p>
              </div>
            </div>

            <button
              onClick={() => onLaunchPreset(active.preset)}
              className="inline-flex items-center gap-2 rounded-lg bg-teal-400 px-4 py-2 text-sm font-semibold text-slate-950 transition hover:bg-teal-300"
            >
              Launch in Live Simulator
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-slate-300">{active.summary}</p>

          <div className="mt-5 rounded-xl border border-[#233243] bg-[#0e151f] p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Why these weights work here
            </div>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-200">{active.whyHybrid}</p>
          </div>

          <div className="mt-5">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
              Concrete deployment examples
            </div>
            <ul className="space-y-2">
              {active.examples.map((ex) => (
                <li
                  key={ex}
                  className="flex items-start gap-2.5 rounded-lg border border-[#1f2d3d] bg-[#0d141d] px-3.5 py-2.5 text-sm text-slate-300"
                >
                  <span
                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: active.accent }}
                  />
                  {ex}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="panel flex flex-col justify-between p-6 lg:col-span-5">
          <div>
            <h3 className="text-base font-bold text-white">Weight Allocation Profile</h3>
            <p className="mt-1 text-xs text-slate-400">
              Relative influence of each component in the final anomaly score.
            </p>

            {/* Stacked allocation bar */}
            <div className="mt-5 flex h-5 overflow-hidden rounded-full bg-[#172230]">
              {active.signals.map((sig) => (
                <div
                  key={sig.name}
                  className="h-full transition-all duration-300"
                  style={{ width: `${sig.share}%`, backgroundColor: sig.color }}
                />
              ))}
            </div>

            <div className="mt-5 space-y-3">
              {active.signals.map((sig) => (
                <div
                  key={sig.name}
                  className="rounded-xl border border-[#233243] bg-[#0e151f] p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 text-sm font-semibold text-white">
                      <span
                        className="h-2.5 w-2.5 rounded-sm"
                        style={{ backgroundColor: sig.color }}
                      />
                      {sig.name}
                    </span>
                    <span className="font-mono text-sm font-bold text-white">{sig.share}%</span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400">{sig.role}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 rounded-xl border border-teal-400/20 bg-teal-400/5 p-4">
            <div className="text-xs font-semibold uppercase tracking-wider text-teal-300">
              Key Takeaway
            </div>
            <p className="mt-1 text-sm text-slate-200">{active.expectedOutcome}</p>
          </div>
        </div>
      </section>

      {/* Cross-domain comparison matrix */}
      <section className="panel overflow-hidden p-6">
        <h3 className="mb-4 text-base font-bold text-white">Domain Weight Comparison Matrix</h3>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#233243] text-xs uppercase tracking-wider text-slate-400">
                <th className="py-2.5 pr-4">Domain</th>
                <th className="py-2.5 pr-4">α (Temp)</th>
                <th className="py-2.5 pr-4">β (Spatial)</th>
                <th className="py-2.5 pr-4">γ (Rate)</th>
                <th className="py-2.5 pr-4">k</th>
                <th className="py-2.5 pr-4">Threshold</th>
                <th className="py-2.5">Demo Scenario</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1b2735]">
              {USE_CASES.map((u) => (
                <tr key={u.id} className="hover:bg-[#15202e]">
                  <td className="py-3 pr-4 font-medium text-white">{u.shortLabel}</td>
                  <td className="py-3 pr-4 font-mono text-sky-300">{u.preset.params.alpha.toFixed(2)}</td>
                  <td className="py-3 pr-4 font-mono text-amber-300">{u.preset.params.beta.toFixed(2)}</td>
                  <td className="py-3 pr-4 font-mono text-lime-300">{u.preset.params.gamma.toFixed(2)}</td>
                  <td className="py-3 pr-4 font-mono text-slate-300">{u.preset.params.k}</td>
                  <td className="py-3 pr-4 font-mono text-rose-300">{u.preset.params.threshold.toFixed(1)}</td>
                  <td className="py-3">
                    <button
                      onClick={() => onLaunchPreset(u.preset)}
                      className="text-xs font-semibold text-teal-300 hover:text-teal-200 hover:underline"
                    >
                      Run {u.preset.fault.replace('_', ' ')} →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
