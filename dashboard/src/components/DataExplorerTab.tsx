import { useEffect, useState } from 'react'
import { AlertCircle, CheckCircle2, Image as ImageIcon, X } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { BenchmarkData } from '../data/types'

interface DataExplorerTabProps {
  data: BenchmarkData
}

const PAPER_FIGURES = [
  { file: 'cm_Hybrid.png', title: 'Confusion Matrix — Hybrid (Fig. 2)' },
  { file: 'roc_all_models.png', title: 'ROC Curve — All Models (Fig. 3)' },
  { file: 'ablation_study.png', title: 'Ablation Study (Fig. 4)' },
  { file: 'sensitivity_heatmap.png', title: 'Sensitivity Heatmap (Fig. 5)' },
  { file: 'robustness.png', title: 'Robustness under Noise (Fig. 6)' },
  { file: 'significance.png', title: 'Statistical Significance (Fig. 7)' },
  { file: 'model_comparison.png', title: 'Model Comparison (Fig. 8)' },
  { file: 'correlation_heatmap.png', title: 'Feature Correlation Heatmap (Fig. 9)' },
  { file: 'score_distribution.png', title: 'Anomaly Score Distribution (Fig. 10)' },
  { file: 'node_anomaly.png', title: 'Node-wise Anomaly Rate (Fig. 11)' },
  { file: 'pr_curve.png', title: 'Precision–Recall Curve' },
  { file: 'time_series.png', title: 'Sample Node Time Series' },
]

function corrColor(v: number): string {
  const clamped = Math.max(-1, Math.min(1, v))
  if (clamped >= 0) {
    const t = clamped
    return `rgba(45, 212, 191, ${0.12 + t * 0.56})`
  }
  const t = Math.abs(clamped)
  return `rgba(251, 113, 133, ${0.12 + t * 0.56})`
}

