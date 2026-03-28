'use client';

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { AgentAData, H2HMatchItem, H2HRecord, PlayerCard, TeamProfile } from '@/lib/agents/types';

interface Props {
  data: AgentAData;
  homeTeamName: string;
  awayTeamName: string;
  homeFlag: string;
  awayFlag: string;
}

interface PlayerLookupState {
  open: boolean;
  loading: boolean;
  player: PlayerCard | null;
  teamName: string;
  summary: string;
  sources: Array<{ title: string; url?: string }>;
  searchUrl: string;
  queryText?: string;
  dataSource?: string;
  snapshotUpdatedAt?: string;
}

interface H2HSyncState {
  loading: boolean;
  message: string;
  status: 'idle' | 'syncing' | 'success' | 'error';
}

const DIM_LABELS: Record<string, string> = {
  attack: '攻击',
  defense: '防守',
  midfield: '中场',
  experience: '经验',
  form: '状态',
};

const STATUS_CONFIG: Record<PlayerCard['status'], { bg: string; text: string; label: string }> = {
  fire: { bg: 'bg-orange-500/20 border-orange-500/40', text: 'text-orange-400', label: '🔥 火热' },
  normal: { bg: 'bg-green-500/20 border-green-500/40', text: 'text-green-400', label: '✅ 正常' },
  injured: { bg: 'bg-red-500/20 border-red-500/40', text: 'text-red-400', label: '🩹 受伤' },
  doubt: { bg: 'bg-yellow-500/20 border-yellow-500/40', text: 'text-yellow-400', label: '❓ 存疑' },
};

function RadarChart({ home, away }: { home: TeamProfile['dimensions']; away: TeamProfile['dimensions'] }) {
  const dims = Object.keys(DIM_LABELS) as (keyof typeof DIM_LABELS)[];
  const size = 140;
  const center = size / 2;
  const radius = 55;
  const angleStep = (2 * Math.PI) / dims.length;

  function getPoints(values: TeamProfile['dimensions'], r: number = radius) {
    return dims.map((key, i) => {
      const angle = i * angleStep - Math.PI / 2;
      const val = (values[key as keyof TeamProfile['dimensions']] || 50) / 100;
      return {
        x: center + r * val * Math.cos(angle),
        y: center + r * val * Math.sin(angle),
      };
    });
  }

  const homePoints = getPoints(home);
  const awayPoints = getPoints(away);
  const gridLevels = [0.25, 0.5, 0.75, 1];

  return (
    <div className="flex flex-col items-center">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        {gridLevels.map((level) => {
          const pts = dims.map((_, i) => {
            const angle = i * angleStep - Math.PI / 2;
            return `${center + radius * level * Math.cos(angle)},${center + radius * level * Math.sin(angle)}`;
          });
          return <polygon key={level} points={pts.join(' ')} fill="none" stroke="#333" strokeWidth="0.5" />;
        })}
        {dims.map((_, i) => {
          const angle = i * angleStep - Math.PI / 2;
          return <line key={i} x1={center} y1={center} x2={center + radius * Math.cos(angle)} y2={center + radius * Math.sin(angle)} stroke="#333" strokeWidth="0.5" />;
        })}
        <polygon points={homePoints.map((p) => `${p.x},${p.y}`).join(' ')} fill="rgba(59, 130, 246, 0.25)" stroke="#3b82f6" strokeWidth="1.5" />
        <polygon points={awayPoints.map((p) => `${p.x},${p.y}`).join(' ')} fill="rgba(239, 68, 68, 0.2)" stroke="#ef4444" strokeWidth="1.5" />
        {dims.map((key, i) => {
          const angle = i * angleStep - Math.PI / 2;
          const labelR = radius + 14;
          const x = center + labelR * Math.cos(angle);
          const y = center + labelR * Math.sin(angle);
          return (
            <text key={key} x={x} y={y} textAnchor="middle" dominantBaseline="middle" className="fill-gray-400" fontSize="9">
              {DIM_LABELS[key]}
            </text>
          );
        })}
      </svg>
    </div>
  );
}

