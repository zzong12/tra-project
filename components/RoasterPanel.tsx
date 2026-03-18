'use client';

import { motion } from 'framer-motion';
import type { AgentCData, RoastSection } from '@/lib/agents/types';

interface Props {
  data: AgentCData;
  homeTeamName: string;
  awayTeamName: string;
}

const SECTION_CONFIG: Record<RoastSection['type'], {
  icon: string; accent: string; border: string; bg: string; label: string;
}> = {
  roast: {
    icon: '🔥',
    accent: 'text-red-400',
    border: 'border-red-500/30',
    bg: 'bg-red-500/5',
    label: '毒舌嘲讽',
  },
  hype: {
    icon: '🚀',
    accent: 'text-blue-400',
    border: 'border-blue-500/30',
    bg: 'bg-blue-500/5',
    label: '高级捧杀',
  },
  analysis: {
    icon: '📊',
    accent: 'text-cyan-400',
    border: 'border-cyan-500/30',
    bg: 'bg-cyan-500/5',
    label: '数据分析',
  },
  verdict: {
    icon: '⚖️',
    accent: 'text-yellow-400',
    border: 'border-yellow-500/30',
    bg: 'bg-gradient-to-r from-yellow-500/10 to-orange-500/10',
    label: '终极预测',
  },
};

function SectionCard({ section, index, homeTeamName, awayTeamName }: {
  section: RoastSection; index: number; homeTeamName: string; awayTeamName: string;
}) {
  const cfg = SECTION_CONFIG[section.type];
  const targetLabel = section.targetTeam === 'home' ? homeTeamName : section.targetTeam === 'away' ? awayTeamName : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.12 }}
      className={`rounded-xl p-3 border ${cfg.border} ${cfg.bg} relative`}
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="text-lg">{cfg.icon}</span>
        <span className={`text-sm font-bold ${cfg.accent}`}>{section.title}</span>
        <span className="text-[9px] px-1.5 py-0.5 rounded-full bg-white/5 text-gray-500 border border-gray-700">
          {cfg.label}
        </span>
        {targetLabel && (
          <span className={`ml-auto text-[9px] px-1.5 py-0.5 rounded-full ${
            section.targetTeam === 'home' ? 'bg-blue-500/15 text-blue-300' : 'bg-red-500/15 text-red-300'
          }`}>
            {section.targetTeam === 'home' ? '📌' : '🎯'} {targetLabel}
          </span>
        )}
      </div>
      <p className="text-sm text-gray-300 leading-relaxed">{section.content}</p>
    </motion.div>
  );
}

function GoldenQuoteCard({ quotes }: { quotes: string[] }) {
  return (
    <div className="bg-[#0f0f1f] rounded-xl p-3">
      <div className="text-xs text-gray-500 mb-2 text-center">💎 金句合集</div>
      <div className="space-y-2">
        {quotes.map((quote, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, x: i % 2 === 0 ? -20 : 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 + i * 0.1 }}
            className="flex items-start gap-2"
          >
            <span className="text-yellow-500 text-xs mt-0.5">❝</span>
            <span className="text-sm text-yellow-200/90 italic flex-1">{quote}</span>
            <span className="text-yellow-500 text-xs mt-0.5">❞</span>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

export default function RoasterPanel({ data, homeTeamName, awayTeamName }: Props) {
  const roastSections = data.sections.filter(s => s.type === 'roast');
  const hypeSections = data.sections.filter(s => s.type === 'hype');
  const analysisSections = data.sections.filter(s => s.type === 'analysis');
  const verdictSections = data.sections.filter(s => s.type === 'verdict');
  const orderedSections = [...analysisSections, ...roastSections, ...hypeSections, ...verdictSections];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border border-[#e94560]/30 bg-[#1a1a2e] overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-800">
        <span className="text-xl">🎙️</span>
        <div>
          <div className="text-sm font-bold text-[#e94560]">毒舌评论员</div>
          <div className="text-[10px] text-gray-500">The Roaster · 灵魂解说</div>
        </div>
        <span className="ml-auto text-green-500 text-sm">✓</span>
      </div>

      <div className="p-4 space-y-3">
        {/* Headline */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-r from-[#e94560]/15 to-[#f5a623]/10 rounded-xl p-3 border border-[#e94560]/20 text-center"
        >
          <div className="text-base font-black text-white leading-snug">
            {data.headline}
          </div>
        </motion.div>

        {/* Roast vs Hype comparison strip */}
        {roastSections.length > 0 && hypeSections.length > 0 && (
          <div className="flex gap-2 text-[10px]">
            <div className="flex-1 bg-red-500/10 rounded-lg p-2 border border-red-500/20 text-center">
              <span className="text-red-400 font-bold">🔥 嘲讽对象</span>
              <div className="text-gray-400 mt-0.5">
                {roastSections[0].targetTeam === 'home' ? homeTeamName : awayTeamName}
              </div>
            </div>
            <div className="flex items-center text-gray-600 text-lg">⚡</div>
            <div className="flex-1 bg-blue-500/10 rounded-lg p-2 border border-blue-500/20 text-center">
              <span className="text-blue-400 font-bold">🚀 捧杀对象</span>
              <div className="text-gray-400 mt-0.5">
                {hypeSections[0].targetTeam === 'home' ? homeTeamName : awayTeamName}
              </div>
            </div>
          </div>
        )}

        {/* Section Cards */}
        {orderedSections.map((section, i) => (
          <SectionCard
            key={i}
            section={section}
            index={i}
            homeTeamName={homeTeamName}
            awayTeamName={awayTeamName}
          />
        ))}

        {/* Golden Quotes */}
        {data.goldenQuotes.length > 0 && (
          <GoldenQuoteCard quotes={data.goldenQuotes} />
        )}

        {/* Self-roast */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="text-center text-[10px] text-gray-600 italic border-t border-gray-800 pt-2"
        >
          🤖 {data.selfRoast}
        </motion.div>
      </div>
    </motion.div>
  );
}
