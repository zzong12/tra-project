'use client';

import { motion } from 'framer-motion';
import type { AgentBData, ConspiracyItem } from '@/lib/agents/types';

interface Props {
  data: AgentBData;
}

function SuspicionMeter({ level }: { level: number }) {
  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map(i => (
        <motion.div
          key={i}
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ delay: i * 0.08 }}
          className={`w-3.5 h-1.5 rounded-full ${
            i <= level ? 'bg-purple-500' : 'bg-gray-700'
          }`}
        />
      ))}
    </div>
  );
}

function ConspiracyCard({ item, index }: { item: ConspiracyItem; index: number }) {
  const borderColors = [
    'border-purple-500/30',
    'border-pink-500/30',
    'border-indigo-500/30',
    'border-fuchsia-500/30',
  ];
  const border = borderColors[index % borderColors.length];

  return (
    <motion.div
      initial={{ opacity: 0, x: -30, rotateY: -10 }}
      animate={{ opacity: 1, x: 0, rotateY: 0 }}
      transition={{ delay: index * 0.15, type: 'spring', stiffness: 200 }}
      className={`bg-[#1a1a2e]/80 rounded-xl p-3 border ${border} relative overflow-hidden`}
    >
      <div className="absolute top-0 right-0 w-20 h-20 bg-purple-500/5 rounded-full -translate-y-1/2 translate-x-1/2" />

      <div className="flex items-start gap-2">
        <span className="text-2xl flex-shrink-0">{item.emoji}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-sm font-bold text-gray-200">{item.title}</span>
            <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
              {item.tag}
            </span>
          </div>
          <p className="text-xs text-gray-400 leading-relaxed">{item.content}</p>
          <div className="flex items-center gap-2 mt-2">
            <span className="text-[10px] text-gray-600">疑点指数</span>
            <SuspicionMeter level={item.suspicionLevel} />
          </div>
        </div>
      </div>
    </motion.div>
  );
}

function MysticFactorTags({ factors }: { factors: AgentBData['mysticFactors'] }) {
  const favorConfig = {
    home: { bg: 'bg-blue-500/15 border-blue-500/30', text: 'text-blue-300', arrow: '←' },
    away: { bg: 'bg-red-500/15 border-red-500/30', text: 'text-red-300', arrow: '→' },
    neutral: { bg: 'bg-gray-500/15 border-gray-500/30', text: 'text-gray-300', arrow: '⇌' },
  };

  return (
    <div className="flex flex-wrap gap-1.5 justify-center">
      {factors.map((f, i) => {
        const cfg = favorConfig[f.favorTeam];
        return (
          <motion.span
            key={i}
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 + i * 0.1 }}
            className={`px-2 py-1 rounded-full text-[10px] border ${cfg.bg} ${cfg.text} flex items-center gap-1`}
          >
            {f.emoji} {f.label} {cfg.arrow}
          </motion.span>
        );
      })}
    </div>
  );
}

export default function ConspiracyPanel({ data }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-purple-500/30 bg-[#1a1a2e] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-800">
        <span className="text-xl">🕵️</span>
        <div>
          <div className="text-sm font-bold text-purple-400">战术阴谋论者解读</div>
          <div className="text-[10px] text-gray-500">Conspiracy Theorist · 过度解读一切</div>
        </div>
        <span className="ml-auto text-green-500 text-sm">✓</span>
      </div>

      <div className="p-4 space-y-3">
        {/* Conspiracy Cards */}
        {data.conspiracies.map((item, i) => (
          <ConspiracyCard key={item.id} item={item} index={i} />
        ))}

        {/* Mystic Factors */}
        <div className="bg-[#0f0f1f] rounded-lg p-3">
          <div className="text-xs text-gray-500 mb-2 text-center">🔮 玄学因子面板</div>
          <MysticFactorTags factors={data.mysticFactors} />
          <div className="flex items-center justify-center gap-3 mt-2 text-[9px] text-gray-600">
            <span>← 偏向主队</span>
            <span>⇌ 中立</span>
            <span>偏向客队 →</span>
          </div>
        </div>

        {/* Dramatic Verdict */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="text-center"
        >
          <div className="text-sm text-purple-300 italic font-medium px-4">
            &ldquo;{data.dramaticVerdict}&rdquo;
          </div>
        </motion.div>

        {/* Cliffhanger */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.8 }}
          className="bg-gradient-to-r from-purple-500/10 to-pink-500/10 rounded-lg p-3 border border-purple-500/20"
        >
          <div className="text-xs text-gray-400 leading-relaxed text-center">
            {data.cliffhanger}
          </div>
        </motion.div>
      </div>
    </motion.div>
  );
}
