import type { FaultMode, ReplayData, SimParams } from '../data/types'

export interface SimNode {
  id: number
  lat: number
  lon: number
  temperature: number
  humidity: number
  aqi: number
  history: number[]
  dt: number
  ds: number
  dr: number
  score: number
  confidence: number
  flag: 0 | 1
  trueLabel: 0 | 1
  faultTag: string
  neighbors: number[]
  primaryDriver: 'Temporal' | 'Spatial' | 'Rate' | 'Normal'
}

export interface AlertLogEntry {
  id: number
  tick: number
  nodeId: number
  temperature: number
  aqi: number
  dt: number
  ds: number
  dr: number
  score: number
  driver: 'Temporal' | 'Spatial' | 'Rate'
  faultTag: string
  trueLabel: 0 | 1
  timestampLabel: string
}

export interface TracePoint {
  tick: number
  temp: number
  dtWeighted: number
  dsWeighted: number
  drWeighted: number
  score: number
  threshold: number
  flag: 0 | 1
  trueLabel: 0 | 1
}

export interface LiveConfusion {
  tp: number
  tn: number
  fp: number
  fn: number
}

export interface SimState {
  tick: number
  replayIndex: number
  nodes: SimNode[]
  alerts: AlertLogEntry[]
  confusion: LiveConfusion
  nodeTraces: Record<number, TracePoint[]>
  alertCounter: number
}

// Deterministic pseudo-random generator for reproducible demo runs
export function createSeededRng(seed = 42) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 0x100000000
  }
}

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const r = 6371
  const toRad = (d: number) => (d * Math.PI) / 180
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return 2 * r * Math.atan2(Math.sqrt(a), Math.sqrt(Math.max(1 - a, 0)))
}

export function computeNeighborsMap(
  nodes: { id: number; lat: number; lon: number }[],
  k: number
): Record<number, number[]> {
  const map: Record<number, number[]> = {}
  for (const n of nodes) {
    const dists = nodes
      .filter((o) => o.id !== n.id)
      .map((o) => ({ id: o.id, d: haversineKm(n.lat, n.lon, o.lat, o.lon) }))
      .sort((a, b) => a.d - b.d)
    map[n.id] = dists.slice(0, Math.max(1, k)).map((x) => x.id)
  }
  return map
}

export const CHENNAI_GRID_LOCATIONS: { id: number; lat: number; lon: number }[] = [
  { id: 1, lat: 13.0881, lon: 80.1354 },
  { id: 2, lat: 12.9672, lon: 80.1117 },
  { id: 3, lat: 13.06, lon: 80.2575 },
  { id: 4, lat: 12.9898, lon: 80.262 },
  { id: 5, lat: 12.9939, lon: 80.198 },
  { id: 6, lat: 13.0691, lon: 80.1397 },
  { id: 7, lat: 12.9895, lon: 80.1289 },
  { id: 8, lat: 12.9538, lon: 80.2184 },
  { id: 9, lat: 12.9227, lon: 80.2174 },
  { id: 10, lat: 12.9207, lon: 80.1576 },
  { id: 11, lat: 13.0767, lon: 80.2555 },
  { id: 12, lat: 12.9526, lon: 80.195 },
  { id: 13, lat: 12.9413, lon: 80.245 },
  { id: 14, lat: 13.0568, lon: 80.1994 },
  { id: 15, lat: 12.9815, lon: 80.2349 },
  { id: 16, lat: 12.9162, lon: 80.1691 },
  { id: 17, lat: 13.0048, lon: 80.2217 },
  { id: 18, lat: 13.0686, lon: 80.1638 },
  { id: 19, lat: 12.9997, lon: 80.2295 },
  { id: 20, lat: 12.9816, lon: 80.2453 },
]

function classifyDriver(
  dtW: number,
  dsW: number,
  drW: number,
  flag: 0 | 1
): 'Temporal' | 'Spatial' | 'Rate' | 'Normal' {
  if (flag === 0) return 'Normal'
  if (dtW >= dsW && dtW >= drW) return 'Temporal'
  if (dsW >= dtW && dsW >= drW) return 'Spatial'
  return 'Rate'
}