function FormBadges({ results }: { results: string[] }) {
  return (
    <div className="flex gap-1">
      {results.slice(0, 5).map((r, i) => {
        const bg = r === 'W' ? 'bg-green-500' : r === 'D' ? 'bg-yellow-500' : 'bg-red-500';
        return <span key={i} className={`${bg} w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center`}>{r}</span>;
      })}
    </div>
  );
}

function StatCompare({ label, homeVal, awayVal, homeBetter }: {
  label: string; homeVal: string | number; awayVal: string | number; homeBetter?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-800/50">
      <span className={`text-sm font-mono w-16 text-right ${homeBetter === true ? 'text-blue-400 font-bold' : 'text-gray-400'}`}>{homeVal}</span>
      <span className="text-xs text-gray-500 flex-1 text-center">{label}</span>
      <span className={`text-sm font-mono w-16 text-left ${homeBetter === false ? 'text-red-400 font-bold' : 'text-gray-400'}`}>{awayVal}</span>
    </div>
  );
}

function PlayerCardItem({ player, color, onOpen }: { player: PlayerCard; color: 'blue' | 'red'; onOpen?: () => void }) {
  const cfg = STATUS_CONFIG[player.status];
  const accent = color === 'blue' ? 'border-blue-500/30' : 'border-red-500/30';

  return (
    <button
      type="button"
      onClick={onOpen}
      className={`w-full text-left flex gap-2 items-start p-2 rounded-lg border ${accent} bg-[#1a1a2e]/80`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-bold truncate">{player.nameCn}</span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${cfg.bg} ${cfg.text}`}>{cfg.label}</span>
          {player.isReliable === false && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-full border border-yellow-500/30 bg-yellow-500/10 text-yellow-200">待核验</span>
          )}
        </div>
        <div className="text-[10px] text-gray-500 mt-0.5">{player.name} · {player.position}</div>
        <div className="text-xs text-gray-400 mt-1 line-clamp-2">{player.statusText}</div>
      </div>
    </button>
  );
}

function ModalShell({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 bg-black/70 p-4 overflow-y-auto" onClick={onClose}>
      <div className="mx-auto mt-8 max-w-xl rounded-2xl border border-gray-700 bg-[#121224] shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-gray-800 px-4 py-3">
          <div className="text-sm font-bold text-white">{title}</div>
          <button type="button" onClick={onClose} className="text-sm text-gray-400 hover:text-white">关闭</button>
        </div>
        <div className="p-4">{children}</div>
      </div>
    </div>
  );
}

function H2HHistoryModal({ matches, onClose }: { matches: H2HMatchItem[]; onClose: () => void }) {
  return (
    <ModalShell title="完整历史交锋" onClose={onClose}>
      <div className="space-y-2">
        {matches.length === 0 && <div className="text-sm text-gray-400">暂无完整交锋记录。</div>}
        {matches.map((match, index) => (
          <div key={`${match.date}-${index}`} className="rounded-xl border border-gray-800 bg-[#0f0f1f] p-3">
            <div className="flex items-center justify-between text-xs text-gray-500">
              <span>{match.date}</span>
              <span>{match.competition}</span>
            </div>
            <div className="mt-2 text-sm text-white">{match.homeTeam} {match.score} {match.awayTeam}</div>
            <div className="mt-1 text-xs text-gray-400">主队视角结果：{match.perspectiveResult}{match.note ? ` · ${match.note}` : ''}</div>
          </div>
        ))}
      </div>
    </ModalShell>
  );
}

function SquadModal({
  title,
  players,
  color,
  onClose,
  onPlayerSelect,
  verifiedCount,
  totalCount,
  completeness,
}: {
  title: string;
  players: PlayerCard[];
  color: 'blue' | 'red';
  onClose: () => void;
  onPlayerSelect: (player: PlayerCard) => void;
  verifiedCount?: number;
  totalCount?: number;
  completeness?: TeamProfile['squadCompleteness'];
}) {
  return (
    <ModalShell title={title} onClose={onClose}>
      <div className="space-y-3">
        <div className="rounded-xl border border-gray-800 bg-[#0f0f1f] px-3 py-2 text-xs text-gray-400">
          已核验 {verifiedCount ?? players.filter((player) => player.isReliable).length} 人，当前展示 {totalCount ?? players.length} 人。
          {completeness === 'fallback-filled' && ' 部分替补为待核验补位数据。'}
          {completeness === 'partial' && ' 当前名单仍未补齐到完整比赛名单。'}
        </div>
        {players.map((player, index) => (
          <PlayerCardItem key={`${player.name}-${index}`} player={player} color={color} onOpen={() => onPlayerSelect(player)} />
        ))}
      </div>
    </ModalShell>
  );
}

