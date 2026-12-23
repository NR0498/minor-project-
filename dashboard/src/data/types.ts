export interface PaperMeta {
  paperTitle: string
  authors: string[]
  affiliation: string
  testSetSize: number
  normalCount: number
  anomalyCount: number
  megaDatasetRows: number
  simDbRows: number
  uciProcessedRows: number
  indiaProcessedRows: number
  simUciInTest: number
  indiaInTest: number
  optimalPaperWeights: { alpha: number; beta: number; gamma: number }
  pipelineWeights: { alpha: number; beta: number; gamma: number }
  hybridContinuousAuc: number
}

export interface ModelMetricRow {
  name: string
  tp: number
  tn: number
  fp: number
  fn: number
  precision: number
  recall: number
  f1: number
  accuracy: number
  specificity: number
  fpr: number
  rocAucBinary: number
  paper: {
    precision: number
    recall: number
    f1: number
    accuracy: number
  }
}

export interface LegacyMetricRow {
  metric: string
  custom: number
  ml: number
}

export interface SensitivityCell {
  alpha: number
  beta: number
  gamma: number | null
  f1: number | null
  precision: number | null
  recall: number | null
}

export interface RobustnessPoint {
  noise: number
  f1Original: number
  f1Propagated: number
}

export interface BoxStats {
  mean: number
  std: number
  min: number
  q1: number
  median: number
  q3: number
  max: number
  values: number[]
}

export interface LatencyItem {
  component: string
  ms: number
  share: number
}

export interface ScoreBin {
  bin: string
  normal: number
  anomaly: number
}

export interface NodeStat {
  nodeId: number
  count: number
  trueRate: number
  hybridRate: number
  ifRate: number
  avgAqi: number
  avgTemp: number
}

export interface ScatterSamplePoint {
  nodeId: number
  temperature: number
  humidity: number
  aqi: number
  temporalScore: number
  spatialScore: number
  rateScore: number
  anomalyScore: number
  trueLabel: number
  predHybrid: number
  predIf: number
}

export interface DataLineageItem {
  stage: string
  file: string
  rows: number
  source: string
}

export interface BenchmarkData {
  meta: PaperMeta
  models: ModelMetricRow[]
  legacyMetrics: LegacyMetricRow[]
  rocHybridContinuous: { fpr: number; tpr: number; threshold: number }[]
  prHybridContinuous: { recall: number; precision: number; threshold: number }[]
  sensitivityP75: SensitivityCell[]
  sensitivityP85: SensitivityCell[]
  sensitivityAlphas: number[]
  sensitivityBetas: number[]
  robustness: RobustnessPoint[]
  significance: {
    hybrid: BoxStats
    isolationForest: BoxStats
    tStat: number
    pValueLabel: string
    nBootstrap: number
  }
  latency: LatencyItem[]
  scoreHistogram: ScoreBin[]
  nodeStats: NodeStat[]
  correlation: {
    features: string[]
    matrix: Record<string, string | number>[]
  }
  scatterSample: ScatterSamplePoint[]
  sampleTimeSeries: {
    nodeId: number
    points: {
      t: string
      temperature: number
      humidity: number
      aqi: number
      anomalyScore: number
      temporalScore: number
      rateScore: number
      trueLabel: number
      predHybrid: number
    }[]
  }
  dataLineage: DataLineageItem[]
}

export interface ReplayData {
  meta: {
    rows: number
    nodes: number
    startTime: string
    endTime: string
    fields: string[]
  }
  nodes: { id: number; lat: number; lon: number }[]
  events: [number, number, number, number, number, number, number, number, number, number, string][]
}

export type TabId = 'overview' | 'simulator' | 'metrics' | 'explorer' | 'applications'

export type FaultMode = 'none' | 'heatwave' | 'cluster' | 'aqi_spike' | 'sensor_failure' | 'spoofing'

export interface SimParams {
  alpha: number
  beta: number
  gamma: number
  threshold: number
  k: number
  window: number
}

export interface LaunchPreset {
  label: string
  params: SimParams
  fault: FaultMode
  selectedNode?: number
  mode?: 'live' | 'replay'
}