export function scoreNodeReading(
  history: number[],
  currentTemp: number,
  neighborTemps: number[],
  params: SimParams
): {
  dt: number
  ds: number
  dr: number
  score: number
  confidence: number
  flag: 0 | 1
  driver: 'Temporal' | 'Spatial' | 'Rate' | 'Normal'
} {
  const winHist = history.slice(-params.window)
  const dt =
    winHist.length >= 5
      ? Math.abs(currentTemp - winHist.reduce((a, b) => a + b, 0) / winHist.length)
      : 0
  const ds =
    neighborTemps.length > 0
      ? neighborTemps.reduce((acc, t) => acc + Math.abs(currentTemp - t), 0) /
        neighborTemps.length
      : 0
  const dr = winHist.length >= 1 ? Math.abs(currentTemp - winHist[winHist.length - 1]) : 0

  const dtW = params.alpha * dt
  const dsW = params.beta * ds
  const drW = params.gamma * dr
  const score = dtW + dsW + drW
  const flag: 0 | 1 = score > params.threshold ? 1 : 0
  const confidence = Math.min(score / (params.threshold + 1e-6), 1)
  return {
    dt,
    ds,
    dr,
    score,
    confidence,
    flag,
    driver: classifyDriver(dtW, dsW, drW, flag),
  }
}

export function createInitialSimState(params: SimParams, customNodes?: { id: number; lat: number; lon: number }[]): SimState {
  const baseNodes = customNodes && customNodes.length > 0 ? customNodes : CHENNAI_GRID_LOCATIONS
  const neighborMap = computeNeighborsMap(baseNodes, params.k)
  const rng = createSeededRng(108)
  const nodeTraces: Record<number, TracePoint[]> = {}

  const nodes: SimNode[] = baseNodes.map((loc) => {
    const baseTemp = 29.4 + rng() * 1.4
    const history = Array.from({ length: 8 }, () => +(baseTemp + (rng() - 0.5) * 1.2).toFixed(2))
    nodeTraces[loc.id] = []
    return {
      id: loc.id,
      lat: loc.lat,
      lon: loc.lon,
      temperature: history[history.length - 1],
      humidity: +(66 + rng() * 8).toFixed(1),
      aqi: +(92 + rng() * 18).toFixed(1),
      history,
      dt: 0,
      ds: 0,
      dr: 0,
      score: 0,
      confidence: 0,
      flag: 0,
      trueLabel: 0,
      faultTag: 'Nominal',
      neighbors: neighborMap[loc.id] ?? [],
      primaryDriver: 'Normal',
    }
  })

  return {
    tick: 0,
    replayIndex: 0,
    nodes,
    alerts: [],
    confusion: { tp: 0, tn: 0, fp: 0, fn: 0 },
    nodeTraces,
    alertCounter: 1,
  }
}