function PlayerLookupModal({ state, onClose }: { state: PlayerLookupState; onClose: () => void }) {
  return (
    <ModalShell title={state.player ? `${state.player.nameCn} 近况` : '球员近况'} onClose={onClose}>
      {state.loading && <div className="text-sm text-gray-400">正在搜索近况...</div>}
      {!state.loading && (
        <div className="space-y-3">
          <div className="rounded-xl border border-gray-800 bg-[#0f0f1f] p-3">
            <div className="text-sm font-bold text-white">{state.player?.nameCn} · {state.teamName}</div>
            {state.queryText && <div className="mt-1 text-[11px] text-gray-500">搜索词：{state.queryText}</div>}
            {state.snapshotUpdatedAt && <div className="mt-1 text-[11px] text-gray-500">更新时间：{state.snapshotUpdatedAt}</div>}
            {state.dataSource && <div className="mt-1 text-[11px] text-gray-500">来源：{state.dataSource}</div>}
            <div className="mt-2 text-sm leading-relaxed text-gray-300">{state.summary}</div>
          </div>
          {state.sources.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs text-gray-500">来源参考</div>
              {state.sources.map((source, index) => (
                <a key={index} href={source.url || state.searchUrl} target="_blank" rel="noreferrer" className="block rounded-lg border border-gray-800 px-3 py-2 text-sm text-cyan-300 hover:border-cyan-500/40">
                  {source.title}
                </a>
              ))}
            </div>
          )}
          <a href={state.searchUrl} target="_blank" rel="noreferrer" className="block rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 px-4 py-3 text-center text-sm font-bold text-white">
            打开外部搜索查看更多
          </a>
        </div>
      )}
    </ModalShell>
  );
}

