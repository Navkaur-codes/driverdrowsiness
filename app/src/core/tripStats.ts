// Trip statistics: turns a recording (logger.ts) into the numbers shown in the Trip Report.
// Pure function — no memory, easy to test and explain.
import { CONFIG } from './config'
import type { RiskFactor, RiskLevel } from './signals'
import { COUNTED_EVENT_TYPES, type CountedEventType, type TripSummary } from './trip'
import type { TripRecording } from './logger'

const LEVELS: RiskLevel[] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']
const round1 = (value: number) => Math.round(value * 10) / 10

export function summarizeTrip({ events, totals }: TripRecording): TripSummary {
  // 1) How many of each event (an event still going at the end also counts)
  const counts = Object.fromEntries(COUNTED_EVENT_TYPES.map((type) => [type, 0])) as Record<CountedEventType, number>
  for (const event of events) if (event.type !== 'warning') counts[event.type]++

  // 2) Time-weighted average risk, and % of time at each level
  const countedSeconds = LEVELS.reduce((sum, level) => sum + totals.levelSeconds[level], 0)
  const averageRisk = countedSeconds > 0 ? totals.riskScoreSeconds / countedSeconds : 0
  const levelPercent = Object.fromEntries(
    LEVELS.map((level) => [level, countedSeconds > 0 ? round1((totals.levelSeconds[level] / countedSeconds) * 100) : 0]),
  ) as Record<RiskLevel, number>

  // 3) Most significant risk factor = the one that added the most risk over the whole trip
  //    (risk points x seconds). None if the trip had no risk at all.
  let mostSignificantFactor: RiskFactor | null = null
  for (const [factor, pointSeconds] of Object.entries(totals.riskPointSeconds) as [RiskFactor, number][]) {
    if (pointSeconds > 0 && (mostSignificantFactor === null || pointSeconds > totals.riskPointSeconds[mostSignificantFactor])) {
      mostSignificantFactor = factor
    }
  }

  // 4) Safety score = 100 - average risk - event penalties, kept between 0 and 100
  const eventPenalty = COUNTED_EVENT_TYPES.reduce((sum, type) => sum + CONFIG.SAFETY_PENALTIES[type] * counts[type], 0)
  const safetyScore = Math.round(Math.min(100, Math.max(0, 100 - averageRisk - eventPenalty)))

  return {
    durationSeconds: totals.durationSeconds,
    distanceKm: totals.distanceKm,
    avgSpeedKmh: totals.avgSpeedKmh,
    maxSpeedKmh: totals.maxSpeedKmh,
    totalOverspeedSeconds: totals.totalOverspeedSeconds,
    counts,
    warningsGiven: totals.warningsGiven,
    attentionScore: totals.attentionScore,
    averageRisk: round1(averageRisk),
    levelPercent,
    mostSignificantFactor,
    eventPenalty,
    safetyScore,
  }
}
