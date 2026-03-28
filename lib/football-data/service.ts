import { eq, inArray } from 'drizzle-orm';
import type { AgentAData, H2HMatchItem, H2HRecord, PlayerCard, TeamProfile } from '@/lib/agents/types';
import { db } from '@/lib/db';
import {
  footballTeams,
  headToHeadSnapshots,
  playerLookupCache,
  playerSnapshots,
  syncJobs,
  teamSnapshots,
} from '@/lib/db/schema';
import { resolveTeamName, TEAM_MAP, TEAMS } from '@/data/teams-list';
import { getFootballSyncConfig } from './config';
import {
  buildSeedHeadToHead,
  buildSeedPlayers,
  buildSeedTeamSnapshot,
} from './seed';
import { mergeAuthoritativeTeamProfile, resolveTeamSyncFacts } from './sources';

const STALE_MS = 1000 * 60 * 60 * 12;
const MIN_SYNC_PLAYER_COUNT = 23;
const MIN_STARTING_PLAYER_COUNT = 11;
const MIN_COMPLETE_H2H_MATCHES = 3;

interface LocalMatchData {
  agentAData: AgentAData;
  dataVersion: string;
  dataSyncedAt: string | null;
  staleTeams: string[];
  staleH2H: boolean;
}

export interface LocalPlayerLookupData {
  playerName: string;
  playerNameCn: string;
  teamName: string;
  position: string;
  status: PlayerCard['status'];
  statusText: string;
  highlight: string;
  summary: string;
  source: string;
  updatedAt: string;
  searchKeywords: string[];
  sources: Array<{ title: string; url?: string }>;
}

export interface CachedPlayerLookupData {
  summary: string;
  sources: Array<{ title: string; url?: string }>;
  queryText: string;
  searchUrl: string;
  source: string;
  updatedAt: string;
}

interface SyncPayload {
  homeTeam: TeamProfile;
  awayTeam: TeamProfile;
  h2h: {
    totalMatches: number;
    homeWins: number;
    draws: number;
    awayWins: number;
    lastFiveResults: string[];
    memorableMatch: string;
    allMatches?: H2HRecord['allMatches'];
  };
}

type PartialTeamProfilePayload = Omit<Partial<TeamProfile>, 'dimensions' | 'keyPlayers' | 'allPlayers'> & {
  dimensions?: Partial<TeamProfile['dimensions']>;
  keyPlayers?: PlayerCard[];
  allPlayers?: PlayerCard[];
};

function nowIso(): string {
  return new Date().toISOString();
}

function requireCanonicalTeamName(teamName: string): string {
  const resolved = resolveTeamName(teamName);
  if (!resolved) {
    throw new Error(`Unknown team: ${teamName}`);
  }
  return resolved;
}

function pairKey(teamA: string, teamB: string): string {
  return [teamA, teamB].sort((a, b) => a.localeCompare(b)).join('__');
}

function normalizeRecentForm(input: string): string {
  const tokens = input.toUpperCase().replace(/[^WDL]/g, '').slice(0, 5);
  return tokens || 'WDDWL';
}

function isStale(value: string | null | undefined): boolean {
  if (!value) return true;
  const ts = new Date(value).getTime();
  return Number.isNaN(ts) || Date.now() - ts > STALE_MS;
}

function isReliableSource(source: string | null | undefined): boolean {
  if (!source) return false;
  return !source.split('+').some((part) => part.startsWith('seed'));
}

function orientHeadToHead(
  homeTeam: string,
  awayTeam: string,
  row: {
    teamA: string;
    teamB: string;
    teamAWins: number;
    draws: number;
    teamBWins: number;
    lastFiveFromTeamA: string;
    memorableMatch: string;
    allMatches?: string | null;
  },
): H2HRecord {
  const baseResults = normalizeRecentForm(row.lastFiveFromTeamA).split('');
  const baseMatches = row.allMatches ? JSON.parse(row.allMatches) as H2HRecord['allMatches'] : [];
  const orientedMatches: H2HRecord['allMatches'] = (baseMatches ?? []).map((match) => {
    if (row.teamA === homeTeam && row.teamB === awayTeam) return match;
    const nextResult: H2HMatchItem['perspectiveResult'] = match.perspectiveResult === 'W'
      ? 'L'
      : match.perspectiveResult === 'L'
        ? 'W'
        : 'D';
    return { ...match, perspectiveResult: nextResult };
  });
  if (row.teamA === homeTeam && row.teamB === awayTeam) {
    return {
      totalMatches: row.teamAWins + row.draws + row.teamBWins,
      homeWins: row.teamAWins,
      draws: row.draws,
      awayWins: row.teamBWins,
      lastFiveResults: baseResults,
      memorableMatch: row.memorableMatch,
      allMatches: orientedMatches,
    };
  }

  const swapped = baseResults.map((result) => {
    if (result === 'W') return 'L';
    if (result === 'L') return 'W';
    return 'D';
  });

  return {
    totalMatches: row.teamAWins + row.draws + row.teamBWins,
    homeWins: row.teamBWins,
    draws: row.draws,
    awayWins: row.teamAWins,
    lastFiveResults: swapped,
    memorableMatch: row.memorableMatch,
    allMatches: orientedMatches,
  };
}

function isCompleteH2HRecord(record: Pick<H2HRecord, 'allMatches' | 'lastFiveResults'>): boolean {
  return (record.allMatches?.length ?? 0) >= MIN_COMPLETE_H2H_MATCHES && (record.lastFiveResults?.length ?? 0) > 0;
}

