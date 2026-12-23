import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { BenchmarkData, SensitivityCell } from '../data/types'

interface MetricsTabProps {
  data: BenchmarkData
}

const MODEL_COLORS: Record<string, string> = {
  Hybrid: '#2dd4bf',
  Temporal: '#38bdf8',
  'Temp+Spatial': '#f59e0b',
  IsolationForest: '#818cf8',
  SVM: '#fb7185',
  LOF: '#c084fc',
  Spatial: '#94a3b8',
}

function heatColor(val: number | null, min = 0.58, max = 0.86) {
  if (val === null) return '#0d141d'
  const t = Math.max(0, Math.min(1, (val - min) / (max - min || 1)))
  // Slate indigo -> teal -> warm gold
  if (t < 0.5) {
    const u = t * 2
    const r = Math.round(30 + u * 16)
    const g = Math.round(58 + u * 115)
    const b = Math.round(138 + u * 25)
    return `rgb(${r}, ${g}, ${b})`
  }
  const u = (t - 0.5) * 2
  const r = Math.round(46 + u * 199)
  const g = Math.round(173 + u * 25)
  const b = Math.round(163 - u * 125)
  return `rgb(${r}, ${g}, ${b})`
}

export default function MetricsTab({ data }: MetricsTabProps) {
  const [sourceMode, setSourceMode] = useState<'csv' | 'paper'>('csv')
  const [selectedModelName, setSelectedModelName] = useState<string>('Hybrid')
  const [sensPct, setSensPct] = useState<75 | 85>(75)
  const [hoveredCell, setHoveredCell] = useState<SensitivityCell | null>(null)
  const [showBothNoise, setShowBothNoise] = useState<boolean>(true)

  const chartRows = useMemo(
    () =>
      data.models.map((m) => ({
        name: m.name,
        precision: sourceMode === 'csv' ? m.precision : m.paper.precision,
        recall: sourceMode === 'csv' ? m.recall : m.paper.recall,
        f1: sourceMode === 'csv' ? m.f1 : m.paper.f1,
        accuracy: sourceMode === 'csv' ? m.accuracy : m.paper.accuracy,
      })),
    [data.models, sourceMode]
  )

  const selectedModel = useMemo(
    () => data.models.find((m) => m.name === selectedModelName) ?? data.models[0],
    [data.models, selectedModelName]
  )

  const radarRows = useMemo(() => {
    const metrics = ['precision', 'recall', 'f1', 'accuracy'] as const
    const labels: Record<(typeof metrics)[number], string> = {
      precision: 'Precision',
      recall: 'Recall',
      f1: 'F1 Score',
      accuracy: 'Accuracy',
    }
    const hybrid = chartRows.find((r) => r.name === 'Hybrid')!
    const iso = chartRows.find((r) => r.name === 'IsolationForest')!
    const temp = chartRows.find((r) => r.name === 'Temporal')!
    return metrics.map((k) => ({
      metric: labels[k],
      Hybrid: hybrid[k],
      IsolationForest: iso[k],
      Temporal: temp[k],
    }))
  }, [chartRows])

  const ablationRows = useMemo(() => {
    const order = ['Temporal', 'Spatial', 'Temp+Spatial', 'Hybrid']
    return order
      .map((name) => chartRows.find((r) => r.name === name))
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
  }, [chartRows])

  const sensGrid = sensPct === 75 ? data.sensitivityP75 : data.sensitivityP85
  const validSensValues = sensGrid.map((c) => c.f1).filter((v): v is number => v !== null)
  const sensMin = Math.min(...validSensValues)
  const sensMax = Math.max(...validSensValues)
  const bestSens = sensGrid
    .filter((c) => c.f1 !== null)
    .reduce((best, cur) => ((cur.f1 ?? 0) > (best.f1 ?? 0) ? cur : best))

  const binaryRocPoints = useMemo(
    () =>
      data.models.map((m) => ({
        name: m.name,
        fpr: m.fpr,
        tpr: m.recall,
        auc: m.rocAucBinary,
      })),
    [data.models]
  )

  const cmTotal =
    selectedModel.tp + selectedModel.tn + selectedModel.fp + selectedModel.fn || 1

  return (
    <div className="space-y-6">
      {/* Header + Source Toggle */}
      <section className="panel flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="text-xl font-bold text-white">Model Benchmark Arena</h2>
          <p className="text-sm text-slate-400">
            Interactive reproduction of every table and figure from the paper — computed directly
            from <span className="font-mono text-slate-200">test_with_predictions.csv</span> (
            {data.meta.testSetSize.toLocaleString()} rows).
          </p>
        </div>

        <div className="flex rounded-lg border border-[#233243] bg-[#0d141d] p-1">
          <button
            onClick={() => setSourceMode('csv')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              sourceMode === 'csv'
                ? 'bg-teal-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Exact CSV Output
          </button>
          <button
            onClick={() => setSourceMode('paper')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold transition ${
              sourceMode === 'paper'
                ? 'bg-amber-400 text-slate-950'
                : 'text-slate-300 hover:text-white'
            }`}
          >
            Paper Table 2
          </button>
        </div>
      </section>

      {/* Model Comparison Bar + Radar */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="panel p-5 lg:col-span-8">
          <h3 className="mb-1 text-base font-bold text-white">
            Model Performance Comparison ({sourceMode === 'csv' ? 'Exact CSV' : 'Paper Table 2'})
          </h3>
          <p className="mb-4 text-xs text-slate-400">
            Hybrid achieves the highest F1 score and accuracy while outperforming Isolation Forest,
            SVM, and LOF baselines.
          </p>
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartRows} margin={{ top: 8, right: 8, left: -12, bottom: 8 }}>
                <CartesianGrid stroke="#1e2b3a" strokeDasharray="3 3" />
                <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
                <YAxis domain={[0, 1]} stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e151f',
                    border: '1px solid #2a3b4f',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="precision" name="Precision" fill="#38bdf8" radius={[4, 4, 0, 0]} animationDuration={520} />
                <Bar dataKey="recall" name="Recall" fill="#f59e0b" radius={[4, 4, 0, 0]} animationDuration={520} />
                <Bar dataKey="f1" name="F1 Score" fill="#2dd4bf" radius={[4, 4, 0, 0]} animationDuration={520} />
                <Bar dataKey="accuracy" name="Accuracy" fill="#818cf8" radius={[4, 4, 0, 0]} animationDuration={520} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-5 lg:col-span-4">
          <h3 className="mb-1 text-base font-bold text-white">Top Model Profile</h3>
          <p className="mb-3 text-xs text-slate-400">
            Hybrid vs Temporal vs Isolation Forest shape.
          </p>
          <div className="h-[320px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarRows}>
                <PolarGrid stroke="#253445" />
                <PolarAngleAxis dataKey="metric" stroke="#94a3b8" fontSize={11} />
                <PolarRadiusAxis domain={[0, 1]} stroke="#475569" fontSize={10} />
                <Radar
                  name="Hybrid"
                  dataKey="Hybrid"
                  stroke="#2dd4bf"
                  fill="#2dd4bf"
                  fillOpacity={0.28}
                />
                <Radar
                  name="Temporal"
                  dataKey="Temporal"
                  stroke="#38bdf8"
                  fill="#38bdf8"
                  fillOpacity={0.14}
                />
                <Radar
                  name="IsolationForest"
                  dataKey="IsolationForest"
                  stroke="#818cf8"
                  fill="#818cf8"
                  fillOpacity={0.14}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e151f',
                    border: '1px solid #2a3b4f',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Confusion Matrix Explorer + Table */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="panel p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white">Confusion Matrix Explorer</h3>
              <p className="text-xs text-slate-400">Select any model to inspect exact counts.</p>
            </div>
            <select
              value={selectedModelName}
              onChange={(e) => setSelectedModelName(e.target.value)}
              aria-label="Select model for confusion matrix"
              className="rounded-lg border border-[#2a3b4f] bg-[#0d141d] px-3 py-1.5 text-xs font-semibold text-white outline-none focus:border-teal-400"
            >
              {data.models.map((m) => (
                <option key={m.name} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div key={selectedModelName} className="animate-panel-swap mt-4 grid grid-cols-2 gap-3">
            <CmCell
              label="True Negative (TN)"
              count={selectedModel.tn}
              pct={(selectedModel.tn / cmTotal) * 100}
              bg="rgba(45, 212, 191, 0.16)"
              border="rgba(45, 212, 191, 0.45)"
              textColor="#5eead4"
            />
            <CmCell
              label="False Positive (FP)"
              count={selectedModel.fp}
              pct={(selectedModel.fp / cmTotal) * 100}
              bg="rgba(245, 158, 11, 0.14)"
              border="rgba(245, 158, 11, 0.4)"
              textColor="#fcd34d"
            />
            <CmCell
              label="False Negative (FN)"
              count={selectedModel.fn}
              pct={(selectedModel.fn / cmTotal) * 100}
              bg="rgba(251, 113, 133, 0.14)"
              border="rgba(251, 113, 133, 0.4)"
              textColor="#fda4af"
            />
            <CmCell
              label="True Positive (TP)"
              count={selectedModel.tp}
              pct={(selectedModel.tp / cmTotal) * 100}
              bg="rgba(56, 189, 248, 0.18)"
              border="rgba(56, 189, 248, 0.48)"
              textColor="#7dd3fc"
            />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-2 font-mono text-xs">
            <SmallMetric label="Specificity" value={`${(selectedModel.specificity * 100).toFixed(1)}%`} />
            <SmallMetric label="FPR" value={`${(selectedModel.fpr * 100).toFixed(2)}%`} />
            <SmallMetric label="Bin ROC AUC" value={selectedModel.rocAucBinary.toFixed(3)} />
          </div>
        </div>

        <div className="panel overflow-hidden p-5 lg:col-span-7">
          <h3 className="mb-3 text-base font-bold text-white">
            Side-by-Side Metrics Table (CSV vs Paper)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#233243] uppercase tracking-wider text-slate-400">
                  <th className="py-2 pr-3">Model</th>
                  <th className="py-2 pr-3 text-right">Precision</th>
                  <th className="py-2 pr-3 text-right">Recall</th>
                  <th className="py-2 pr-3 text-right">F1</th>
                  <th className="py-2 pr-3 text-right">Accuracy</th>
                  <th className="py-2 text-right">Paper F1</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1b2735] font-mono tabular-nums">
                {data.models.map((m) => (
                  <tr
                    key={m.name}
                    onClick={() => setSelectedModelName(m.name)}
                    className={`cursor-pointer transition ${
                      m.name === selectedModelName
                        ? 'bg-teal-400/10'
                        : 'hover:bg-[#15202e]'
                    }`}
                  >
                    <td className="py-2.5 pr-3 font-sans font-semibold text-white">
                      <span
                        className="mr-2 inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: MODEL_COLORS[m.name] ?? '#94a3b8' }}
                      />
                      {m.name}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-sky-300">{m.precision.toFixed(4)}</td>
                    <td className="py-2.5 pr-3 text-right text-amber-300">{m.recall.toFixed(4)}</td>
                    <td className="py-2.5 pr-3 text-right font-bold text-teal-300">
                      {m.f1.toFixed(4)}
                    </td>
                    <td className="py-2.5 pr-3 text-right text-slate-200">{m.accuracy.toFixed(4)}</td>
                    <td className="py-2.5 text-right text-slate-400">{m.paper.f1.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {data.legacyMetrics.length > 0 && (
            <div className="mt-4 rounded-xl border border-[#233243] bg-[#0e151f] p-3">
              <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Early Prototype Comparison (metrics_table.csv)
              </div>
              <div className="flex flex-wrap gap-5 font-mono text-xs text-slate-300">
                {data.legacyMetrics.map((lm) => (
                  <span key={lm.metric}>
                    {lm.metric}: <strong className="text-teal-300">{lm.custom.toFixed(3)}</strong>{' '}
                    vs ML <span className="text-slate-400">{lm.ml.toFixed(3)}</span>
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* ROC Curve + PR Curve + Ablation */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="panel p-5 lg:col-span-5">
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <h3 className="text-base font-bold text-white">ROC Curve (Continuous vs Operating Points)</h3>
            <span className="font-mono text-xs text-teal-300">
              AUC {data.meta.hybridContinuousAuc.toFixed(3)}
            </span>
          </div>
          <p className="mb-3 text-xs text-slate-400">
            Smooth curve sweeps Hybrid&apos;s continuous z-score across thresholds; dots show binary
            operating points from saved predictions (paper Fig. 3 used binary lines).
          </p>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.rocHybridContinuous} margin={{ top: 6, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid stroke="#1e2b3a" strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="fpr"
                  domain={[0, 1]}
                  stroke="#64748b"
                  fontSize={11}
                  label={{ value: 'FPR', position: 'insideBottom', offset: -4, fill: '#64748b', fontSize: 10 }}
                />
                <YAxis type="number" domain={[0, 1]} stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e151f',
                    border: '1px solid #2a3b4f',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="tpr"
                  name="Hybrid (continuous)"
                  stroke="#2dd4bf"
                  strokeWidth={2.5}
                  dot={false}
                  animationDuration={550}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-2 text-[10px] font-mono text-slate-400">
            {binaryRocPoints.slice(0, 5).map((pt) => (
              <span key={pt.name} className="rounded bg-[#0d141d] px-2 py-0.5">
                {pt.name}: AUC={pt.auc.toFixed(2)}
              </span>
            ))}
          </div>
        </div>

        <div className="panel p-5 lg:col-span-4">
          <h3 className="mb-1 text-base font-bold text-white">Precision–Recall Curve</h3>
          <p className="mb-3 text-xs text-slate-400">
            Hybrid continuous score sweep (caveat: offline labels are pseudo-labeled; see Audit).
          </p>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.prHybridContinuous} margin={{ top: 6, right: 12, left: -16, bottom: 8 }}>
                <CartesianGrid stroke="#1e2b3a" strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="recall"
                  domain={[0, 1]}
                  stroke="#64748b"
                  fontSize={11}
                  label={{ value: 'Recall', position: 'insideBottom', offset: -4, fill: '#64748b', fontSize: 10 }}
                />
                <YAxis type="number" domain={[0, 1]} stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e151f',
                    border: '1px solid #2a3b4f',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="precision"
                  name="Precision"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  dot={false}
                  animationDuration={550}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-5 lg:col-span-3">
          <h3 className="mb-1 text-base font-bold text-white">Ablation Study</h3>
          <p className="mb-3 text-xs text-slate-400">F1 contribution of each component.</p>
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ablationRows} margin={{ top: 6, right: 4, left: -20, bottom: 16 }}>
                <CartesianGrid stroke="#1e2b3a" strokeDasharray="3 3" />
                <XAxis
                  dataKey="name"
                  stroke="#94a3b8"
                  fontSize={10}
                  angle={-20}
                  textAnchor="end"
                />
                <YAxis domain={[0, 0.75]} stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e151f',
                    border: '1px solid #2a3b4f',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="f1" name="F1 Score" radius={[6, 6, 0, 0]}>
                  {ablationRows.map((entry) => (
                    <Cell
                      key={entry.name}
                      fill={MODEL_COLORS[entry.name] ?? '#2dd4bf'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Sensitivity Heatmap + Robustness + Significance + Latency */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="panel p-5 lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white">Sensitivity Analysis Heatmap (α vs β)</h3>
              <p className="text-xs text-slate-400">
                γ = 1 − (α + β). Best F1 ={' '}
                <span className="font-mono text-teal-300">
                  {bestSens.f1?.toFixed(4)} at (α={bestSens.alpha}, β={bestSens.beta}, γ={bestSens.gamma})
                </span>
              </p>
            </div>
            <div className="flex rounded-lg border border-[#233243] bg-[#0d141d] p-0.5 text-[11px]">
              <button
                onClick={() => setSensPct(75)}
                className={`rounded px-2 py-1 font-semibold ${
                  sensPct === 75 ? 'bg-teal-400 text-slate-950' : 'text-slate-400'
                }`}
              >
                p75 (Fig. 5)
              </button>
              <button
                onClick={() => setSensPct(85)}
                className={`rounded px-2 py-1 font-semibold ${
                  sensPct === 85 ? 'bg-teal-400 text-slate-950' : 'text-slate-400'
                }`}
              >
                p85 (Pipeline)
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="min-w-[360px]">
              <div className="mb-1 grid grid-cols-6 gap-1 text-center font-mono text-[11px] text-slate-400">
                <div>α \ β</div>
                {data.sensitivityBetas.map((b) => (
                  <div key={b}>{b}</div>
                ))}
              </div>
              {data.sensitivityAlphas.map((a) => (
                <div key={a} className="mb-1 grid grid-cols-6 gap-1">
                  <div className="flex items-center justify-center font-mono text-[11px] text-slate-400">
                    {a.toFixed(1)}
                  </div>
                  {data.sensitivityBetas.map((b) => {
                    const cell = sensGrid.find((c) => c.alpha === a && c.beta === b)
                    const valid = cell && cell.f1 !== null
                    return (
                      <div
                        key={`${a}-${b}`}
                        onMouseEnter={() => cell && setHoveredCell(cell)}
                        onMouseLeave={() => setHoveredCell(null)}
                        className="flex h-11 items-center justify-center rounded-md border border-[#1a2633] font-mono text-xs font-semibold tabular-nums transition hover:scale-[1.03] hover:border-white/60"
                        style={{
                          backgroundColor: heatColor(cell?.f1 ?? null, sensMin, sensMax),
                          color: !valid
                            ? '#334155'
                            : (cell!.f1! - sensMin) / (sensMax - sensMin || 1) < 0.45
                            ? '#f8fafc'
                            : '#071019',
                        }}
                      >
                        {valid ? cell.f1!.toFixed(3) : '—'}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>

          <div className="mt-3 min-h-[24px] font-mono text-xs text-slate-300">
            {hoveredCell && hoveredCell.f1 !== null ? (
              <span>
                α={hoveredCell.alpha} · β={hoveredCell.beta} · γ={hoveredCell.gamma} → F1=
                <strong className="text-teal-300">{hoveredCell.f1.toFixed(4)}</strong> (P=
                {hoveredCell.precision?.toFixed(3)}, R={hoveredCell.recall?.toFixed(3)})
              </span>
            ) : (
              <span className="text-slate-500">
                Hover a cell to inspect exact precision, recall, and γ weight. Blank cells violate
                α + β &lt; 1.
              </span>
            )}
          </div>
        </div>

        <div className="panel p-5 lg:col-span-6">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white">Robustness Under Gaussian Noise</h3>
              <p className="text-xs text-slate-400">
                Compares the paper&apos;s unpropagated curve vs realistic noise propagated into Dᴛ &amp; Dʀ.
              </p>
            </div>
            <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-slate-300">
              <input
                type="checkbox"
                checked={showBothNoise}
                onChange={(e) => setShowBothNoise(e.target.checked)}
                className="accent-teal-400"
              />
              Show propagated
            </label>
          </div>

          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.robustness} margin={{ top: 8, right: 16, left: -12, bottom: 4 }}>
                <CartesianGrid stroke="#1e2b3a" strokeDasharray="3 3" />
                <XAxis dataKey="noise" stroke="#64748b" fontSize={11} />
                <YAxis domain={['auto', 'auto']} stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e151f',
                    border: '1px solid #2a3b4f',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="f1Original"
                  name="Paper setup (AQI noise only)"
                  stroke="#38bdf8"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                />
                {showBothNoise && (
                  <Line
                    type="monotone"
                    dataKey="f1Propagated"
                    name="Noise propagated to DT & DR"
                    stroke="#f59e0b"
                    strokeWidth={2.5}
                    strokeDasharray="5 4"
                    dot={{ r: 4 }}
                  />
                )}
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Statistical Significance + Latency */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="panel p-5 lg:col-span-6">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white">
                Statistical Significance ({data.significance.nBootstrap} Bootstrap Runs)
              </h3>
              <p className="text-xs text-slate-400">
                Two-sample t-test comparing Hybrid (p75) vs Isolation Forest F1 distribution.
              </p>
            </div>
            <span className="rounded-full border border-teal-400/35 bg-teal-400/10 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-teal-300">
              p {data.significance.pValueLabel} · t={data.significance.tStat}
            </span>
          </div>

          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 20, left: -10, bottom: 8 }}>
                <CartesianGrid stroke="#1e2b3a" strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="run"
                  name="Run"
                  domain={[0, 11]}
                  stroke="#64748b"
                  fontSize={11}
                />
                <YAxis
                  type="number"
                  dataKey="f1"
                  name="F1 Score"
                  domain={[0.3, 0.9]}
                  stroke="#64748b"
                  fontSize={11}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  contentStyle={{
                    backgroundColor: '#0e151f',
                    border: '1px solid #2a3b4f',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Scatter
                  name={`Hybrid (μ=${data.significance.hybrid.mean.toFixed(3)})`}
                  data={data.significance.hybrid.values.map((v, i) => ({ run: i + 1, f1: v }))}
                  fill="#2dd4bf"
                  isAnimationActive={false}
                />
                <Scatter
                  name={`IsolationForest (μ=${data.significance.isolationForest.mean.toFixed(3)})`}
                  data={data.significance.isolationForest.values.map((v, i) => ({
                    run: i + 1,
                    f1: v,
                  }))}
                  fill="#818cf8"
                  isAnimationActive={false}
                />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-5 lg:col-span-6">
          <div className="mb-3 flex items-baseline justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white">
                Edge Processing Time per Request (Paper Table 3)
              </h3>
              <p className="text-xs text-slate-400">
                Hybrid rule scoring takes 8 ms — half of the 16 ms total request time.
              </p>
            </div>
            <span className="font-mono text-sm font-bold text-white">16 ms total</span>
          </div>

          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.latency}
                layout="vertical"
                margin={{ top: 8, right: 24, left: 20, bottom: 8 }}
              >
                <CartesianGrid stroke="#1e2b3a" strokeDasharray="3 3" />
                <XAxis type="number" unit=" ms" stroke="#64748b" fontSize={11} />
                <YAxis type="category" dataKey="component" stroke="#cbd5e1" fontSize={11} width={125} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e151f',
                    border: '1px solid #2a3b4f',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="ms" name="Latency (ms)" radius={[0, 6, 6, 0]}>
                  <Cell fill="#38bdf8" />
                  <Cell fill="#f59e0b" />
                  <Cell fill="#a3e635" />
                  <Cell fill="#818cf8" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  )
}

function CmCell({
  label,
  count,
  pct,
  bg,
  border,
  textColor,
}: {
  label: string
  count: number
  pct: number
  bg: string
  border: string
  textColor: string
}) {
  return (
    <div
      className="rounded-xl border p-4 text-center"
      style={{ backgroundColor: bg, borderColor: border }}
    >
      <div className="text-[11px] font-medium text-slate-300">{label}</div>
      <div className="mt-1 font-mono text-2xl font-bold tabular-nums" style={{ color: textColor }}>
        {count.toLocaleString()}
      </div>
      <div className="mt-0.5 font-mono text-[11px] text-slate-400">{pct.toFixed(1)}%</div>
    </div>
  )
}

function SmallMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-[#233243] bg-[#0d141d] px-3 py-2 text-center">
      <div className="text-[10px] uppercase text-slate-500">{label}</div>
      <div className="font-bold text-white">{value}</div>
    </div>
  )
}
