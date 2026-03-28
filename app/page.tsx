'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import type { Team } from '@/data/teams-list';
import TeamSelector from '@/components/TeamSelector';
import QuotaBadge from '@/components/QuotaBadge';
import Disclaimer from '@/components/Disclaimer';
import { useQuota } from '@/hooks/useQuota';

export default function HomePage() {
  const [homeTeam, setHomeTeam] = useState<Team | null>(null);
  const [awayTeam, setAwayTeam] = useState<Team | null>(null);
  const router = useRouter();
  const { remaining, limit } = useQuota();

  const canPredict = homeTeam && awayTeam && homeTeam.name !== awayTeam.name;

  function handlePredict() {
    if (!canPredict) return;
    const params = new URLSearchParams({
      home: homeTeam.name,
      away: awayTeam.name,
    });
    router.push(`/predict?${params.toString()}`);
  }

  return (
    <div className="flex flex-col min-h-screen px-4 py-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <h1 className="text-2xl font-black mb-1">
          <span className="text-[#e94560]">世界杯嘴替</span>
          <span className="text-white"> · AI预言家</span>
        </h1>
        <p className="text-xs text-gray-400">
          一顿分析猛如虎，一看结果... 哎哟不错哦！
        </p>
        <div className="mt-3">
          <QuotaBadge remaining={remaining} limit={limit} />
        </div>
      </motion.div>

      {/* Team Selectors */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-[#1a1a2e] rounded-2xl p-5 border border-gray-800"
      >
        <div className="text-center text-sm text-gray-400 mb-4">选择对阵双方</div>

        <div className="flex items-center gap-3">
          <TeamSelector
            value={homeTeam}
            onChange={setHomeTeam}
            excludeTeam={awayTeam?.name}
            label="主队"
          />

          <div className="text-xl font-black text-[#e94560] flex-shrink-0 pt-4">VS</div>

          <TeamSelector
            value={awayTeam}
            onChange={setAwayTeam}
            excludeTeam={homeTeam?.name}
            label="客队"
          />
        </div>

        <button
          onClick={handlePredict}
          disabled={!canPredict}
          className={`w-full mt-5 py-3.5 rounded-xl text-base font-bold transition-all active:scale-95 ${
            canPredict
              ? 'bg-gradient-to-r from-[#e94560] to-[#c62a47] text-white shadow-lg shadow-[#e94560]/20 hover:shadow-[#e94560]/40'
              : 'bg-gray-700 text-gray-500 cursor-not-allowed'
          }`}
        >
          {canPredict ? '🔮 开始预测' : '请选择两支不同的球队'}
        </button>
      </motion.div>

      {/* Feature Cards */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="mt-6 grid grid-cols-2 gap-3"
      >
        {[
          { emoji: '🤓', title: '数据快照库', desc: '本地快照优先，定向同步补新数据' },
          { emoji: '📊', title: '概率模型', desc: '先出胜平负核心结论' },
          { emoji: '🎙️', title: '趣味包装器', desc: '毒舌解说与金句后补齐' },
          { emoji: '🎨', title: '分享海报', desc: '可生成结果图直接转发' },
        ].map(({ emoji, title, desc }) => (
          <div key={title} className="bg-[#1a1a2e]/60 rounded-xl p-3 border border-gray-800/50">
            <div className="text-2xl mb-1">{emoji}</div>
            <div className="text-sm font-medium mb-0.5">{title}</div>
            <div className="text-xs text-gray-500">{desc}</div>
          </div>
        ))}
      </motion.div>

      {/* How it works */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.4 }}
        className="mt-6 bg-[#1a1a2e]/40 rounded-xl p-4 border border-gray-800/30"
      >
        <div className="text-sm font-medium text-gray-300 mb-2">🎮 怎么玩？</div>
        <ol className="text-xs text-gray-500 space-y-1.5">
          <li>1. 选择你想预测的两支球队</li>
          <li>2. 先读取本地比赛快照并快速算出概率</li>
          <li>3. 再补上让你笑出声的&ldquo;伪专业&rdquo;解说</li>
          <li>4. 生成海报分享到朋友圈，看朋友们的反应</li>
        </ol>
        <div className="text-xs text-gray-600 mt-2">
          每天 {limit} 次快速通道，之后 AI 会假装加班（但照样给你预测 😂）
        </div>
      </motion.div>

      <div className="mt-auto">
        <Disclaimer />
      </div>
    </div>
  );
}