function buildProfile(snapshot: typeof teamSnapshots.$inferSelect, players: Array<typeof playerSnapshots.$inferSelect>): TeamProfile {
  const reliableTeam = isReliableSource(snapshot.source);
  const mappedPlayers = dedupePlayers(players.map(mapSnapshotPlayer));
  const reliablePlayers = mappedPlayers.filter((player) => player.isReliable);
  const prioritizedPlayers = [...reliablePlayers, ...mappedPlayers.filter((player) => !player.isReliable)];
  const verifiedPlayerCount = reliablePlayers.length;
  const totalPlayerCount = prioritizedPlayers.length;
  const squadCompleteness: TeamProfile['squadCompleteness'] = verifiedPlayerCount >= MIN_SYNC_PLAYER_COUNT
    ? 'full'
    : totalPlayerCount >= MIN_STARTING_PLAYER_COUNT
      ? 'fallback-filled'
      : 'partial';

  return {
    fifaRank: snapshot.fifaRank,
    eloRating: snapshot.eloRating,
    dimensions: {
      attack: snapshot.attack,
      defense: snapshot.defense,
      midfield: snapshot.midfield,
      experience: snapshot.experience,
      form: snapshot.form,
    },
    keyPlayers: prioritizedPlayers.slice(0, 3),
    allPlayers: prioritizedPlayers,
    recentForm: snapshot.recentForm,
    style: snapshot.style,
    source: snapshot.source,
    isReliable: reliableTeam,
    snapshotUpdatedAt: snapshot.updatedAt,
    verifiedPlayerCount,
    totalPlayerCount,
    squadCompleteness,
  };
}

function mapSnapshotPlayer(player: typeof playerSnapshots.$inferSelect): PlayerCard {
  return {
    name: player.name,
    nameCn: player.nameCn,
    position: player.position,
    status: player.status as PlayerCard['status'],
    statusText: player.statusText,
    highlight: player.highlight,
    searchKeywords: [player.name, player.nameCn, `${player.name} recent form national team`],
    source: player.source,
    isReliable: isReliableSource(player.source),
    snapshotUpdatedAt: player.updatedAt,
  };
}

function buildSyncPlayers(teamName: string, players: Array<typeof playerSnapshots.$inferSelect>): PlayerCard[] {
  const existing = players.map(mapSnapshotPlayer);
  if (existing.length >= MIN_SYNC_PLAYER_COUNT) {
    return dedupePlayers(existing);
  }

  const seedSnapshot = buildSeedTeamSnapshot(teamName);
  const backupPlayers = buildSeedPlayers(teamName).map((player): PlayerCard => ({
    ...player,
    searchKeywords: [player.name, player.nameCn, `${player.name} recent form national team`],
    source: seedSnapshot.source,
    isReliable: false,
  }));

  return dedupePlayers([...existing, ...backupPlayers]);
}

function buildSyncProfile(snapshot: typeof teamSnapshots.$inferSelect, players: Array<typeof playerSnapshots.$inferSelect>): TeamProfile {
  const profile = buildProfile(snapshot, players);
  const syncPlayers = buildSyncPlayers(snapshot.teamName, players);
  const reliableCount = syncPlayers.filter((player) => player.isReliable).length;

  return {
    ...profile,
    keyPlayers: syncPlayers.slice(0, 3),
    allPlayers: syncPlayers,
    verifiedPlayerCount: reliableCount,
    totalPlayerCount: syncPlayers.length,
    squadCompleteness: reliableCount >= MIN_SYNC_PLAYER_COUNT
      ? 'full'
      : syncPlayers.length >= MIN_STARTING_PLAYER_COUNT
        ? 'fallback-filled'
        : 'partial',
  };
}

function normalizePlayerToken(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '');
}

function buildLocalPlayerSourceRefs(source: string, teamName: string): Array<{ title: string; url?: string }> {
  const labels = source.split('+').filter(Boolean);
  const refs: Array<{ title: string; url?: string }> = [];

  for (const label of labels) {
    if (label === 'fifa-ranking') {
      refs.push({
        title: 'FIFA 排名快照',
        url: `https://inside.fifa.com/fifa-world-ranking`,
      });
      continue;
    }
    if (label === 'world-football-elo') {
      refs.push({
        title: 'World Football Elo',
        url: 'https://www.eloratings.net',
      });
      continue;
    }
    if (label === 'tavily') {
      refs.push({ title: '搜索补充摘要' });
      continue;
    }
    if (label === 'llm') {
      refs.push({ title: '结构化整理结果' });
      continue;
    }
    if (label.startsWith('seed')) {
      refs.push({ title: `${teamName} 本地球员快照` });
      continue;
    }
    refs.push({ title: `${label} 数据源` });
  }

  return refs;
}

