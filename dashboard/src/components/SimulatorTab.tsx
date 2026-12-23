import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertTriangle,
  Database,
  Flame,
  Pause,
  Play,
  Radio,
  RotateCcw,
  ShieldAlert,
  SkipForward,
  Sliders,
  Wind,
  Zap,
} from 'lucide-react'
import {
  Area,
  CartesianGrid,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { FaultMode, LaunchPreset, ReplayData, SimParams } from '../data/types'
import {
  confusionMetrics,
  createInitialSimState,
  createSeededRng,
  stepDatabaseReplay,
  stepLiveSimulation,
  type SimState,
} from '../engine/hybridEngine'

interface SimulatorTabProps {
  replayData: ReplayData | null
  incomingPreset: LaunchPreset | null
  onPresetConsumed: () => void
}

const DEFAULT_PARAMS: SimParams = {
  alpha: 0.7,
  beta: 0.1,
  gamma: 0.2,
  threshold: 3.0,
  k: 3,
  window: 20,
}

const WEIGHT_PRESETS: { label: string; params: Partial<SimParams> }[] = [
  { label: 'Paper Optimal', params: { alpha: 0.7, beta: 0.1, gamma: 0.2, threshold: 3.0 } },
  { label: 'Pipeline Default', params: { alpha: 0.6, beta: 0.25, gamma: 0.15, threshold: 3.0 } },
  { label: 'Spatial Guard', params: { alpha: 0.2, beta: 0.6, gamma: 0.2, threshold: 3.5 } },
  { label: 'Spike Hunter', params: { alpha: 0.2, beta: 0.2, gamma: 0.6, threshold: 4.5 } },
]

const FAULT_BUTTONS: {
  id: FaultMode
  label: string
  hint: string
  icon: React.ReactNode
}[] = [
  {
    id: 'none',
    label: 'Nominal',
    hint: 'Baseline + rare noise',
    icon: <Radio className="h-3.5 w-3.5" />,
  },
  {
    id: 'heatwave',
    label: 'Global Heatwave',
    hint: 'All 20 nodes spike',
    icon: <Flame className="h-3.5 w-3.5" />,
  },
  {
    id: 'cluster',
    label: 'Local Cluster',
    hint: 'Nodes 5, 6, 7 warm',
    icon: <AlertTriangle className="h-3.5 w-3.5" />,
  },
  {
    id: 'aqi_spike',
    label: 'AQI Smoke',
    hint: 'Nodes 10, 11 spike',
    icon: <Wind className="h-3.5 w-3.5" />,
  },
  {
    id: 'sensor_failure',
    label: 'Sensor Failure',
    hint: 'Oscillates selected node',
    icon: <Zap className="h-3.5 w-3.5" />,
  },
  {
    id: 'spoofing',
    label: 'Spoofing Attack',
    hint: 'Forges selected node',
    icon: <ShieldAlert className="h-3.5 w-3.5" />,
  },
]

export default function SimulatorTab({
  replayData,
  incomingPreset,
  onPresetConsumed,
}: SimulatorTabProps) {
  const [mode, setMode] = useState<'live' | 'replay'>('live')
  const [params, setParams] = useState<SimParams>(DEFAULT_PARAMS)
  const [fault, setFault] = useState<FaultMode>('none')
  const [selectedNodeId, setSelectedNodeId] = useState<number>(5)
  const [running, setRunning] = useState<boolean>(true)
  const [speedMs, setSpeedMs] = useState<number>(1100)
  const [banner, setBanner] = useState<string | null>(null)
  const rngRef = useRef<() => number>(createSeededRng(2026))

  const [sim, setSim] = useState<SimState>(() => {
    const init = createInitialSimState(DEFAULT_PARAMS)
    // Seed 6 ticks immediately so charts and history look rich on first load
    let s = init
    const bootRng = createSeededRng(2026)
    for (let i = 0; i < 6; i++) {
      s = stepLiveSimulation(s, DEFAULT_PARAMS, 'none', 5, bootRng)
    }
    return s
  })

  // Apply preset jumped from Applications tab
  useEffect(() => {
    if (!incomingPreset) return
    setParams(incomingPreset.params)
    setFault(incomingPreset.fault)
    if (incomingPreset.selectedNode) {
      setSelectedNodeId(incomingPreset.selectedNode)
    }
    setMode(incomingPreset.mode ?? 'live')
    setRunning(true)
    setBanner(`Loaded scenario: ${incomingPreset.label}`)
    onPresetConsumed()
  }, [incomingPreset, onPresetConsumed])

  const advance = useCallback(() => {
    setSim((prev) => {
      if (mode === 'replay' && replayData) {
        return stepDatabaseReplay(prev, replayData, params, 20)
      }
      return stepLiveSimulation(prev, params, fault, selectedNodeId, rngRef.current)
    })
  }, [mode, replayData, params, fault, selectedNodeId])

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(advance, speedMs)
    return () => window.clearInterval(timer)
  }, [running, speedMs, advance])

  const handleReset = (nextMode: 'live' | 'replay' = mode) => {
    rngRef.current = createSeededRng(2026)
    setMode(nextMode)
    const nodesSource = nextMode === 'replay' && replayData ? replayData.nodes : undefined
    let init = createInitialSimState(params, nodesSource)
    if (nextMode === 'live') {
      for (let i = 0; i < 4; i++) {
        init = stepLiveSimulation(init, params, 'none', selectedNodeId, rngRef.current)
      }
    } else if (replayData) {
      init = stepDatabaseReplay(init, replayData, params, 20)
    }
    setSim(init)
    setFault('none')
    setBanner(null)
  }

  const updateParam = (key: keyof SimParams, val: number) => {
    setParams((prev) => ({ ...prev, [key]: val }))
  }

  const normalizeWeights = () => {
    const sum = params.alpha + params.beta + params.gamma
    if (sum <= 0) {
      setParams((p) => ({ ...p, alpha: 0.7, beta: 0.1, gamma: 0.2 }))
      return
    }
    setParams((p) => ({
      ...p,
      alpha: +(p.alpha / sum).toFixed(2),
      beta: +(p.beta / sum).toFixed(2),
      gamma: +(1 - +(p.alpha / sum).toFixed(2) - +(p.beta / sum).toFixed(2)).toFixed(2),
    }))
  }

  const selectedNode = useMemo(
    () => sim.nodes.find((n) => n.id === selectedNodeId) ?? sim.nodes[0],
    [sim.nodes, selectedNodeId]
  )
  const selectedTrace = sim.nodeTraces[selectedNode?.id ?? 1] ?? []
  const liveStats = confusionMetrics(sim.confusion)
  const activeAlerts = sim.nodes.filter((n) => n.flag === 1).length
  const weightSum = params.alpha + params.beta + params.gamma

  // Projection helper for Chennai coordinate grid (SVG 620x380)
  const bounds = useMemo(() => {
    const lats = sim.nodes.map((n) => n.lat)
    const lons = sim.nodes.map((n) => n.lon)
    const minLat = Math.min(...lats) - 0.015
    const maxLat = Math.max(...lats) + 0.015
    const minLon = Math.min(...lons) - 0.015
    const maxLon = Math.max(...lons) + 0.015
    return { minLat, maxLat, minLon, maxLon }
  }, [sim.nodes])

  const project = (lat: number, lon: number) => {
    const padX = 52
    const padY = 34
    const w = 620 - padX * 2
    const h = 380 - padY * 2
    const x = padX + ((lon - bounds.minLon) / (bounds.maxLon - bounds.minLon || 1)) * w
    const y = padY + (1 - (lat - bounds.minLat) / (bounds.maxLat - bounds.minLat || 1)) * h
    return { x, y }
  }

  const explanationText = useMemo(() => {
    if (!selectedNode) return ''
    if (selectedNode.flag === 0) {
      return `Node ${selectedNode.id} is within normal bounds (${selectedNode.score.toFixed(
        2
      )} ≤ ${params.threshold.toFixed(1)}). Its temperature tracks both its rolling mean and its ${
        params.k
      } nearest neighbors.`
    }
    const drivers = {
      Temporal: `Temporal drift dominates (α·Dᴛ = ${(params.alpha * selectedNode.dt).toFixed(
        2
      )}): reading shifted sharply from its recent rolling baseline.`,
      Spatial: `Spatial divergence dominates (β·Dꜱ = ${(params.beta * selectedNode.ds).toFixed(
        2
      )}): reading strongly disagrees with nearest neighbors [${selectedNode.neighbors.join(', ')}].`,
      Rate: `Rate-of-change dominates (γ·Dʀ = ${(params.gamma * selectedNode.dr).toFixed(
        2
      )}): reading jumped abruptly from the previous tick.`,
      Normal: '',
    }
    return drivers[selectedNode.primaryDriver]
  }, [selectedNode, params])

  return (
    <div className="space-y-5">
      {banner && (
        <div className="flex items-center justify-between rounded-xl border border-teal-400/35 bg-teal-400/10 px-4 py-2.5 text-sm text-teal-200">
          <span>{banner}</span>
          <button
            onClick={() => setBanner(null)}
            className="text-xs font-semibold text-teal-300 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Top Controls Bar */}
      <section className="panel flex flex-wrap items-center justify-between gap-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-[#233243] bg-[#0d141d] p-1">
            <button
              onClick={() => handleReset('live')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition ${
                mode === 'live'
                  ? 'bg-teal-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              Live 20-Node Sim
            </button>
            <button
              onClick={() => handleReset('replay')}
              disabled={!replayData}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition disabled:opacity-40 ${
                mode === 'replay'
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Database className="h-3.5 w-3.5" />
              DB Replay ({replayData?.meta.rows.toLocaleString() ?? 0})
            </button>
          </div>

          <button
            onClick={() => setRunning((r) => !r)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#2d4056] bg-[#172230] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#1e2d3f]"
          >
            {running ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {running ? 'Pause' : 'Play'}
          </button>

          <button
            onClick={advance}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#233243] bg-[#0d141d] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-[#172230]"
          >
            <SkipForward className="h-3.5 w-3.5" />
            Step
          </button>

          <button
            onClick={() => handleReset(mode)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#233243] bg-[#0d141d] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-[#172230]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>

          <select
            value={speedMs}
            onChange={(e) => setSpeedMs(Number(e.target.value))}
            aria-label="Simulation speed"
            className="rounded-lg border border-[#233243] bg-[#0d141d] px-2.5 py-1.5 text-xs font-medium text-slate-200 outline-none focus:border-teal-400"
          >
            <option value={1800}>0.6× Slow</option>
            <option value={1100}>1× Normal</option>
            <option value={600}>2× Fast</option>
            <option value={300}>4× Turbo</option>
          </select>
        </div>

        {/* Live Telemetry Counters */}
        <div className="flex flex-wrap items-center gap-4 font-mono text-xs tabular-nums">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase text-slate-500">Tick / Samples</span>
            <span className="font-bold text-white">
              #{sim.tick} <span className="text-slate-500">({liveStats.total})</span>
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase text-slate-500">Active Alerts</span>
            <span className={`font-bold ${activeAlerts > 0 ? 'text-rose-400' : 'text-teal-300'}`}>
              {activeAlerts} / {sim.nodes.length}
            </span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase text-slate-500">Live Precision</span>
            <span className="font-bold text-sky-300">{(liveStats.precision * 100).toFixed(1)}%</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase text-slate-500">Live Recall</span>
            <span className="font-bold text-amber-300">{(liveStats.recall * 100).toFixed(1)}%</span>
          </div>
          <div className="flex flex-col">
            <span className="text-[10px] uppercase text-slate-500">Live F1</span>
            <span className="font-bold text-teal-300">{liveStats.f1.toFixed(3)}</span>
          </div>
        </div>
      </section>

      {/* Fault Injection Strip (Live Mode) */}
      {mode === 'live' ? (
        <section className="panel p-4">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Fault & Scenario Injection{' '}
              <span className="font-normal text-slate-500">
                (selected target: Node {selectedNodeId})
              </span>
            </span>
            <span className="font-mono text-[11px] text-teal-300">
              Active: {fault.replace('_', ' ').toUpperCase()}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {FAULT_BUTTONS.map((fb) => {
              const active = fault === fb.id
              return (
                <button
                  key={fb.id}
                  onClick={() => setFault(fb.id)}
                  className={`flex flex-col gap-1 rounded-xl border px-3 py-2.5 text-left transition ${
                    active
                      ? fb.id === 'none'
                        ? 'border-teal-400/70 bg-teal-400/15 text-teal-200'
                        : 'border-rose-400/70 bg-rose-500/15 text-rose-200'
                      : 'border-[#233243] bg-[#0e151f] text-slate-300 hover:border-[#344b64]'
                  }`}
                >
                  <span className="flex items-center gap-1.5 text-xs font-semibold">
                    {fb.icon}
                    {fb.label}
                  </span>
                  <span className="text-[10px] text-slate-400">{fb.hint}</span>
                </button>
              )
            })}
          </div>
        </section>
      ) : (
        <section className="panel flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-xs text-slate-300">
          <div>
            Replaying real SQLite readings from <span className="font-mono text-sky-300">data/database.db</span> (
            {replayData?.meta.startTime} → {replayData?.meta.endTime}). Your α, β, γ, and threshold
            sliders rescore every reading live against the recorded ground-truth labels.
          </div>
          <div className="font-mono text-sky-300">
            Cursor: {sim.replayIndex} / {replayData?.meta.rows ?? 0}
          </div>
        </section>
      )}

      {/* Main Grid: Geospatial Map + Node Inspector + Controls */}
      <section className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Interactive Geospatial Sensor Map */}
        <div className="panel overflow-hidden p-4 xl:col-span-8">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-white">
                Geospatial Sensor Mesh (Chennai Coordinate Grid)
              </h2>
              <p className="text-xs text-slate-400">
                Click any node to inspect its k={params.k} Haversine neighbors and score breakdown.
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-teal-400" />
                Normal
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                Elevated
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                Anomaly
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-0.5 w-4 bg-sky-400/80" />
                k-NN Link
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-[#1f2d3d] bg-[#0a1017]">
            <svg viewBox="0 0 620 380" className="h-[340px] w-full sm:h-[380px]">
              {/* Subtle latitude / longitude grid */}
              {[0.2, 0.4, 0.6, 0.8].map((frac) => {
                const gx = 52 + frac * (620 - 104)
                const gy = 34 + frac * (380 - 68)
                const latVal = bounds.maxLat - frac * (bounds.maxLat - bounds.minLat)
                const lonVal = bounds.minLon + frac * (bounds.maxLon - bounds.minLon)
                return (
                  <g key={frac}>
                    <line
                      x1={gx}
                      y1={24}
                      x2={gx}
                      y2={350}
                      stroke="rgba(148,163,184,0.08)"
                      strokeDasharray="3 4"
                    />
                    <line
                      x1={46}
                      y1={gy}
                      x2={578}
                      y2={gy}
                      stroke="rgba(148,163,184,0.08)"
                      strokeDasharray="3 4"
                    />
                    <text
                      x={42}
                      y={gy + 3}
                      textAnchor="end"
                      fill="#64748b"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {latVal.toFixed(2)}°N
                    </text>
                    <text
                      x={gx}
                      y={366}
                      textAnchor="middle"
                      fill="#64748b"
                      fontSize="9"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {lonVal.toFixed(2)}°E
                    </text>
                  </g>
                )
              })}

              {/* Subtle mesh lines for all neighbors */}
              {sim.nodes.map((node) => {
                const p1 = project(node.lat, node.lon)
                return node.neighbors.map((nid) => {
                  const target = sim.nodes.find((n) => n.id === nid)
                  if (!target) return null
                  const p2 = project(target.lat, target.lon)
                  const isHighlighted = node.id === selectedNode?.id
                  if (!isHighlighted && nid < node.id) return null
                  return (
                    <line
                      key={`${node.id}-${nid}`}
                      x1={p1.x}
                      y1={p1.y}
                      x2={p2.x}
                      y2={p2.y}
                      className={isHighlighted ? 'knn-link-flow' : undefined}
                      stroke={
                        isHighlighted
                          ? 'rgba(56, 189, 248, 0.9)'
                          : 'rgba(148, 163, 184, 0.14)'
                      }
                      strokeWidth={isHighlighted ? 2.2 : 1}
                      strokeDasharray={isHighlighted ? '5 3' : undefined}
                    />
                  )
                })
              })}

              {/* Sensor nodes */}
              {sim.nodes.map((node) => {
                const p = project(node.lat, node.lon)
                const isSelected = node.id === selectedNode?.id
                const isNeighbor = selectedNode?.neighbors.includes(node.id)
                const fill =
                  node.flag === 1
                    ? '#f43f5e'
                    : node.confidence >= 0.65
                    ? '#f59e0b'
                    : '#2dd4bf'
                const radius = Math.min(18, Math.max(9.5, 9 + node.score * 0.7))

                return (
                  <g
                    key={node.id}
                    onClick={() => setSelectedNodeId(node.id)}
                    className="cursor-pointer"
                  >
                    {node.flag === 1 && (
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={radius}
                        fill="none"
                        stroke="#fb7185"
                        strokeWidth={2}
                        className="anomaly-pulse"
                      />
                    )}
                    {isSelected && (
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={radius + 6}
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth={2}
                        strokeDasharray="4 2"
                      />
                    )}
                    {!isSelected && isNeighbor && (
                      <circle
                        cx={p.x}
                        cy={p.y}
                        r={radius + 4}
                        fill="none"
                        stroke="#38bdf8"
                        strokeWidth={1.6}
                      />
                    )}
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={radius}
                      fill={fill}
                      fillOpacity={0.92}
                      stroke="#090f16"
                      strokeWidth={2}
                      className="sim-node-circle"
                    />
                    <text
                      x={p.x}
                      y={p.y + 3.5}
                      textAnchor="middle"
                      fill="#071019"
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {node.id}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </div>

        {/* Right Panel: Selected Node Inspector + Tuning Sliders */}
        <div className="space-y-5 xl:col-span-4">
          {selectedNode && (
            <div key={selectedNode.id} className="panel animate-panel-swap p-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-white">Node {selectedNode.id}</h3>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                        selectedNode.flag === 1
                          ? 'bg-rose-500/20 text-rose-300'
                          : 'bg-teal-400/15 text-teal-300'
                      }`}
                    >
                      {selectedNode.flag === 1 ? selectedNode.primaryDriver : 'Normal'}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                    {selectedNode.lat.toFixed(4)}°N, {selectedNode.lon.toFixed(4)}°E · Neighbors:{' '}
                    [{selectedNode.neighbors.join(', ')}]
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-mono text-xl font-bold tabular-nums text-white">
                    {selectedNode.score.toFixed(2)}
                  </div>
                  <div className="text-[10px] uppercase text-slate-500">
                    {(selectedNode.confidence * 100).toFixed(0)}% conf
                  </div>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2">
                <MiniStat label="Temp" value={`${selectedNode.temperature.toFixed(1)}°C`} />
                <MiniStat label="Humidity" value={`${selectedNode.humidity.toFixed(0)}%`} />
                <MiniStat label="AQI" value={`${selectedNode.aqi.toFixed(0)}`} />
              </div>

              <div className="mt-3 grid grid-cols-3 gap-2 font-mono text-xs">
                <ComponentPill
                  label="α·Dᴛ"
                  raw={selectedNode.dt}
                  weighted={params.alpha * selectedNode.dt}
                  color="#38bdf8"
                />
                <ComponentPill
                  label="β·Dꜱ"
                  raw={selectedNode.ds}
                  weighted={params.beta * selectedNode.ds}
                  color="#f59e0b"
                />
                <ComponentPill
                  label="γ·Dʀ"
                  raw={selectedNode.dr}
                  weighted={params.gamma * selectedNode.dr}
                  color="#a3e635"
                />
              </div>

              <p className="mt-3 rounded-lg border border-[#223040] bg-[#0d141d] px-3 py-2 text-xs leading-relaxed text-slate-300">
                {explanationText}
              </p>
            </div>
          )}

          {/* Edge Parameter Tuning */}
          <div className="panel p-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                <Sliders className="h-4 w-4 text-teal-300" />
                Live Edge Weights
              </h3>
              <button
                onClick={normalizeWeights}
                className="font-mono text-[11px] text-teal-300 hover:underline"
                title="Normalize α + β + γ to 1.0"
              >
                Σ={weightSum.toFixed(2)} {Math.abs(weightSum - 1) > 0.02 ? '· normalize' : '✓'}
              </button>
            </div>

            <div className="mb-3 flex flex-wrap gap-1.5">
              {WEIGHT_PRESETS.map((wp) => (
                <button
                  key={wp.label}
                  onClick={() => setParams((p) => ({ ...p, ...wp.params }))}
                  className="rounded-md border border-[#233243] bg-[#0d141d] px-2 py-1 text-[11px] font-medium text-slate-300 transition hover:border-teal-400/50 hover:text-white"
                >
                  {wp.label}
                </button>
              ))}
            </div>

            <div className="space-y-3">
              <ParamSlider
                label="α Temporal"
                val={params.alpha}
                min={0}
                max={1}
                step={0.05}
                cls="range-sky"
                onChange={(v) => updateParam('alpha', v)}
              />
              <ParamSlider
                label="β Spatial"
                val={params.beta}
                min={0}
                max={1}
                step={0.05}
                cls="range-amber"
                onChange={(v) => updateParam('beta', v)}
              />
              <ParamSlider
                label="γ Rate"
                val={params.gamma}
                min={0}
                max={1}
                step={0.05}
                cls="range-lime"
                onChange={(v) => updateParam('gamma', v)}
              />
              <ParamSlider
                label="Threshold"
                val={params.threshold}
                min={0.5}
                max={12}
                step={0.1}
                cls="range-rose"
                onChange={(v) => updateParam('threshold', v)}
              />
              <div className="grid grid-cols-2 gap-3 pt-1">
                <ParamSlider
                  label="Neighbors k"
                  val={params.k}
                  min={1}
                  max={8}
                  step={1}
                  cls=""
                  digits={0}
                  onChange={(v) => updateParam('k', v)}
                />
                <ParamSlider
                  label="Window n"
                  val={params.window}
                  min={6}
                  max={40}
                  step={2}
                  cls=""
                  digits={0}
                  onChange={(v) => updateParam('window', v)}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Live Trace Chart + Alert Feed */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="panel p-5 lg:col-span-7">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white">
                Node {selectedNodeId} — Live Score Decomposition
              </h3>
              <p className="text-xs text-slate-400">
                Stacked weighted contributions (α·Dᴛ, β·Dꜱ, γ·Dʀ) vs alert threshold line.
              </p>
            </div>
            <div className="flex gap-3 font-mono text-[11px] text-slate-400">
              <span className="text-sky-300">■ α·Dᴛ</span>
              <span className="text-amber-300">■ β·Dꜱ</span>
              <span className="text-lime-300">■ γ·Dʀ</span>
              <span className="text-rose-300">--- thr</span>
            </div>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={selectedTrace} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="#1e2b3a" strokeDasharray="3 3" />
                <XAxis dataKey="tick" stroke="#64748b" fontSize={11} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e151f',
                    border: '1px solid #2a3b4f',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="dtWeighted"
                  stackId="1"
                  name="α·DT"
                  stroke="#38bdf8"
                  fill="#38bdf8"
                  fillOpacity={0.35}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="dsWeighted"
                  stackId="1"
                  name="β·DS"
                  stroke="#f59e0b"
                  fill="#f59e0b"
                  fillOpacity={0.35}
                  isAnimationActive={false}
                />
                <Area
                  type="monotone"
                  dataKey="drWeighted"
                  stackId="1"
                  name="γ·DR"
                  stroke="#a3e635"
                  fill="#a3e635"
                  fillOpacity={0.35}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="score"
                  name="Total Score"
                  stroke="#ffffff"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
                <ReferenceLine
                  y={params.threshold}
                  stroke="#fb7185"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-white">Live Alert Stream</h3>
            <span className="font-mono text-xs text-slate-400">
              TP:{sim.confusion.tp} · FP:{sim.confusion.fp} · FN:{sim.confusion.fn}
            </span>
          </div>

          <div className="max-h-[260px] space-y-2 overflow-y-auto pr-1">
            {sim.alerts.length === 0 ? (
              <div className="rounded-xl border border-[#233243] bg-[#0e151f] px-4 py-10 text-center text-xs text-slate-400">
                No anomalies flagged yet. Try injecting a Heatwave, Cluster, Sensor Failure, or
                Spoofing Attack above.
              </div>
            ) : (
              sim.alerts.slice(0, 20).map((al) => (
                <button
                  key={al.id}
                  onClick={() => setSelectedNodeId(al.nodeId)}
                  className="animate-alert-in flex w-full items-center justify-between rounded-lg border border-[#1f2d3d] bg-[#0d141d] px-3 py-2 text-left transition-colors duration-200 hover:border-rose-400/45 hover:bg-[#131c28]"
                >
                  <div>
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-white">Node {al.nodeId}</span>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          al.driver === 'Temporal'
                            ? 'bg-sky-400/15 text-sky-300'
                            : al.driver === 'Spatial'
                            ? 'bg-amber-400/15 text-amber-300'
                            : 'bg-lime-400/15 text-lime-300'
                        }`}
                      >
                        {al.driver}
                      </span>
                      <span className="text-[10px] text-slate-500">{al.faultTag}</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                      {al.temperature.toFixed(1)}°C · AQI {al.aqi.toFixed(0)} · DT:{al.dt} DS:{al.ds}{' '}
                      DR:{al.dr}
                    </div>
                  </div>
                  <div className="text-right font-mono">
                    <div className="text-xs font-bold text-rose-300">{al.score.toFixed(2)}</div>
                    <div className="text-[10px] text-slate-500">{al.timestampLabel}</div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[#223040] bg-[#0d141d] px-2.5 py-2">
      <div className="text-[10px] uppercase text-slate-500">{label}</div>
      <div className="font-mono text-sm font-bold tabular-nums text-white">{value}</div>
    </div>
  )
}

function ComponentPill({
  label,
  raw,
  weighted,
  color,
}: {
  label: string
  raw: number
  weighted: number
  color: string
}) {
  return (
    <div className="rounded-lg border border-[#223040] bg-[#0d141d] px-2.5 py-1.5">
      <div className="text-[10px]" style={{ color }}>
        {label}
      </div>
      <div className="font-bold tabular-nums text-white">{weighted.toFixed(2)}</div>
      <div className="text-[9px] text-slate-500">raw {raw.toFixed(2)}</div>
    </div>
  )
}

function ParamSlider({
  label,
  val,
  min,
  max,
  step,
  cls,
  digits = 2,
  onChange,
}: {
  label: string
  val: number
  min: number
  max: number
  step: number
  cls: string
  digits?: number
  onChange: (v: number) => void
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-slate-300">{label}</span>
        <span className="font-mono font-semibold tabular-nums text-white">{val.toFixed(digits)}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={val}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className={`styled-range w-full ${cls}`}
      />
    </div>
  )
}
