const DEFAULT_INTERVAL_MINUTES = 720;
const DEFAULT_PLAYER_LOOKUP_CACHE_HOURS = 12;

export type SyncSourcePolicy = 'seed-only' | 'authoritative-first' | 'hybrid';
export type SyncScheduleMode = 'manual' | 'interval';
export type RankingSource = 'fifa' | 'seed';
export type EloSource = 'world-football-elo' | 'seed';
export type PlayerLookupSource = 'local-db' | 'hybrid' | 'tavily';

export interface SyncMatchTarget {
  homeTeam: string;
  awayTeam: string;
}

export interface FootballSyncConfig {
  sourcePolicy: SyncSourcePolicy;
  scheduleMode: SyncScheduleMode;
  intervalMinutes: number;
  targetTeams: string[];
  targetMatches: SyncMatchTarget[];
  enableFifaRanking: boolean;
  enableTavilySupplement: boolean;
  rankingSource: RankingSource;
  eloSource: EloSource;
  playerLookupSource: PlayerLookupSource;
  playerLookupCacheHours: number;
  syncSecret: string;
}

function splitCsv(value: string | undefined): string[] {
  return (value ?? '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseMatches(value: string | undefined): SyncMatchTarget[] {
  return (value ?? '')
    .split(';')
    .map((item) => item.trim())
    .filter(Boolean)
    .map((item) => {
      const [homeTeam, awayTeam] = item.split(':').map((valuePart) => valuePart.trim());
      if (!homeTeam || !awayTeam) return null;
      return { homeTeam, awayTeam };
    })
    .filter((item): item is SyncMatchTarget => Boolean(item));
}

function parseNumber(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }
  return parsed;
}

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (!value) return fallback;
  return ['1', 'true', 'yes', 'on'].includes(value.toLowerCase());
}

export function getFootballSyncConfig(): FootballSyncConfig {
  const sourcePolicy = (process.env.DATA_SYNC_SOURCE_POLICY || 'authoritative-first') as SyncSourcePolicy;
  const scheduleMode = (process.env.DATA_SYNC_SCHEDULE_MODE || 'manual') as SyncScheduleMode;
  const rankingSource = (process.env.DATA_SYNC_RANKING_SOURCE || 'fifa') as RankingSource;
  const eloSource = (process.env.DATA_SYNC_ELO_SOURCE || 'world-football-elo') as EloSource;
  const playerLookupSource = (process.env.DATA_SYNC_PLAYER_LOOKUP_SOURCE || 'hybrid') as PlayerLookupSource;

  return {
    sourcePolicy,
    scheduleMode,
    intervalMinutes: parseNumber(process.env.DATA_SYNC_INTERVAL_MINUTES, DEFAULT_INTERVAL_MINUTES),
    targetTeams: splitCsv(process.env.DATA_SYNC_TARGET_TEAMS),
    targetMatches: parseMatches(process.env.DATA_SYNC_TARGET_MATCHES),
    enableFifaRanking: parseBool(process.env.DATA_SYNC_ENABLE_FIFA_RANKING, true),
    enableTavilySupplement: parseBool(process.env.DATA_SYNC_ENABLE_TAVILY_SUPPLEMENT, sourcePolicy !== 'seed-only'),
    rankingSource,
    eloSource,
    playerLookupSource,
    playerLookupCacheHours: parseNumber(process.env.DATA_SYNC_PLAYER_LOOKUP_CACHE_HOURS, DEFAULT_PLAYER_LOOKUP_CACHE_HOURS),
    syncSecret: process.env.SYNC_SECRET ?? '',
  };
}