function upsertSeedTeam(teamName: string) {
  const canonicalTeamName = requireCanonicalTeamName(teamName);
  const team = TEAM_MAP.get(canonicalTeamName);
  if (!team) {
    throw new Error(`Unknown team: ${teamName}`);
  }

  const snapshot = buildSeedTeamSnapshot(canonicalTeamName);
  const players = buildSeedPlayers(canonicalTeamName);
  const syncedAt = nowIso();

  db.insert(footballTeams).values({
    name: team.name,
    nameCn: team.nameCn,
    flag: team.flag,
    confederation: team.confederation,
    qualificationStatus: 'candidate',
    source: snapshot.source,
    syncedAt,
  }).onConflictDoUpdate({
    target: footballTeams.name,
    set: {
      nameCn: team.nameCn,
      flag: team.flag,
      confederation: team.confederation,
      qualificationStatus: 'candidate',
      source: snapshot.source,
      syncedAt,
    },
  }).run();

  db.insert(teamSnapshots).values({
    teamName: canonicalTeamName,
    fifaRank: snapshot.fifaRank,
    eloRating: snapshot.eloRating,
    attack: snapshot.attack,
    defense: snapshot.defense,
    midfield: snapshot.midfield,
    experience: snapshot.experience,
    form: snapshot.form,
    recentForm: snapshot.recentForm,
    style: snapshot.style,
    source: snapshot.source,
    updatedAt: syncedAt,
  }).onConflictDoUpdate({
    target: teamSnapshots.teamName,
    set: {
      fifaRank: snapshot.fifaRank,
      eloRating: snapshot.eloRating,
      attack: snapshot.attack,
      defense: snapshot.defense,
      midfield: snapshot.midfield,
      experience: snapshot.experience,
      form: snapshot.form,
      recentForm: snapshot.recentForm,
      style: snapshot.style,
      source: snapshot.source,
      updatedAt: syncedAt,
    },
  }).run();

  db.delete(playerSnapshots).where(eq(playerSnapshots.teamName, canonicalTeamName)).run();
  if (players.length > 0) {
    db.insert(playerSnapshots).values(players.map((player) => ({
      teamName: canonicalTeamName,
      name: player.name,
      nameCn: player.nameCn,
      position: player.position,
      status: player.status,
      statusText: player.statusText,
      highlight: player.highlight,
      source: snapshot.source,
      updatedAt: syncedAt,
    }))).run();
  }
}

function ensureSeedTeamExists(teamName: string) {
  const canonicalTeamName = requireCanonicalTeamName(teamName);
  const snapshot = getTeamSnapshotRecord(canonicalTeamName);
  if (!snapshot) {
    upsertSeedTeam(canonicalTeamName);
  }
}

function upsertSeedHeadToHead(teamA: string, teamB: string) {
  const canonicalTeamA = requireCanonicalTeamName(teamA);
  const canonicalTeamB = requireCanonicalTeamName(teamB);
  const record = buildSeedHeadToHead(canonicalTeamA, canonicalTeamB);
  const updatedAt = nowIso();
  db.insert(headToHeadSnapshots).values({
    pairKey: pairKey(record.teamA, record.teamB),
    teamA: record.teamA,
    teamB: record.teamB,
    teamAWins: record.teamAWins,
    draws: record.draws,
    teamBWins: record.teamBWins,
    lastFiveFromTeamA: record.lastFiveFromTeamA.join(''),
    memorableMatch: record.memorableMatch,
    allMatches: JSON.stringify(record.allMatches),
    source: record.source,
    updatedAt,
  }).onConflictDoUpdate({
    target: headToHeadSnapshots.pairKey,
    set: {
      teamAWins: record.teamAWins,
      draws: record.draws,
      teamBWins: record.teamBWins,
      lastFiveFromTeamA: record.lastFiveFromTeamA.join(''),
      memorableMatch: record.memorableMatch,
      allMatches: JSON.stringify(record.allMatches),
      source: record.source,
      updatedAt,
    },
  }).run();
}

export function ensureFootballSeedData() {
  const countRow = db.select({ count: footballTeams.name }).from(footballTeams).all();
  if (countRow.length > 0) {
    return;
  }

  for (const team of TEAMS) {
    upsertSeedTeam(team.name);
  }
}

function getTeamSnapshotRecord(teamName: string) {
  const canonicalTeamName = requireCanonicalTeamName(teamName);
  let teamRow = db.select().from(teamSnapshots).where(eq(teamSnapshots.teamName, canonicalTeamName)).get();
  if (!teamRow) {
    upsertSeedTeam(canonicalTeamName);
    teamRow = db.select().from(teamSnapshots).where(eq(teamSnapshots.teamName, canonicalTeamName)).get();
  }
  return teamRow ?? null;
}

function getPlayers(teamName: string) {
  const canonicalTeamName = requireCanonicalTeamName(teamName);
  const rows = db.select().from(playerSnapshots).where(eq(playerSnapshots.teamName, canonicalTeamName)).all();
  if (rows.length > 0) {
    return rows;
  }
  upsertSeedTeam(canonicalTeamName);
  return db.select().from(playerSnapshots).where(eq(playerSnapshots.teamName, canonicalTeamName)).all();
}

export function getLocalPlayerLookup(teamName: string, playerName: string): LocalPlayerLookupData | null {
  ensureFootballSeedData();
  const canonicalTeamName = requireCanonicalTeamName(teamName);

  const players = getPlayers(canonicalTeamName);
  const wanted = normalizePlayerToken(playerName);
  const row = players.find((player) => {
    const tokens = [player.name, player.nameCn].map(normalizePlayerToken);
    return tokens.some((token) => token === wanted || token.includes(wanted) || wanted.includes(token));
  });

  if (!row) {
    return null;
  }

  if (!isReliableSource(row.source)) {
    return null;
  }

  const searchKeywords = [row.name, row.nameCn, canonicalTeamName, `${row.name} national team recent form`];
  return {
    playerName: row.name,
    playerNameCn: row.nameCn,
    teamName: canonicalTeamName,
    position: row.position,
    status: row.status as PlayerCard['status'],
    statusText: row.statusText,
    highlight: row.highlight,
    summary: `${row.nameCn}司职${row.position}，当前快照显示：${row.statusText}。核心标签：${row.highlight}。`,
    source: row.source,
    updatedAt: row.updatedAt,
    searchKeywords,
    sources: buildLocalPlayerSourceRefs(row.source, canonicalTeamName),
  };
}

function cacheKeyForPlayer(teamName: string, playerName: string): string {
  return `${requireCanonicalTeamName(teamName)}::${normalizePlayerToken(playerName)}`;
}