export default function DataExplorerTab({ data }: DataExplorerTabProps) {
  const [lightbox, setLightbox] = useState<{ file: string; title: string } | null>(null)

  useEffect(() => {
    if (!lightbox) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [lightbox])

  const normalScatter = data.scatterSample.filter((p) => p.trueLabel === 0)
  const anomalyScatter = data.scatterSample.filter((p) => p.trueLabel === 1)

  const shortLabel = (name: string) =>
    name
      .replace('temperature', 'temp')
      .replace('humidity', 'hum')
      .replace('temporal_score', 'DT')
      .replace('spatial_score', 'DS')
      .replace('rate_score', 'DR')
      .replace('anomaly_score', 'score')

  return (
    <div className="space-y-6">
      {/* Score Distribution + Node Anomaly Rate */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="panel p-5 lg:col-span-6">
          <h3 className="mb-1 text-base font-bold text-white">Anomaly Score Distribution</h3>
          <p className="mb-3 text-xs text-slate-400">
            Distribution across {data.meta.testSetSize.toLocaleString()} test samples (Normal:{' '}
            {data.meta.normalCount.toLocaleString()} vs Anomaly:{' '}
            {data.meta.anomalyCount.toLocaleString()}).
          </p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.scoreHistogram} margin={{ top: 6, right: 8, left: -12, bottom: 10 }}>
                <CartesianGrid stroke="#1e2b3a" strokeDasharray="3 3" />
                <XAxis dataKey="bin" stroke="#64748b" fontSize={9} interval={3} />
                <YAxis stroke="#64748b" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0e151f',
                    border: '1px solid #2a3b4f',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="normal" stackId="a" name="Normal" fill="#2dd4bf" />
                <Bar dataKey="anomaly" stackId="a" name="Anomaly" fill="#fb7185" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel p-5 lg:col-span-6">
          <h3 className="mb-1 text-base font-bold text-white">Node-wise Anomaly Rate</h3>
          <p className="mb-3 text-xs text-slate-400">
            True anomaly rate vs Hybrid predicted rate across all {data.nodeStats.length} city/sensor
            node IDs in the evaluation split.
          </p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.nodeStats} margin={{ top: 6, right: 8, left: -12, bottom: 4 }}>
                <CartesianGrid stroke="#1e2b3a" strokeDasharray="3 3" />
                <XAxis dataKey="nodeId" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={11} tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} />
                <Tooltip
                  formatter={(val: number) => `${(val * 100).toFixed(1)}%`}
                  contentStyle={{
                    backgroundColor: '#0e151f',
                    border: '1px solid #2a3b4f',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="trueRate" name="True Rate" fill="#f59e0b" radius={[3, 3, 0, 0]} />
                <Bar dataKey="hybridRate" name="Hybrid Predicted" fill="#2dd4bf" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Feature Correlation Heatmap + Temp x AQI Scatter */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="panel p-5 lg:col-span-6">
          <h3 className="mb-1 text-base font-bold text-white">Feature Correlation Matrix</h3>
          <p className="mb-3 text-xs text-slate-400">
            Pearson correlations computed on the 10,525-row test set (teal = positive, rose = negative).
          </p>
          <div className="overflow-x-auto">
            <div className="min-w-[400px]">
              <div className="mb-1 grid grid-cols-8 gap-1 text-center font-mono text-[10px] text-slate-400">
                <div />
                {data.correlation.features.map((f) => (
                  <div key={f}>{shortLabel(f)}</div>
                ))}
              </div>
              {data.correlation.matrix.map((row) => (
                <div key={String(row.feature)} className="mb-1 grid grid-cols-8 gap-1">
                  <div className="flex items-center justify-end pr-1 font-mono text-[10px] text-slate-400">
                    {shortLabel(String(row.feature))}
                  </div>
                  {data.correlation.features.map((f) => {
                    const v = Number(row[f] ?? 0)
                    return (
                      <div
                        key={f}
                        className="flex h-9 items-center justify-center rounded font-mono text-[10px] font-semibold tabular-nums text-white"
                        style={{ backgroundColor: corrColor(v) }}
                        title={`${row.feature} × ${f}: ${v}`}
                      >
                        {v.toFixed(2)}
                      </div>
                    )
                  })}
                </div>
              ))}
            </div>
          </div>
          <p className="mt-2 text-[11px] text-slate-500">
            Note: <span className="font-mono">spatial_score</span> is mostly zero in the offline CSV
            because India/UCI preprocessing lacked a neighbor graph; live k-NN spatial scoring runs
            in the Simulator tab.
          </p>
        </div>

        <div className="panel p-5 lg:col-span-6">
          <h3 className="mb-1 text-base font-bold text-white">Temperature × AQI Risk Space</h3>
          <p className="mb-3 text-xs text-slate-400">
            500 stratified real test readings colored by ground-truth label.
          </p>
          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 8, right: 12, left: -12, bottom: 8 }}>
                <CartesianGrid stroke="#1e2b3a" strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  dataKey="temperature"
                  name="Temp (°C)"
                  stroke="#64748b"
                  fontSize={11}
                />
                <YAxis type="number" dataKey="aqi" name="AQI" stroke="#64748b" fontSize={11} />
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
                <Scatter name="Normal" data={normalScatter} fill="#2dd4bf" fillOpacity={0.55} />
                <Scatter name="Anomaly" data={anomalyScatter} fill="#fb7185" fillOpacity={0.8} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Sample Time Series */}
      <section className="panel p-5">
        <h3 className="mb-1 text-base font-bold text-white">
          Sample Chronological Series (Node {data.sampleTimeSeries.nodeId})
        </h3>
        <p className="mb-3 text-xs text-slate-400">
          First 100 chronological readings illustrating how anomaly scores peak alongside abrupt
          temperature excursions.
        </p>
        <div className="h-[240px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.sampleTimeSeries.points} margin={{ top: 6, right: 12, left: -12, bottom: 4 }}>
              <CartesianGrid stroke="#1e2b3a" strokeDasharray="3 3" />
              <XAxis dataKey="t" stroke="#64748b" fontSize={9} interval={14} />
              <YAxis stroke="#64748b" fontSize={11} />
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
                dataKey="temperature"
                name="Temperature (°C)"
                stroke="#38bdf8"
                strokeWidth={2}
                dot={false}
              />
              <Line
                type="monotone"
                dataKey="anomalyScore"
                name="Anomaly Score"
                stroke="#fb7185"
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Data Lineage + Honest Research Audit */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="panel overflow-hidden p-5 lg:col-span-6">
          <h3 className="mb-3 text-base font-bold text-white">Verified Dataset Lineage</h3>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-left text-xs">
              <thead>
                <tr className="border-b border-[#233243] uppercase tracking-wider text-slate-400">
                  <th className="py-2 pr-3">Stage</th>
                  <th className="py-2 pr-3">Path</th>
                  <th className="py-2 text-right">Rows</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1b2735]">
                {data.dataLineage.map((item) => (
                  <tr key={item.file} className="hover:bg-[#15202e]">
                    <td className="py-2.5 pr-3 font-medium text-white">
                      {item.stage}
                      <div className="text-[10px] font-normal text-slate-500">{item.source}</div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-300">{item.file}</td>
                    <td className="py-2.5 text-right font-mono font-semibold tabular-nums text-teal-300">
                      {item.rows.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="panel p-5 lg:col-span-6">
          <h3 className="mb-3 text-base font-bold text-white">Codebase Cleanup & Technical Audit</h3>
          <div className="space-y-2.5 text-xs">
            <AuditRow
              ok
              text="Removed committed 667 MB Windows venv/ (23,492 files), dead stubs, duplicates, and scattered root PNGs; added pinned requirements.txt & .gitignore."
            />
            <AuditRow
              ok
              text="Fixed backend.py silently overwriting manual weights on every POST request, upgraded spatial_model.py to Haversine k-NN, fixed optimizer.py objective, and grouped rolling features by city."
            />
            <AuditRow
              ok={false}
              text="Pseudo-labeling caveat: offline India & UCI preprocessing define true_label from anomaly_score > mean + std with spatial_score = 0, which inflates temporal precision and explains weak offline spatial scores."
            />
            <AuditRow
              ok={false}
              text="Paper Table 2 vs CSV: Hybrid F1 matches (0.607 vs 0.61) and Fig. 2 confusion matrix is exact (1530/7011/49/1935), while some baseline cells differ slightly."
            />
            <AuditRow
              ok={false}
              text="Evaluation Fig. 3 computed ROC curves on binary {0,1} predictions; the Benchmarks tab shows the smooth continuous-score ROC curve alongside the binary operating points."
            />
          </div>
        </div>
      </section>

      {/* Original Paper Figures Gallery */}
      <section className="panel p-5">
        <div className="mb-4 flex items-center gap-2">
          <ImageIcon className="h-4 w-4 text-teal-300" />
          <h3 className="text-base font-bold text-white">Original Generated Paper Figures</h3>
          <span className="text-xs text-slate-400">(click any image to enlarge)</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {PAPER_FIGURES.map((fig) => (
            <button
              key={fig.file}
              onClick={() => setLightbox(fig)}
              className="group overflow-hidden rounded-xl border border-[#213044] bg-[#0b121b] text-left transition-colors duration-200 hover:border-teal-400/50"
            >
              <div className="hover-lift-surface">
                <div className="aspect-[4/3] overflow-hidden bg-white p-1">
                  <img
                    src={`/data/figures/${fig.file}`}
                    alt={fig.title}
                    loading="lazy"
                    className="h-full w-full object-contain transition-transform duration-300 ease-expo-out group-hover:scale-[1.03]"
                  />
                </div>
                <div className="px-2.5 py-2 text-[11px] font-medium text-slate-300">{fig.title}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightbox && (
        <div
          className="animate-backdrop fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <div
            className="animate-modal relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl border border-[#2a3b4f] bg-[#0f1722] p-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-4">
              <div className="text-sm font-bold text-white">{lightbox.title}</div>
              <button
                onClick={() => setLightbox(null)}
                className="rounded-lg border border-[#2a3b4f] p-1 text-slate-300 hover:bg-[#1e2d3f] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-[76vh] overflow-auto rounded-xl bg-white p-2">
              <img
                src={`/data/figures/${lightbox.file}`}
                alt={lightbox.title}
                className="mx-auto max-h-[72vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function AuditRow({ ok, text }: { ok: boolean; text: string }) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border border-[#1f2d3d] bg-[#0e151f] px-3 py-2.5">
      {ok ? (
        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-400" />
      ) : (
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
      )}
      <p className="leading-relaxed text-slate-300">{text}</p>
    </div>
  )
}
