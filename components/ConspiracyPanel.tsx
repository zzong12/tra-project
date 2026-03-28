'use client';

import { motion } from 'framer-motion';
import type { AgentBData } from '@/lib/agents/types';

interface Props {
  data: AgentBData;
}

function SuspicionMeter({ level }: { level: number }) {
  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((i) => (
        <span key={i} className={`h-1.5 w-6 rounded-full ${i <= level ? 'bg-purple-400' : 'bg-gray-700'}`} />
      ))}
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
      <div className="flex items-center gap-2 px-4 py-3 border-b border-gray-800">
        <span className="text-xl">🕵️</span>
        <div>
          <div className="text-sm font-bold text-purple-400">战术阴谋论者解读</div>
          <div className="text-[10px] text-gray-500">Conspiracy Theorist · 先讲逻辑，再下结论</div>
        </div>
        <div className="ml-auto flex flex-col items-end gap-1">
          <span className="text-[10px] text-gray-500">疑点强度</span>
          <SuspicionMeter level={data.suspicionLevel} />
        </div>
      </div>

      <div className="p-4 space-y-3">
        <div className="rounded-xl border border-purple-500/20 bg-purple-500/5 p-3">
          <div className="text-sm font-bold text-purple-200">{data.headline}</div>
          <p className="mt-1 text-sm leading-relaxed text-gray-300">{data.summary}</p>
        </div>

        <div className="rounded-xl bg-[#0f0f1f] p-3">
          <div className="text-xs text-gray-500 mb-2">两条依据</div>
          <div className="space-y-2">
            {data.reasoningSteps.slice(0, 2).map((step, index) => (
              <div key={index} className="flex items-start gap-2 text-sm text-gray-300">
                <span className="mt-0.5 text-purple-400">{index + 1}.</span>
                <span>{step}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-fuchsia-500/20 bg-gradient-to-r from-purple-500/10 to-fuchsia-500/10 p-3">
          <div className="text-xs text-fuchsia-300 mb-1">结论</div>
          <p className="text-sm leading-relaxed text-gray-100">{data.conclusion}</p>
        </div>
      </div>
    </motion.div>
  );
}