export function getCachedPlayerLookup(teamName: string, playerName: string): CachedPlayerLookupData | null {
  const config = getFootballSyncConfig();
  const row = db.select()
    .from(playerLookupCache)
    .where(eq(playerLookupCache.cacheKey, cacheKeyForPlayer(teamName, playerName)))
    .get();

  if (!row) {
    return null;
  }

  const ageMs = Date.now() - new Date(row.updatedAt).getTime();
  const maxAgeMs = config.playerLookupCacheHours * 60 * 60 * 1000;
  if (!Number.isFinite(ageMs) || ageMs > maxAgeMs) {
    db.delete(playerLookupCache).where(eq(playerLookupCache.cacheKey, row.cacheKey)).run();
    return null;
  }

  return {
    summary: row.summary,
    sources: JSON.parse(row.sourcesJson) as Array<{ title: string; url?: string }>,
    queryText: row.queryText,
    searchUrl: row.searchUrl,
    source: row.source,
    updatedAt: row.updatedAt,
  };
}

export function saveCachedPlayerLookup(
  teamName: string,
  playerName: string,
  payload: CachedPlayerLookupData,
) {
  const canonicalTeamName = requireCanonicalTeamName(teamName);
  db.insert(playerLookupCache).values({
    cacheKey: cacheKeyForPlayer(canonicalTeamName, playerName),
    teamName: canonicalTeamName,
    playerName,
    summary: payload.summary,
    sourcesJson: JSON.stringify(payload.sources),
    queryText: payload.queryText,
    searchUrl: payload.searchUrl,
    source: payload.source,
    updatedAt: payload.updatedAt,
  }).onConflictDoUpdate({
    target: playerLookupCache.cacheKey,
    set: {
      summary: payload.summary,
      sourcesJson: JSON.stringify(payload.sources),
      queryText: payload.queryText,
      searchUrl: payload.searchUrl,
      source: payload.source,
      updatedAt: payload.updatedAt,
    },
  }).run();
}

export function invalidatePlayerLookupCache(teamNames: string[]) {
  const unique = [...new Set(teamNames)].filter(Boolean);
  if (unique.length === 0) {
    return;
  }

  db.delete(playerLookupCache).where(inArray(playerLookupCache.teamName, unique)).run();
}

function getHeadToHeadRecord(homeTeam: string, awayTeam: string) {
  const canonicalHomeTeam = requireCanonicalTeamName(homeTeam);
  const canonicalAwayTeam = requireCanonicalTeamName(awayTeam);
  const key = pairKey(canonicalHomeTeam, canonicalAwayTeam);
  let row = db.select().from(headToHeadSnapshots).where(eq(headToHeadSnapshots.pairKey, key)).get();
  if (!row) {
    upsertSeedHeadToHead(canonicalHomeTeam, canonicalAwayTeam);
    row = db.select().from(headToHeadSnapshots).where(eq(headToHeadSnapshots.pairKey, key)).get();
  }
  return row ?? null;
}

export function getLocalMatchData(homeTeam: string, awayTeam: string): LocalMatchData {
  ensureFootballSeedData();
  const canonicalHomeTeam = requireCanonicalTeamName(homeTeam);
  const canonicalAwayTeam = requireCanonicalTeamName(awayTeam);

  const homeSnapshot = getTeamSnapshotRecord(canonicalHomeTeam);
  const awaySnapshot = getTeamSnapshotRecord(canonicalAwayTeam);
  const h2hSnapshot = getHeadToHeadRecord(canonicalHomeTeam, canonicalAwayTeam);

  if (!homeSnapshot || !awaySnapshot || !h2hSnapshot) {
    throw new Error('无法加载本地比赛数据');
  }

  const homePlayers = getPlayers(canonicalHomeTeam);
  const awayPlayers = getPlayers(canonicalAwayTeam);
  const staleTeams = [homeSnapshot, awaySnapshot]
    .filter((row) => isStale(row.updatedAt))
    .map((row) => row.teamName);
  const staleH2H = isStale(h2hSnapshot.updatedAt);
  const reliableHome = isReliableSource(homeSnapshot.source);
  const reliableAway = isReliableSource(awaySnapshot.source);
  const reliableH2H = isReliableSource(h2hSnapshot.source);
  const latestSync = [homeSnapshot.updatedAt, awaySnapshot.updatedAt, h2hSnapshot.updatedAt]
    .filter(Boolean)
    .sort()
    .at(-1) ?? null;

  const h2h = orientHeadToHead(canonicalHomeTeam, canonicalAwayTeam, h2hSnapshot);
  h2h.source = h2hSnapshot.source;
  h2h.isReliable = reliableH2H;
  h2h.snapshotUpdatedAt = h2hSnapshot.updatedAt;
  h2h.isComplete = reliableH2H && isCompleteH2HRecord(h2h);

  const hasReliableData = reliableHome || reliableAway || reliableH2H;
  const availabilityNote = hasReliableData
    ? undefined
    : '当前对阵尚未同步到可靠快照，页面详细数据会以“待同步”展示。';

  return {
    agentAData: {
      homeTeam: buildProfile(homeSnapshot, homePlayers),
      awayTeam: buildProfile(awaySnapshot, awayPlayers),
      h2h,
      verdict: hasReliableData
        ? `本次判断优先采用本地快照，最近同步 ${latestSync ?? '未知'}。${staleTeams.length > 0 || staleH2H ? '部分字段建议尽快刷新。' : '当前可直接用于快速预测。'}`
        : '当前只有基础库占位信息，详细球队、球员和交锋数据待同步后展示。',
      availabilityNote,
      hasReliableData,
    },
    dataVersion: [homeSnapshot.source, awaySnapshot.source, h2hSnapshot.source].join('+'),
    dataSyncedAt: latestSync,
    staleTeams,
    staleH2H,
  };
}