export default function DataMinerPanel({ data, homeTeamName, awayTeamName, homeFlag, awayFlag }: Props) {
  const { homeTeam, awayTeam, h2h, verdict, availabilityNote } = data;
  const [showH2H, setShowH2H] = useState(false);
  const [squadView, setSquadView] = useState<'home' | 'away' | null>(null);
  const [h2hState, setH2HState] = useState<H2HRecord>(h2h);
  const [h2hSync, setH2HSync] = useState<H2HSyncState>({ loading: false, message: '', status: 'idle' });
  const [lookup, setLookup] = useState<PlayerLookupState>({
    open: false,
    loading: false,
    player: null,
    teamName: '',
    summary: '',
    sources: [],
    searchUrl: '',
    queryText: '',
    dataSource: '',
    snapshotUpdatedAt: '',
  });
  const lookupCache = useRef<Record<string, Omit<PlayerLookupState, 'open' | 'loading' | 'player' | 'teamName'>>>({});
  const homeRankBetter = homeTeam.fifaRank <= awayTeam.fifaRank;
  const homePlayers = homeTeam.allPlayers ?? homeTeam.keyPlayers;
  const awayPlayers = awayTeam.allPlayers ?? awayTeam.keyPlayers;
  const h2hSyncAttemptedRef = useRef(false);
  const hasReliableH2H = Boolean(h2hState.isReliable);
  const hasDetailedH2H = (h2hState.allMatches?.length ?? 0) > 0;

  useEffect(() => {
    setH2HState(h2h);
    setH2HSync({ loading: false, message: '', status: 'idle' });
    h2hSyncAttemptedRef.current = false;
  }, [h2h, homeTeamName, awayTeamName]);

  async function syncHeadToHead(showLoadingText: boolean) {
    if (showLoadingText) {
      setH2HSync({ loading: true, message: '正在补齐这组对阵的历史交锋...', status: 'syncing' });
    } else {
      setH2HSync((prev) => ({ ...prev, loading: true, status: 'syncing' }));
    }

    try {
      const res = await fetch('/api/head-to-head', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ homeTeam: homeTeamName, awayTeam: awayTeamName }),
      });
      const payload = await res.json();
      if (!res.ok) {
        throw new Error(payload.error || '交锋数据同步失败');
      }

      setH2HState(payload.h2h);
      setH2HSync({
        loading: false,
        message: payload.h2h?.allMatches?.length > 0 ? '历史交锋已更新。' : '已同步交锋摘要，但完整历次比赛仍不足。',
        status: payload.h2h?.allMatches?.length > 0 ? 'success' : 'error',
      });
    } catch (error) {
      setH2HSync({
        loading: false,
        message: error instanceof Error ? error.message : '交锋数据同步失败，请稍后重试。',
        status: 'error',
      });
    }
  }

  const syncHeadToHeadEvent = useEffectEvent(syncHeadToHead);

  useEffect(() => {
    if (h2hSyncAttemptedRef.current) return;
    if (h2hState.isReliable && (h2hState.allMatches?.length ?? 0) > 0) return;
    h2hSyncAttemptedRef.current = true;
    void syncHeadToHeadEvent(false);
  }, [h2hState.isReliable, h2hState.allMatches]);

  async function openPlayerLookup(player: PlayerCard, teamName: string) {
    if (player.isReliable === false) {
      setLookup({
        open: true,
        loading: false,
        player,
        teamName,
        summary: '该球员尚未同步到可靠快照，暂不展示站内近况。',
        sources: [{ title: `${teamName} 待同步球员快照` }],
        searchUrl: `https://www.bing.com/search?q=${encodeURIComponent([player.name, teamName].join(' '))}`,
        queryText: [player.name, teamName].join(' '),
        dataSource: 'pending-sync',
        snapshotUpdatedAt: player.snapshotUpdatedAt || '',
      });
      return;
    }

    const queryParts = [player.name, teamName, ...(player.searchKeywords ?? [])].filter(Boolean);
    const queryText = Array.from(new Set(queryParts)).join(' ');
    const cacheKey = `${player.name}::${teamName}`;
    const fallbackSearchUrl = `https://www.bing.com/search?q=${encodeURIComponent(queryText)}`;

    if (lookupCache.current[cacheKey]) {
      const cached = lookupCache.current[cacheKey];
      setLookup({
        open: true,
        loading: false,
        player,
        teamName,
        summary: cached.summary,
        sources: cached.sources,
        searchUrl: cached.searchUrl,
        queryText: cached.queryText,
        dataSource: cached.dataSource,
        snapshotUpdatedAt: cached.snapshotUpdatedAt,
      });
      return;
    }

    setLookup({
      open: true,
      loading: true,
      player,
      teamName,
      summary: '',
      sources: [],
      searchUrl: fallbackSearchUrl,
      queryText,
      dataSource: '',
      snapshotUpdatedAt: '',
    });

    try {
      const res = await fetch('/api/player-lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerName: player.name,
          teamName,
          searchKeywords: player.searchKeywords ?? [],
        }),
      });
      const payload = await res.json();
      setLookup({
        open: true,
        loading: false,
        player,
        teamName,
        summary: payload.summary,
        sources: payload.sources ?? [],
        searchUrl: payload.searchUrl || fallbackSearchUrl,
        queryText: payload.queryText || queryText,
        dataSource: payload.dataSource || '',
        snapshotUpdatedAt: payload.snapshotUpdatedAt || '',
      });
      lookupCache.current[cacheKey] = {
        summary: payload.summary,
        sources: payload.sources ?? [],
        searchUrl: payload.searchUrl || fallbackSearchUrl,
        queryText: payload.queryText || queryText,
        dataSource: payload.dataSource || '',
        snapshotUpdatedAt: payload.snapshotUpdatedAt || '',
      };
    } catch {
      setLookup((prev) => ({
        ...prev,
        loading: false,
        summary: '近况查询暂时不可用，可打开外部搜索查看更多。',
        dataSource: 'unavailable',
      }));
    }
  }

  const homeRecent = homeTeam.recentForm.split('').filter((c) => 'WDL'.includes(c));
  const awayRecent = awayTeam.recentForm.split('').filter((c) => 'WDL'.includes(c));

  return (
    <>
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="rounded-xl border border-[#4a9eff]/30 bg-[#1a1a2e] overflow-hidden">
        <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-800">
          <span className="text-xl">🤓</span>
          <div>
            <div className="text-sm font-bold text-[#4a9eff]">数据搬运工报告</div>
            <div className="text-[10px] text-gray-500">Data Miner · 先看概览，再按需深挖</div>
          </div>
          <span className={`rounded-full px-2 py-0.5 text-[10px] ${data.hasReliableData === false ? 'bg-yellow-500/15 text-yellow-200' : 'bg-green-500/15 text-green-300'}`}>
            {data.hasReliableData === false ? '待同步' : '可靠快照'}
          </span>
          <span className="ml-auto text-green-500 text-sm">✓</span>
        </div>

        <div className="p-4 space-y-4">
          {availabilityNote && (
            <div className="rounded-xl border border-yellow-500/20 bg-yellow-500/5 px-3 py-2 text-[11px] text-yellow-100">
              {availabilityNote}
            </div>
          )}

          <div>
            <div className="text-xs text-gray-500 mb-2 text-center">⚡ 五维实力概览</div>
            <RadarChart home={homeTeam.dimensions} away={awayTeam.dimensions} />
          </div>

          <div className="bg-[#0f0f1f] rounded-lg p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm">{homeFlag} {homeTeamName}</span>
              <span className="text-[10px] text-gray-500">核心指标</span>
              <span className="text-sm">{awayTeamName} {awayFlag}</span>
            </div>
            <StatCompare label="FIFA排名" homeVal={`#${homeTeam.fifaRank}`} awayVal={`#${awayTeam.fifaRank}`} homeBetter={homeRankBetter} />
            <StatCompare label="Elo评分" homeVal={homeTeam.eloRating} awayVal={awayTeam.eloRating} homeBetter={homeTeam.eloRating >= awayTeam.eloRating} />
            <StatCompare label="风格" homeVal={homeTeam.style} awayVal={awayTeam.style} />
            <div className="flex items-center justify-between pt-2">
              <FormBadges results={homeRecent.length > 0 ? homeRecent : ['W', 'D', 'W']} />
              <span className="text-[10px] text-gray-500">近期</span>
              <FormBadges results={awayRecent.length > 0 ? awayRecent : ['D', 'W', 'L']} />
            </div>
          </div>

          <div className="bg-[#0f0f1f] rounded-lg p-3">
            <div className="flex items-center justify-between">
              <div className="text-xs text-gray-500">⚔️ 历史交锋</div>
              <button type="button" onClick={() => setShowH2H(true)} disabled={!hasReliableH2H || !hasDetailedH2H} className="text-[11px] text-cyan-300 hover:text-cyan-200 disabled:text-gray-600">
                {hasDetailedH2H ? '查看全部交锋' : '完整交锋待补齐'}
              </button>
            </div>
            {hasReliableH2H ? (
              <>
                <div className="mt-2 text-sm text-gray-300">
                  历史 {h2hState.totalMatches} 场，主队 {h2hState.homeWins} 胜，平 {h2hState.draws}，客队 {h2hState.awayWins} 胜。
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="text-[10px] text-gray-500">近5次</span>
                  <FormBadges results={h2hState.lastFiveResults} />
                </div>
                <div className="mt-2 text-[11px] text-gray-500 line-clamp-2">{h2hState.memorableMatch}</div>
                {!hasDetailedH2H && (
                  <div className="mt-2 space-y-2">
                    <div className="text-[11px] text-gray-500">
                      完整历次交锋还没补齐，当前先展示摘要。
                    </div>
                    {h2hSync.message && (
                      <div className={`text-[11px] ${h2hSync.status === 'error' ? 'text-yellow-200' : 'text-emerald-200'}`}>{h2hSync.message}</div>
                    )}
                    {!h2hSync.loading && (
                      <button
                        type="button"
                        onClick={() => void syncHeadToHead(true)}
                        className="text-[11px] text-cyan-300 hover:text-cyan-200"
                      >
                        补齐完整交锋记录
                      </button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="mt-2 space-y-2">
                <div className="text-sm text-gray-500">
                  {h2hSync.loading ? '正在同步这组对阵的历史交锋数据...' : '该对阵的可靠历史交锋数据尚未同步。'}
                </div>
                {h2hSync.message && <div className={`text-[11px] ${h2hSync.status === 'error' ? 'text-yellow-200' : 'text-emerald-200'}`}>{h2hSync.message}</div>}
                {!h2hSync.loading && (
                  <button
                    type="button"
                    onClick={() => void syncHeadToHead(true)}
                    className="text-[11px] text-cyan-300 hover:text-cyan-200"
                  >
                    立即同步交锋数据
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-[#0f0f1f] p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="text-[10px] text-blue-300">{homeFlag} {homeTeamName} 关键球员</div>
                <button type="button" onClick={() => setSquadView('home')} disabled={homePlayers.length === 0} className="text-[11px] text-cyan-300 hover:text-cyan-200 disabled:text-gray-600">
                  查看全队
                </button>
              </div>
              {homeTeam.keyPlayers.length > 0 ? (
                <div className="space-y-2">
                  {homeTeam.keyPlayers.map((player, index) => (
                    <PlayerCardItem key={index} player={player} color="blue" onOpen={() => openPlayerLookup(player, homeTeamName)} />
                  ))}
                </div>
              ) : (
                <div className="text-sm text-gray-500">主队球员名单待同步。</div>
              )}
              <div className="mt-2 text-[11px] text-gray-500">
                已核验 {homeTeam.verifiedPlayerCount ?? homePlayers.filter((player) => player.isReliable).length} / 展示 {homeTeam.totalPlayerCount ?? homePlayers.length}
              </div>
            </div>

            <div className="rounded-lg bg-[#0f0f1f] p-3">
              <div className="flex items-center justify-between mb-2">
                <div className="text-[10px] text-red-300">{awayFlag} {awayTeamName} 关键球员</div>
                <button type="button" onClick={() => setSquadView('away')} disabled={awayPlayers.length === 0} className="text-[11px] text-cyan-300 hover:text-cyan-200 disabled:text-gray-600">
                  查看全队
                </button>
              </div>
              {awayTeam.keyPlayers.length > 0 ? (
                <div className="space-y-2">
                  {awayTeam.keyPlayers.map((player, index) => (
                    <PlayerCardItem key={index} player={player} color="red" onOpen={() => openPlayerLookup(player, awayTeamName)} />
                  ))}
                </div>
              ) : (
                <div className="text-sm text-gray-500">客队球员名单待同步。</div>
              )}
              <div className="mt-2 text-[11px] text-gray-500">
                已核验 {awayTeam.verifiedPlayerCount ?? awayPlayers.filter((player) => player.isReliable).length} / 展示 {awayTeam.totalPlayerCount ?? awayPlayers.length}
              </div>
            </div>
          </div>

          <div className="text-[11px] text-gray-500 border-t border-gray-800 pt-2">
            📋 {verdict}
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {showH2H && <H2HHistoryModal matches={h2hState.allMatches ?? []} onClose={() => setShowH2H(false)} />}
        {squadView === 'home' && (
          <SquadModal
            title={`${homeTeamName} 全队球员`}
            players={homePlayers}
            color="blue"
            onClose={() => setSquadView(null)}
            onPlayerSelect={(player) => openPlayerLookup(player, homeTeamName)}
            verifiedCount={homeTeam.verifiedPlayerCount}
            totalCount={homeTeam.totalPlayerCount}
            completeness={homeTeam.squadCompleteness}
          />
        )}
        {squadView === 'away' && (
          <SquadModal
            title={`${awayTeamName} 全队球员`}
            players={awayPlayers}
            color="red"
            onClose={() => setSquadView(null)}
            onPlayerSelect={(player) => openPlayerLookup(player, awayTeamName)}
            verifiedCount={awayTeam.verifiedPlayerCount}
            totalCount={awayTeam.totalPlayerCount}
            completeness={awayTeam.squadCompleteness}
          />
        )}
        {lookup.open && <PlayerLookupModal state={lookup} onClose={() => setLookup((prev) => ({ ...prev, open: false }))} />}
      </AnimatePresence>
    </>
  );
}