export function stepLiveSimulation(
  prev: SimState,
  params: SimParams,
  fault: FaultMode,
  selectedNodeId: number,
  rng: () => number
): SimState {
  const nextTick = prev.tick + 1
  const neighborMap = computeNeighborsMap(prev.nodes, params.k)

  // Step 1: Generate raw sensor readings for each node
  const rawTemps: Record<number, number> = {}
  const rawMeta = prev.nodes.map((node) => {
    let temperature = 29.0 + rng() * 2.6 + Math.sin(nextTick * 0.25 + node.id * 0.3) * 0.5
    let humidity = 64 + rng() * 12
    let aqi = 86 + rng() * 24
    let trueLabel: 0 | 1 = 0
    let faultTag = 'Nominal'

    // Active user-injected faults
    if (fault === 'heatwave') {
      temperature += 8.2 + rng() * 3.8
      humidity -= 8 + rng() * 6
      aqi += 35 + rng() * 28
      trueLabel = 1
      faultTag = 'Heatwave'
    } else if (fault === 'cluster' && (node.id === 5 || node.id === 6 || node.id === 7)) {
      temperature += 6.2 + rng() * 2.8
      humidity -= 7 + rng() * 4
      aqi += 18 + rng() * 14
      trueLabel = 1
      faultTag = 'Local Cluster'
    } else if (fault === 'aqi_spike' && (node.id === 10 || node.id === 11)) {
      aqi += 85 + rng() * 55
      temperature += 4.5 + rng() * 2.0
      trueLabel = 1
      faultTag = 'Smoke / AQI Spike'
    } else if (fault === 'sensor_failure' && node.id === selectedNodeId) {
      temperature = nextTick % 2 === 0 ? 58 + rng() * 18 : 6 + rng() * 6
      trueLabel = 1
      faultTag = 'Sensor Failure'
    } else if (fault === 'spoofing' && node.id === selectedNodeId) {
      temperature = 45 + rng() * 5
      humidity = 28 + rng() * 6
      aqi = 240 + rng() * 35
      trueLabel = 1
      faultTag = 'Spoofed Reading'
    } else {
      // Low background ambient anomalies (mirrors src/simulation.py)
      if (rng() < 0.03) {
        temperature += 7 + rng() * 5
        humidity -= 6 + rng() * 4
        aqi += 30 + rng() * 25
        trueLabel = 1
        faultTag = 'Background Spike'
      } else if (rng() < 0.015) {
        temperature = rng() < 0.5 ? 6 + rng() * 5 : 52 + rng() * 12
        trueLabel = 1
        faultTag = 'Transient Fault'
      }
    }

    rawTemps[node.id] = +temperature.toFixed(2)
    return {
      node,
      temperature: +temperature.toFixed(2),
      humidity: +Math.max(5, Math.min(100, humidity)).toFixed(1),
      aqi: +Math.max(10, aqi).toFixed(1),
      trueLabel,
      faultTag,
    }
  })

  // Step 2: Score every node with Algorithm 1 (DT, DS via k-NN, DR)
  let { tp, tn, fp, fn } = prev.confusion
  const newAlerts: AlertLogEntry[] = []
  let alertCounter = prev.alertCounter
  const nodeTraces: Record<number, TracePoint[]> = {}
  const nowStr = new Date().toLocaleTimeString([], { hour12: false })

  const nextNodes: SimNode[] = rawMeta.map(({ node, temperature, humidity, aqi, trueLabel, faultTag }) => {
    const neighbors = neighborMap[node.id] ?? []
    const neighborTemps = neighbors.map((nid) => rawTemps[nid]).filter((v) => v !== undefined)
    const res = scoreNodeReading(node.history, temperature, neighborTemps, params)

    if (trueLabel === 1 && res.flag === 1) tp += 1
    else if (trueLabel === 0 && res.flag === 0) tn += 1
    else if (trueLabel === 0 && res.flag === 1) fp += 1
    else fn += 1

    if (res.flag === 1 && res.driver !== 'Normal') {
      newAlerts.push({
        id: alertCounter++,
        tick: nextTick,
        nodeId: node.id,
        temperature,
        aqi,
        dt: +res.dt.toFixed(2),
        ds: +res.ds.toFixed(2),
        dr: +res.dr.toFixed(2),
        score: +res.score.toFixed(2),
        driver: res.driver,
        faultTag,
        trueLabel,
        timestampLabel: nowStr,
      })
    }

    const prevTrace = prev.nodeTraces[node.id] ?? []
    nodeTraces[node.id] = [
      ...prevTrace.slice(-49),
      {
        tick: nextTick,
        temp: temperature,
        dtWeighted: +(params.alpha * res.dt).toFixed(2),
        dsWeighted: +(params.beta * res.ds).toFixed(2),
        drWeighted: +(params.gamma * res.dr).toFixed(2),
        score: +res.score.toFixed(2),
        threshold: params.threshold,
        flag: res.flag,
        trueLabel,
      },
    ]

    return {
      ...node,
      temperature,
      humidity,
      aqi,
      history: [...node.history.slice(-39), temperature],
      dt: +res.dt.toFixed(2),
      ds: +res.ds.toFixed(2),
      dr: +res.dr.toFixed(2),
      score: +res.score.toFixed(2),
      confidence: +res.confidence.toFixed(2),
      flag: res.flag,
      trueLabel,
      faultTag,
      neighbors,
      primaryDriver: res.driver,
    }
  })

  return {
    tick: nextTick,
    replayIndex: prev.replayIndex,
    nodes: nextNodes,
    alerts: [...newAlerts.reverse(), ...prev.alerts].slice(0, 60),
    confusion: { tp, tn, fp, fn },
    nodeTraces,
    alertCounter,
  }
}