export async function ensureReliableHeadToHead(homeTeam: string, awayTeam: string) {
  const canonicalHomeTeam = requireCanonicalTeamName(homeTeam);
  const canonicalAwayTeam = requireCanonicalTeamName(awayTeam);
  const local = getLocalMatchData(canonicalHomeTeam, canonicalAwayTeam);
  if (local.agentAData.h2h.isReliable && local.agentAData.h2h.isComplete) {
    return {
      h2h: local.agentAData.h2h,
      dataVersion: local.dataVersion,
      dataSyncedAt: local.dataSyncedAt,
      refreshed: false,
    };
  }

  const refreshed = await syncMatchData(canonicalHomeTeam, canonicalAwayTeam);
  return {
    h2h: refreshed.agentAData.h2h,
    dataVersion: refreshed.dataVersion,
    dataSyncedAt: refreshed.dataSyncedAt,
    refreshed: true,
  };
}

function saveTeamProfile(
  teamName: string,
  payload: TeamProfile,
  source: string,
  updatedAt: string,
  options?: { replacePlayers?: boolean },
) {
  const base = TEAM_MAP.get(teamName);
  if (!base) return;

  db.insert(footballTeams).values({
    name: teamName,
    nameCn: base.nameCn,
    flag: base.flag,
    confederation: base.confederation,
    qualificationStatus: 'candidate',
    source,
    syncedAt: updatedAt,
  }).onConflictDoUpdate({
    target: footballTeams.name,
    set: {
      nameCn: base.nameCn,
      flag: base.flag,
      confederation: base.confederation,
      qualificationStatus: 'candidate',
      source,
      syncedAt: updatedAt,
    },
  }).run();

  db.insert(teamSnapshots).values({
    teamName,
    fifaRank: payload.fifaRank,
    eloRating: payload.eloRating,
    attack: payload.dimensions.attack,
    defense: payload.dimensions.defense,
    midfield: payload.dimensions.midfield,
    experience: payload.dimensions.experience,
    form: payload.dimensions.form,
    recentForm: payload.recentForm,
    style: payload.style,
    source,
    updatedAt,
  }).onConflictDoUpdate({
    target: teamSnapshots.teamName,
    set: {
      fifaRank: payload.fifaRank,
      eloRating: payload.eloRating,
      attack: payload.dimensions.attack,
      defense: payload.dimensions.defense,
      midfield: payload.dimensions.midfield,
      experience: payload.dimensions.experience,
      form: payload.dimensions.form,
      recentForm: payload.recentForm,
      style: payload.style,
      source,
      updatedAt,
    },
  }).run();

  const playersToPersist = payload.allPlayers && payload.allPlayers.length > 0
    ? payload.allPlayers
    : payload.keyPlayers;

  if (options?.replacePlayers !== false) {
    db.delete(playerSnapshots).where(eq(playerSnapshots.teamName, teamName)).run();
    invalidatePlayerLookupCache([teamName]);
  }
  if (options?.replacePlayers !== false && playersToPersist.length > 0) {
    db.insert(playerSnapshots).values(playersToPersist.map((player) => ({
      teamName,
      name: player.name,
      nameCn: player.nameCn,
      position: player.position,
      status: player.status,
      statusText: player.statusText,
      highlight: player.highlight,
      source: player.source ?? source,
      updatedAt: player.snapshotUpdatedAt ?? updatedAt,
    }))).run();
  }
}

function writeSyncJob(
  jobKey: string,
  scope: string,
  status: string,
  errorMessage?: string,
  details?: Record<string, unknown>,
) {
  db.insert(syncJobs).values({
    jobKey,
    scope,
    status,
    errorMessage: errorMessage ?? null,
    detailsJson: details ? JSON.stringify(details) : null,
    updatedAt: nowIso(),
  }).onConflictDoUpdate({
    target: syncJobs.jobKey,
    set: {
      scope,
      status,
      errorMessage: errorMessage ?? null,
      detailsJson: details ? JSON.stringify(details) : null,
      updatedAt: nowIso(),
    },
  }).run();
}

function parseSyncOutput(text: string): SyncPayload {
  const cleaned = text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
  return JSON.parse(cleaned);
}

async function tavilySearch(query: string): Promise<string> {
  const apiKey = process.env.TAVILY_API_KEY;
  if (!apiKey) return '';

  const res = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: apiKey,
      query,
      search_depth: 'basic',
      max_results: 5,
      include_answer: true,
    }),
  });

  if (!res.ok) {
    throw new Error(`Tavily search failed: ${res.status}`);
  }

  const data = await res.json();
  const answer = typeof data.answer === 'string' ? data.answer : '';
  const snippets = Array.isArray(data.results)
    ? data.results.slice(0, 4).map((item: { title?: string; content?: string }) => `${item.title ?? '无标题'}: ${(item.content ?? '').slice(0, 260)}`).join('\n')
    : '';

  return [answer, snippets].filter(Boolean).join('\n');
}

function dedupePlayers(players: PlayerCard[] | undefined): PlayerCard[] {
  const deduped: PlayerCard[] = [];
  const seenNames = new Set<string>();
  const seenChineseNames = new Set<string>();

  for (const player of players ?? []) {
    const normalizedName = normalizePlayerToken(player.name);
    const normalizedChineseName = normalizePlayerToken(player.nameCn);
    if (!normalizedName || !normalizedChineseName) {
      continue;
    }
    if (seenNames.has(normalizedName) || seenChineseNames.has(normalizedChineseName)) {
      continue;
    }
    seenNames.add(normalizedName);
    seenChineseNames.add(normalizedChineseName);
    deduped.push(player);
  }

  return deduped;
}

