'use client';

import { motion } from 'framer-motion';
import type { AgentAData, PlayerCard, TeamProfile } from '@/lib/agents/types';

interface Props {
  data: AgentAData;
  homeTeamName: string;
  awayTeamName: string;
  homeFlag: string;
  awayFlag: string;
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
        {gridLevels.map(level => {
          const pts = dims.map((_, i) => {
            const angle = i * angleStep - Math.PI / 2;
            return `${center + radius * level * Math.cos(angle)},${center + radius * level * Math.sin(angle)}`;
          });
          return <polygon key={level} points={pts.join(' ')} fill="none" stroke="#333" strokeWidth="0.5" />;
        })}

        {dims.map((_, i) => {
          const angle = i * angleStep - Math.PI / 2;
          return (
            <line
              key={i}
              x1={center} y1={center}
              x2={center + radius * Math.cos(angle)}
              y2={center + radius * Math.sin(angle)}
              stroke="#333" strokeWidth="0.5"
            />
          );
        })}

        <polygon
          points={homePoints.map(p => `${p.x},${p.y}`).join(' ')}
          fill="rgba(59, 130, 246, 0.25)" stroke="#3b82f6" strokeWidth="1.5"
        />
        <polygon
          points={awayPoints.map(p => `${p.x},${p.y}`).join(' ')}
          fill="rgba(239, 68, 68, 0.2)" stroke="#ef4444" strokeWidth="1.5"
        />

        {dims.map((key, i) => {
          const angle = i * angleStep - Math.PI / 2;
          const labelR = radius + 14;
          const x = center + labelR * Math.cos(angle);
          const y = center + labelR * Math.sin(angle);
          return (
            <text
              key={key} x={x} y={y}
              textAnchor="middle" dominantBaseline="middle"
              className="fill-gray-400" fontSize="9"
            >
              {DIM_LABELS[key]}
            </text>
          );
        })}
      </svg>

      <div className="flex gap-4 mt-2 text-xs">
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> 主队
        </span>
        <span className="flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-full bg-red-500" /> 客队
        </span>
      </div>
    </div>
  );
}

function StatCompare({ label, homeVal, awayVal, homeBetter }: {
  label: string; homeVal: string | number; awayVal: string | number; homeBetter?: boolean;
}) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-gray-800/50">
      <span className={`text-sm font-mono w-16 text-right ${homeBetter === true ? 'text-blue-400 font-bold' : 'text-gray-400'}`}>
        {homeVal}
      </span>
      <span className="text-xs text-gray-500 flex-1 text-center">{label}</span>
      <span className={`text-sm font-mono w-16 text-left ${homeBetter === false ? 'text-red-400 font-bold' : 'text-gray-400'}`}>
        {awayVal}
      </span>
    </div>
  );
}