export function stepDatabaseReplay(
  prev: SimState,
  replay: ReplayData,
  params: SimParams,
  batchSize = 20
): SimState {
  if (replay.events.length === 0) return prev
  let idx = prev.replayIndex
  const nextTick = prev.tick + 1
  const neighborMap = computeNeighborsMap(prev.nodes, params.k)
  const nodesById = new Map<number, SimNode>(prev.nodes.map((n) => [n.id, { ...n, history: [...n.history] }]))
  const nodeTraces: Record<number, TracePoint[]> = { ...prev.nodeTraces }
  let { tp, tn, fp, fn } = prev.confusion
  const newAlerts: AlertLogEntry[] = []
  let alertCounter = prev.alertCounter

  for (let b = 0; b < batchSize; b++) {
    if (idx >= replay.events.length) {
      idx = 0
    }
    const [nodeId, temp, humidity, aqi, , , , , , trueLabelRaw, ts] = replay.events[idx++]
    const node = nodesById.get(nodeId)
    if (!node) continue
    const neighbors = neighborMap[nodeId] ?? []
    const neighborTemps = neighbors
      .map((nid) => nodesById.get(nid)?.temperature)
      .filter((v): v is number => v !== undefined)

    const res = scoreNodeReading(node.history, temp, neighborTemps, params)
    const trueLabel: 0 | 1 = trueLabelRaw === 1 ? 1 : 0

    if (trueLabel === 1 && res.flag === 1) tp += 1
    else if (trueLabel === 0 && res.flag === 0) tn += 1
    else if (trueLabel === 0 && res.flag === 1) fp += 1
    else fn += 1

    if (res.flag === 1 && res.driver !== 'Normal') {
      newAlerts.push({
        id: alertCounter++,
        tick: nextTick,
        nodeId,
        temperature: temp,
        aqi,
        dt: +res.dt.toFixed(2),
        ds: +res.ds.toFixed(2),
        dr: +res.dr.toFixed(2),
        score: +res.score.toFixed(2),
        driver: res.driver,
        faultTag: trueLabel === 1 ? 'DB Ground Truth' : 'Unlabeled Alert',
        trueLabel,
        timestampLabel: ts.slice(11, 19),
      })
    }

    const prevTrace = nodeTraces[nodeId] ?? []
    nodeTraces[nodeId] = [
      ...prevTrace.slice(-49),
      {
        tick: nextTick,
        temp,
        dtWeighted: +(params.alpha * res.dt).toFixed(2),
        dsWeighted: +(params.beta * res.ds).toFixed(2),
        drWeighted: +(params.gamma * res.dr).toFixed(2),
        score: +res.score.toFixed(2),
        threshold: params.threshold,
        flag: res.flag,
        trueLabel,
      },
    ]

    nodesById.set(nodeId, {
      ...node,
      temperature: temp,
      humidity,
      aqi,
      history: [...node.history.slice(-39), temp],
      dt: +res.dt.toFixed(2),
      ds: +res.ds.toFixed(2),
      dr: +res.dr.toFixed(2),
      score: +res.score.toFixed(2),
      confidence: +res.confidence.toFixed(2),
      flag: res.flag,
      trueLabel,
      faultTag: trueLabel === 1 ? 'DB Anomaly' : 'Nominal',
      neighbors,
      primaryDriver: res.driver,
    })
  }

  return {
    tick: nextTick,
    replayIndex: idx,
    nodes: Array.from(nodesById.values()).sort((a, b) => a.id - b.id),
    alerts: [...newAlerts.reverse(), ...prev.alerts].slice(0, 60),
    confusion: { tp, tn, fp, fn },
    nodeTraces,
    alertCounter,
  }
}

export function confusionMetrics(c: LiveConfusion) {
  const total = c.tp + c.tn + c.fp + c.fn
  const precision = c.tp + c.fp > 0 ? c.tp / (c.tp + c.fp) : 0
  const recall = c.tp + c.fn > 0 ? c.tp / (c.tp + c.fn) : 0
  const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0
  const accuracy = total > 0 ? (c.tp + c.tn) / total : 0
  return { total, precision, recall, f1, accuracy }
}