function sanitizeSupplementProfile(base: TeamProfile, parsed: PartialTeamProfilePayload): TeamProfile {
  const allPlayers = dedupePlayers(parsed.allPlayers);
  const keyPlayers = dedupePlayers(parsed.keyPlayers).slice(0, 3);
  const fallbackPlayers = base.allPlayers ?? base.keyPlayers;
  const mergedPlayers = allPlayers.length >= MIN_SYNC_PLAYER_COUNT
    ? allPlayers
    : dedupePlayers([...allPlayers, ...fallbackPlayers]);
  const reliableCount = mergedPlayers.filter((player) => player.isReliable).length;

  return {
    fifaRank: base.fifaRank,
    eloRating: base.eloRating,
    dimensions: {
      attack: parsed.dimensions?.attack ?? base.dimensions.attack,
      defense: parsed.dimensions?.defense ?? base.dimensions.defense,
      midfield: parsed.dimensions?.midfield ?? base.dimensions.midfield,
      experience: parsed.dimensions?.experience ?? base.dimensions.experience,
      form: parsed.dimensions?.form ?? base.dimensions.form,
    },
    keyPlayers: keyPlayers.length > 0 ? keyPlayers : mergedPlayers.slice(0, 3),
    allPlayers: mergedPlayers,
    recentForm: parsed.recentForm && parsed.recentForm.trim() ? parsed.recentForm : base.recentForm,
    style: parsed.style && parsed.style.trim() ? parsed.style : base.style,
    source: base.source,
    isReliable: true,
    snapshotUpdatedAt: base.snapshotUpdatedAt,
    verifiedPlayerCount: reliableCount,
    totalPlayerCount: mergedPlayers.length,
    squadCompleteness: reliableCount >= MIN_SYNC_PLAYER_COUNT
      ? 'full'
      : mergedPlayers.length >= MIN_STARTING_PLAYER_COUNT
        ? 'fallback-filled'
        : 'partial',
  };
}

function sanitizeH2HPayload(
  homeTeam: string,
  awayTeam: string,
  parsed: SyncPayload['h2h'],
): SyncPayload['h2h'] {
  const existing = getLocalMatchData(homeTeam, awayTeam).agentAData.h2h;
  const allMatches = (parsed.allMatches ?? []).filter((match) => match.date && match.homeTeam && match.awayTeam && match.score);
  const lastFiveResults = (parsed.lastFiveResults ?? []).filter((result) => ['W', 'D', 'L'].includes(result));

  if (allMatches.length >= MIN_COMPLETE_H2H_MATCHES && lastFiveResults.length > 0) {
    return {
      ...parsed,
      allMatches,
      lastFiveResults,
      memorableMatch: parsed.memorableMatch?.trim() || existing.memorableMatch,
    };
  }

  return {
    totalMatches: parsed.totalMatches || existing.totalMatches,
    homeWins: parsed.homeWins ?? existing.homeWins,
    draws: parsed.draws ?? existing.draws,
    awayWins: parsed.awayWins ?? existing.awayWins,
    lastFiveResults: lastFiveResults.length > 0 ? lastFiveResults : existing.lastFiveResults,
    memorableMatch: parsed.memorableMatch?.trim() || existing.memorableMatch,
    allMatches: allMatches.length > 0 ? allMatches : existing.allMatches,
  };
}

async function enrichWithAuthoritativeSources(
  teamName: string,
  profile: TeamProfile,
): Promise<{ profile: TeamProfile; source: string }> {
  const facts = await resolveTeamSyncFacts(teamName).catch(() => ({}));
  const merged = mergeAuthoritativeTeamProfile(profile, facts);

  return {
    profile: merged.profile,
    source: merged.sources.length > 0 ? merged.sources.join('+') : 'seed',
  };
}

async function enrichSingleTeamWithSupplement(
  teamName: string,
  profile: TeamProfile,
  authoritativeSource: string,
): Promise<{ profile: TeamProfile; source: string } | null> {
  const config = getFootballSyncConfig();
  if (!config.enableTavilySupplement || config.sourcePolicy === 'seed-only') {
    return null;
  }

  const searchText = await tavilySearch(`${teamName} national team squad key players recent form injuries tactical style`).catch(() => '');
  if (!searchText) {
    return null;
  }

  const { generateText } = await import('ai');
  const { model } = await import('@/lib/ai/provider');

  const result = await generateText({
    model,
    system: `你是足球数据整理器。请把单支国家队搜索结果转换成严格 JSON，不要输出额外文字。
{
  "fifaRank": number,
  "eloRating": number,
  "dimensions": { "attack": number, "defense": number, "midfield": number, "experience": number, "form": number },
  "keyPlayers": [{ "name": string, "nameCn": string, "position": string, "status": "fire|normal|injured|doubt", "statusText": string, "highlight": string }],
  "allPlayers": [{ "name": string, "nameCn": string, "position": string, "status": "fire|normal|injured|doubt", "statusText": string, "highlight": string }],
  "recentForm": string,
  "style": string
}`,
    prompt: `球队：${teamName}

已有权威字段：
${JSON.stringify({
  fifaRank: profile.fifaRank,
  eloRating: profile.eloRating,
  dimensions: profile.dimensions,
  recentForm: profile.recentForm,
  style: profile.style,
})}

搜索结果：
${searchText}`,
  });

  const cleaned = result.text.replace(/```json?\n?/g, '').replace(/```/g, '').trim();
  const parsed = JSON.parse(cleaned) as PartialTeamProfilePayload;

  return {
    profile: sanitizeSupplementProfile(profile, parsed),
    source: `${authoritativeSource}+tavily+llm`,
  };
}