function H2HBar({ homeWins, draws, awayWins, total }: {
  homeWins: number; draws: number; awayWins: number; total: number;
}) {
  const hw = total > 0 ? (homeWins / total) * 100 : 33;
  const dw = total > 0 ? (draws / total) * 100 : 34;
  const aw = total > 0 ? (awayWins / total) * 100 : 33;

  return (
    <div className="mt-2">
      <div className="flex h-6 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }} animate={{ width: `${hw}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
          className="bg-blue-500/80 flex items-center justify-center"
        >
          {hw > 15 && <span className="text-[10px] font-bold">{homeWins}胜</span>}
        </motion.div>
        <motion.div
          initial={{ width: 0 }} animate={{ width: `${dw}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.1 }}
          className="bg-gray-500/60 flex items-center justify-center"
        >
          {dw > 15 && <span className="text-[10px] font-bold">{draws}平</span>}
        </motion.div>
        <motion.div
          initial={{ width: 0 }} animate={{ width: `${aw}%` }}
          transition={{ duration: 0.8, ease: 'easeOut', delay: 0.2 }}
          className="bg-red-500/80 flex items-center justify-center"
        >
          {aw > 15 && <span className="text-[10px] font-bold">{awayWins}胜</span>}
        </motion.div>
      </div>
      <div className="text-center text-[10px] text-gray-500 mt-1">
        历史 {total} 场交锋
      </div>
    </div>
  );
}

function PlayerCardItem({ player, color }: { player: PlayerCard; color: 'blue' | 'red' }) {
  const cfg = STATUS_CONFIG[player.status];
  const accent = color === 'blue' ? 'border-blue-500/30' : 'border-red-500/30';

  return (
    <motion.div
      initial={{ opacity: 0, x: color === 'blue' ? -20 : 20 }}
      animate={{ opacity: 1, x: 0 }}
      className={`flex gap-2 items-start p-2 rounded-lg border ${accent} bg-[#1a1a2e]/80`}
    >
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-sm font-bold truncate">{player.nameCn}</span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded-full border ${cfg.bg} ${cfg.text}`}>
            {cfg.label}
          </span>
        </div>
        <div className="text-[10px] text-gray-500 mt-0.5">{player.name} · {player.position}</div>
        <div className="text-xs text-gray-400 mt-1">{player.statusText}</div>
        <div className="text-[10px] text-gray-500 mt-0.5 italic">{player.highlight}</div>
      </div>
    </motion.div>
  );
}

function FormBadges({ results }: { results: string[] }) {
  return (
    <div className="flex gap-1">
      {results.slice(0, 5).map((r, i) => {
        const bg = r === 'W' ? 'bg-green-500' : r === 'D' ? 'bg-yellow-500' : 'bg-red-500';
        return (
          <span key={i} className={`${bg} w-5 h-5 rounded text-[10px] font-bold flex items-center justify-center`}>
            {r}
          </span>
        );
      })}
    </div>
  );
}

export default function DataMinerPanel({ data, homeTeamName, awayTeamName, homeFlag, awayFlag }: Props) {
  const { homeTeam, awayTeam, h2h, verdict } = data;
  const homeRankBetter = homeTeam.fifaRank <= awayTeam.fifaRank;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-[#4a9eff]/30 bg-[#1a1a2e] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-800">
        <span className="text-xl">🤓</span>
        <div>
          <div className="text-sm font-bold text-[#4a9eff]">数据搬运工报告</div>
          <div className="text-[10px] text-gray-500">Data Miner · 强迫症级数据整理</div>
        </div>
        <span className="ml-auto text-green-500 text-sm">✓</span>
      </div>

      <div className="p-4 space-y-4">
        {/* Radar Chart + Core Stats */}
        <div>
          <div className="text-xs text-gray-500 mb-2 text-center">⚡ 五维实力对比</div>
          <RadarChart home={homeTeam.dimensions} away={awayTeam.dimensions} />
        </div>

        {/* Core Stats Comparison */}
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
            <FormBadges results={homeTeam.recentForm.split('').filter(c => 'WDL'.includes(c)).length > 0 ? homeTeam.recentForm.split('').filter(c => 'WDL'.includes(c)) : ['W', 'W', 'D']} />
            <span className="text-[10px] text-gray-500">近期</span>
            <FormBadges results={awayTeam.recentForm.split('').filter(c => 'WDL'.includes(c)).length > 0 ? awayTeam.recentForm.split('').filter(c => 'WDL'.includes(c)) : ['W', 'D', 'L']} />
          </div>
        </div>

        {/* H2H */}
        <div className="bg-[#0f0f1f] rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-1 text-center">⚔️ 历史交锋</div>
          <H2HBar homeWins={h2h.homeWins} draws={h2h.draws} awayWins={h2h.awayWins} total={h2h.totalMatches} />
          {h2h.lastFiveResults.length > 0 && (
            <div className="flex items-center justify-center gap-2 mt-2">
              <span className="text-[10px] text-gray-500">近5次:</span>
              <FormBadges results={h2h.lastFiveResults} />
            </div>
          )}
          {h2h.memorableMatch && (
            <div className="text-[10px] text-gray-500 italic text-center mt-2 px-2">
              📖 {h2h.memorableMatch}
            </div>
          )}
        </div>

        {/* Key Players */}
        <div>
          <div className="text-xs text-gray-500 mb-2 text-center">🏃 关键球员对决</div>
          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-2">
              <div className="text-[10px] text-blue-400 text-center font-medium">{homeFlag} {homeTeamName}</div>
              {homeTeam.keyPlayers.map((p, i) => (
                <PlayerCardItem key={i} player={p} color="blue" />
              ))}
            </div>
            <div className="space-y-2">
              <div className="text-[10px] text-red-400 text-center font-medium">{awayFlag} {awayTeamName}</div>
              {awayTeam.keyPlayers.map((p, i) => (
                <PlayerCardItem key={i} player={p} color="red" />
              ))}
            </div>
          </div>
        </div>

        {/* Verdict */}
        <div className="text-[10px] text-gray-600 text-center italic border-t border-gray-800 pt-2">
          📋 {verdict}
        </div>
      </div>
    </motion.div>
  );
}
