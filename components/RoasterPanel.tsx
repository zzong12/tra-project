'use client';

import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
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
    label: '毒舌',
  },
  hype: {
    icon: '🚀',
    accent: 'text-blue-400',
    border: 'border-blue-500/30',
    bg: 'bg-blue-500/5',
    label: '捧杀',
  },
  analysis: {
    icon: '📊',
    accent: 'text-cyan-400',
    border: 'border-cyan-500/30',
    bg: 'bg-cyan-500/5',
    label: '分析',
  },
  verdict: {
    icon: '⚖️',
    accent: 'text-yellow-400',
    border: 'border-yellow-500/30',
    bg: 'bg-gradient-to-r from-yellow-500/10 to-orange-500/10',
    label: '结论',
  },
};

function targetName(section: RoastSection, homeTeamName: string, awayTeamName: string) {
  if (section.targetTeam === 'home') return homeTeamName;
  if (section.targetTeam === 'away') return awayTeamName;
  return '两队';
}

function CompactSection({
  section,
  homeTeamName,
  awayTeamName,
}: {
  section: RoastSection;
  homeTeamName: string;
  awayTeamName: string;
}) {
  const cfg = SECTION_CONFIG[section.type];

  return (
    <div className={`rounded-xl border p-3 ${cfg.border} ${cfg.bg}`}>
      <div className="flex items-center gap-2">
        <span>{cfg.icon}</span>
        <span className={`text-xs font-bold ${cfg.accent}`}>{cfg.label}</span>
        <span className="text-[10px] text-gray-500">{targetName(section, homeTeamName, awayTeamName)}</span>
      </div>
      <div className="mt-2 text-sm leading-relaxed text-gray-300">{section.content}</div>
    </div>
  );
}

export default function RoasterPanel({ data, homeTeamName, awayTeamName }: Props) {
  const [expanded, setExpanded] = useState(false);

  const primarySections = useMemo(() => {
    const analysis = data.sections.find((section) => section.type === 'analysis');
    const verdict = data.sections.find((section) => section.type === 'verdict');
    const roast = data.sections.find((section) => section.type === 'roast');
    return [analysis, verdict, roast].filter(Boolean) as RoastSection[];
  }, [data.sections]);

  const extraSections = useMemo(() => {
    const used = new Set(primarySections);
    return data.sections.filter((section) => !used.has(section));
  }, [data.sections, primarySections]);

  const quote = data.goldenQuotes[0];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="overflow-hidden rounded-xl border border-[#e94560]/30 bg-[#1a1a2e]"
    >
      <div className="flex items-center gap-2 border-b border-gray-800 px-4 py-3">
        <span className="text-xl">🎙️</span>
        <div>
          <div className="text-sm font-bold text-[#e94560]">毒舌评论员</div>
          <div className="text-[10px] text-gray-500">The Roaster · 先给结论，再看完整版</div>
        </div>
        <span className="ml-auto text-green-500 text-sm">✓</span>
      </div>

      <div className="space-y-3 p-4">
        <div className="rounded-xl border border-[#e94560]/20 bg-gradient-to-r from-[#e94560]/15 to-[#f5a623]/10 p-3">
          <div className="text-base font-black leading-snug text-white">{data.headline}</div>
          {quote && <div className="mt-2 text-sm italic text-yellow-100/90">“{quote}”</div>}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {primarySections.slice(0, 2).map((section, index) => (
            <CompactSection
              key={`${section.title}-${index}`}
              section={section}
              homeTeamName={homeTeamName}
              awayTeamName={awayTeamName}
            />
          ))}
        </div>

        {primarySections[2] && (
          <CompactSection
            section={primarySections[2]}
            homeTeamName={homeTeamName}
            awayTeamName={awayTeamName}
          />
        )}

        <div className="flex items-center justify-between border-t border-gray-800 pt-2">
          <div className="text-[11px] italic text-gray-500">🤖 {data.selfRoast}</div>
          {(extraSections.length > 0 || data.goldenQuotes.length > 1) && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="text-[11px] text-cyan-300 hover:text-cyan-200"
            >
              {expanded ? '收起完整版' : '展开毒舌完整版'}
            </button>
          )}
        </div>

        <AnimatePresence initial={false}>
          {expanded && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="space-y-3 overflow-hidden"
            >
              {extraSections.map((section, index) => (
                <CompactSection
                  key={`${section.title}-extra-${index}`}
                  section={section}
                  homeTeamName={homeTeamName}
                  awayTeamName={awayTeamName}
                />
              ))}
              {data.goldenQuotes.slice(1).length > 0 && (
                <div className="rounded-xl border border-gray-800 bg-[#0f0f1f] p-3">
                  <div className="text-xs text-gray-500">更多金句</div>
                  <div className="mt-2 space-y-2">
                    {data.goldenQuotes.slice(1).map((item, index) => (
                      <div key={`${item}-${index}`} className="text-sm italic leading-relaxed text-yellow-100/85">
                        “{item}”
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}