function saveHeadToHead(
  homeTeam: string,
  awayTeam: string,
  h2h: SyncPayload['h2h'],
  source: string,
  updatedAt: string,
) {
  const ordered = [homeTeam, awayTeam].sort((a, b) => a.localeCompare(b));
  const isHomeFirst = ordered[0] === homeTeam;
  const normalizedLastFive = normalizeRecentForm(h2h.lastFiveResults.join('')).split('');

  db.insert(headToHeadSnapshots).values({
    pairKey: pairKey(homeTeam, awayTeam),
    teamA: ordered[0],
    teamB: ordered[1],
    teamAWins: isHomeFirst ? h2h.homeWins : h2h.awayWins,
    draws: h2h.draws,
    teamBWins: isHomeFirst ? h2h.awayWins : h2h.homeWins,
    lastFiveFromTeamA: (isHomeFirst ? normalizedLastFive : normalizedLastFive.map((result) => result === 'W' ? 'L' : result === 'L' ? 'W' : 'D')).join(''),
    memorableMatch: h2h.memorableMatch,
    allMatches: JSON.stringify(h2h.allMatches ?? []),
    source,
    updatedAt,
  }).onConflictDoUpdate({
    target: headToHeadSnapshots.pairKey,
    set: {
      teamAWins: isHomeFirst ? h2h.homeWins : h2h.awayWins,
      draws: h2h.draws,
      teamBWins: isHomeFirst ? h2h.awayWins : h2h.homeWins,
      lastFiveFromTeamA: (isHomeFirst ? normalizedLastFive : normalizedLastFive.map((result) => result === 'W' ? 'L' : result === 'L' ? 'W' : 'D')).join(''),
      memorableMatch: h2h.memorableMatch,
      allMatches: JSON.stringify(h2h.allMatches ?? []),
      source,
      updatedAt,
    },
  }).run();
}

export async function syncMatchData(homeTeam: string, awayTeam: string) {
  const canonicalHomeTeam = requireCanonicalTeamName(homeTeam);
  const canonicalAwayTeam = requireCanonicalTeamName(awayTeam);
  ensureFootballSeedData();
  const config = getFootballSyncConfig();
  const local = getLocalMatchData(canonicalHomeTeam, canonicalAwayTeam);

  const jobKey = `match:${pairKey(canonicalHomeTeam, canonicalAwayTeam)}`;
  writeSyncJob(jobKey, 'match', 'running', undefined, {
    homeTeam: canonicalHomeTeam,
    awayTeam: canonicalAwayTeam,
    sourcePolicy: config.sourcePolicy,
    rankingSource: config.rankingSource,
    eloSource: config.eloSource,
    tavilySupplement: config.enableTavilySupplement,
  });

  try {
    const [homeResolved, awayResolved] = await Promise.all([
      enrichWithAuthoritativeSources(canonicalHomeTeam, local.agentAData.homeTeam),
      enrichWithAuthoritativeSources(canonicalAwayTeam, local.agentAData.awayTeam),
    ]);
    const updatedAt = nowIso();

    saveTeamProfile(canonicalHomeTeam, homeResolved.profile, homeResolved.source, updatedAt);
    saveTeamProfile(canonicalAwayTeam, awayResolved.profile, awayResolved.source, updatedAt);

    if (!config.enableTavilySupplement || config.sourcePolicy === 'seed-only') {
      writeSyncJob(jobKey, 'match', 'success', undefined, {
        homeTeam: canonicalHomeTeam,
        awayTeam: canonicalAwayTeam,
        sources: [homeResolved.source, awayResolved.source],
        tavilySupplement: false,
      });
      return getLocalMatchData(canonicalHomeTeam, canonicalAwayTeam);
    }

    const { generateText } = await import('ai');
    const { model } = await import('@/lib/ai/provider');

    const [teamSearch, h2hSearch] = await Promise.all([
      tavilySearch(`${canonicalHomeTeam} ${canonicalAwayTeam} national team squad recent form key players injuries`),
      tavilySearch(`${canonicalHomeTeam} vs ${canonicalAwayTeam} head to head football national team`),
    ]);

    const result = await generateText({
      model,
      system: `你是足球数据整理器。请把搜索结果转换成严格 JSON，不要输出额外文字。
{
  "homeTeam": {
    "fifaRank": number,
    "eloRating": number,
      "dimensions": { "attack": number, "defense": number, "midfield": number, "experience": number, "form": number },
    "keyPlayers": [{ "name": string, "nameCn": string, "position": string, "status": "fire|normal|injured|doubt", "statusText": string, "highlight": string }],
    "allPlayers": [{ "name": string, "nameCn": string, "position": string, "status": "fire|normal|injured|doubt", "statusText": string, "highlight": string }],
    "recentForm": string,
    "style": string
  },
  "awayTeam": { "fifaRank": number, "eloRating": number, "dimensions": { "attack": number, "defense": number, "midfield": number, "experience": number, "form": number }, "keyPlayers": [{ "name": string, "nameCn": string, "position": string, "status": "fire|normal|injured|doubt", "statusText": string, "highlight": string }], "allPlayers": [{ "name": string, "nameCn": string, "position": string, "status": "fire|normal|injured|doubt", "statusText": string, "highlight": string }], "recentForm": string, "style": string },
  "h2h": {
    "totalMatches": number,
    "homeWins": number,
    "draws": number,
    "awayWins": number,
    "lastFiveResults": [string],
    "memorableMatch": string,
    "allMatches": [{
      "date": string,
      "competition": string,
      "homeTeam": string,
      "awayTeam": string,
      "score": string,
      "perspectiveResult": "W|D|L",
      "note": string
    }]
  }
}`,
      prompt: `主队 ${canonicalHomeTeam}，客队 ${canonicalAwayTeam}。

球队与球员搜索结果：
${teamSearch}

交锋搜索结果：
${h2hSearch}

请尽量给出最近 5-8 场可确认的历次交锋结果，allMatches 不能为空数组；如果搜索结果里只能确认部分场次，也输出能确认的那些场次。`,
    });

    const parsed = parseSyncOutput(result.text);

    const teamsToSave = [
      { teamName: canonicalHomeTeam, payload: parsed.homeTeam },
      { teamName: canonicalAwayTeam, payload: parsed.awayTeam },
    ];

    for (const item of teamsToSave) {
      const authoritative = item.teamName === canonicalHomeTeam ? homeResolved : awayResolved;
      const mergedProfile = sanitizeSupplementProfile(authoritative.profile, item.payload);
      saveTeamProfile(item.teamName, {
        ...mergedProfile,
        fifaRank: authoritative.profile.fifaRank,
        eloRating: authoritative.profile.eloRating,
      }, `${authoritative.source}+tavily+llm`, updatedAt);
    }

    saveHeadToHead(canonicalHomeTeam, canonicalAwayTeam, sanitizeH2HPayload(canonicalHomeTeam, canonicalAwayTeam, parsed.h2h), 'tavily+llm', updatedAt);

    writeSyncJob(jobKey, 'match', 'success', undefined, {
      homeTeam: canonicalHomeTeam,
      awayTeam: canonicalAwayTeam,
      sources: [`${homeResolved.source}+tavily+llm`, `${awayResolved.source}+tavily+llm`, 'tavily+llm'],
      tavilySupplement: true,
    });
    return getLocalMatchData(canonicalHomeTeam, canonicalAwayTeam);
  } catch (error) {
    const message = error instanceof Error ? error.message : '未知同步错误';
    writeSyncJob(jobKey, 'match', 'failed', message, {
      homeTeam: canonicalHomeTeam,
      awayTeam: canonicalAwayTeam,
    });
    throw error;
  }
}

export async function syncTeamsData(teamNames: string[]) {
  const config = getFootballSyncConfig();
  const unique = [...new Set(teamNames.map((teamName) => resolveTeamName(teamName)).filter((teamName): teamName is string => Boolean(teamName)))];
  if (unique.length === 0) {
    return { synced: 0 };
  }

  for (const teamName of unique) {
    ensureSeedTeamExists(teamName);
    if (config.sourcePolicy !== 'seed-only') {
      const snapshot = getTeamSnapshotRecord(teamName);
      if (!snapshot) continue;
      const currentPlayers = getPlayers(teamName);
      const profile = buildSyncProfile(snapshot, currentPlayers);
      const accurate = await enrichWithAuthoritativeSources(teamName, profile).catch(() => null);
      if (accurate) {
        const supplemented = await enrichSingleTeamWithSupplement(teamName, accurate.profile, accurate.source).catch(() => null);
        saveTeamProfile(
          teamName,
          supplemented?.profile ?? accurate.profile,
          supplemented?.source ?? accurate.source,
          nowIso(),
          { replacePlayers: Boolean(supplemented) || (accurate.profile.allPlayers?.length ?? 0) > currentPlayers.length },
        );
      }
    }
  }

  return { synced: unique.length };
}

function getJobUpdatedAt(jobKey: string): string | null {
  const row = db.select().from(syncJobs).where(eq(syncJobs.jobKey, jobKey)).get();
  return row?.updatedAt ?? null;
}

function shouldRunScheduledSync(): boolean {
  const config = getFootballSyncConfig();
  if (config.scheduleMode !== 'interval') return false;
  const lastRun = getJobUpdatedAt('schedule:default');
  if (!lastRun) return true;
  const deltaMs = Date.now() - new Date(lastRun).getTime();
  return deltaMs >= config.intervalMinutes * 60 * 1000;
}

export async function runScheduledSync(force: boolean = false) {
  const config = getFootballSyncConfig();
  if (!force && !shouldRunScheduledSync()) {
    return { executed: false, reason: 'not-due', teams: 0, matches: 0 };
  }

  writeSyncJob('schedule:default', 'schedule', 'running', undefined, {
    targetTeams: config.targetTeams,
    targetMatches: config.targetMatches,
    force,
  });

  try {
    let teams = 0;
    let matches = 0;

    if (config.targetTeams.length > 0) {
      const result = await syncTeamsData(config.targetTeams);
      teams = result.synced;
    }

    for (const target of config.targetMatches) {
      await syncMatchData(target.homeTeam, target.awayTeam);
      matches += 1;
    }

    writeSyncJob('schedule:default', 'schedule', 'success', undefined, {
      teams,
      matches,
      targetTeams: config.targetTeams,
      targetMatches: config.targetMatches,
      force,
    });
    return { executed: true, reason: force ? 'forced' : 'due', teams, matches };
  } catch (error) {
    const message = error instanceof Error ? error.message : '计划同步失败';
    writeSyncJob('schedule:default', 'schedule', 'failed', message, {
      targetTeams: config.targetTeams,
      targetMatches: config.targetMatches,
      force,
    });
    throw error;
  }
}

export function getSyncRuntimeConfig() {
  return getFootballSyncConfig();
}

export function listSyncStatuses(teamNames: string[]) {
  if (teamNames.length === 0) {
    return [];
  }

  return db.select({
    teamName: teamSnapshots.teamName,
    source: teamSnapshots.source,
    updatedAt: teamSnapshots.updatedAt,
  }).from(teamSnapshots).where(inArray(teamSnapshots.teamName, teamNames)).all();
}
