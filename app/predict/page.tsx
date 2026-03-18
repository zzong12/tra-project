'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, Suspense } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TEAM_MAP } from '@/data/teams-list';
import { usePredict, type Phase } from '@/hooks/usePredict';
import { useQuota } from '@/hooks/useQuota';
import MatchVS from '@/components/MatchVS';
import ProbabilityBar from '@/components/ProbabilityBar';
import StarRating from '@/components/StarRating';
import TipCard from '@/components/TipCard';
import SharePoster from '@/components/SharePoster';
import FunWait from '@/components/FunWait';
import Disclaimer from '@/components/Disclaimer';
import AgentLoadingCard from '@/components/AgentLoadingCard';
import DataMinerPanel from '@/components/DataMinerPanel';
import ConspiracyPanel from '@/components/ConspiracyPanel';
import RoasterPanel from '@/components/RoasterPanel';

const PHASE_ORDER: Phase[] = ['agent-a', 'quant', 'agent-b', 'agent-c', 'agent-d', 'done'];

function phaseIndex(p: Phase): number {
  const idx = PHASE_ORDER.indexOf(p);
  return idx >= 0 ? idx : -1;
}

const AGENT_LOADING_CONFIG = {
  'agent-a': { emoji: '🤓', title: '数据搬运工', subtitle: 'Data Miner · 实时搜索数据中', color: '#4a9eff' },
  'agent-b': { emoji: '🕵️', title: '战术阴谋论者', subtitle: 'Conspiracy Theorist · 深度解读中', color: '#a855f7' },
  'agent-c': { emoji: '🎙️', title: '毒舌评论员', subtitle: 'The Roaster · 撰写毒舌报告', color: '#e94560' },
  'agent-d': { emoji: '🎨', title: '海报文案师', subtitle: 'Meme Lord · 提炼金句中', color: '#f5a623' },
};

function PredictContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { state, isLoading, startPrediction } = usePredict();
  const { deviceId, incrementLocal, refresh } = useQuota();

  const homeName = searchParams.get('home') || '';
  const awayName = searchParams.get('away') || '';
  const homeTeam = TEAM_MAP.get(homeName);
  const awayTeam = TEAM_MAP.get(awayName);

  useEffect(() => {
    if (!homeTeam || !awayTeam || !deviceId) return;
    if (state.phase !== 'idle') return;

    incrementLocal();
    startPrediction(homeName, awayName, deviceId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deviceId]);

  if (!homeTeam || !awayTeam) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <p className="text-gray-400 mb-4">未找到指定球队</p>
        <button onClick={() => router.push('/')} className="text-[#e94560] underline">
          返回首页
        </button>
      </div>
    );
  }

  const currentPhase = state.phase;
  const pi = phaseIndex(currentPhase);

  const isAgentALoading = currentPhase === 'agent-a' && !state.agentAData;
  const isAgentBLoading = (currentPhase === 'agent-b' || currentPhase === 'quant') && !state.agentBData;
  const isAgentCLoading = currentPhase === 'agent-c' && !state.agentCData;
  const isAgentDLoading = currentPhase === 'agent-d' && !state.poster;

  return (
    <div className="min-h-screen px-4 py-6">
      {/* Back button */}
      <button
        onClick={() => router.push('/')}
        className="text-sm text-gray-500 hover:text-gray-300 mb-4 flex items-center gap-1"
      >
        ← 返回
      </button>

      {/* VS Header */}
      <MatchVS homeTeam={homeTeam} awayTeam={awayTeam} />

      {/* Fun Wait (over limit) */}
      <AnimatePresence>
        {currentPhase === 'wait' && (
          <FunWait message={state.waitMessage} />
        )}
      </AnimatePresence>

      {/* Progress */}
      {currentPhase !== 'idle' && currentPhase !== 'wait' && currentPhase !== 'error' && currentPhase !== 'done' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-4"
        >
          <div className="text-xs text-gray-500 mb-2 text-center">
            四大智能体正在联手分析...
          </div>
          <div className="flex gap-1">
            {['agent-a', 'quant', 'agent-b', 'agent-c', 'agent-d'].map((phase, i) => {
              const reached = pi >= i;
              const active = PHASE_ORDER[i] === currentPhase;
              return (
                <motion.div
                  key={phase}
                  className={`h-1 flex-1 rounded-full ${
                    active ? 'bg-[#e94560]' : reached ? 'bg-green-500' : 'bg-gray-800'
                  }`}
                  animate={active ? { opacity: [0.5, 1, 0.5] } : {}}
                  transition={active ? { duration: 1.2, repeat: Infinity } : {}}
                />
              );
            })}
          </div>
        </motion.div>
      )}

      {/* Agent A: Loading */}
      <AnimatePresence>
        {isAgentALoading && (
          <motion.div exit={{ opacity: 0, height: 0, marginBottom: 0 }} className="mb-3">
            <AgentLoadingCard {...AGENT_LOADING_CONFIG['agent-a']} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Agent A: Data Miner Panel */}
      <AnimatePresence>
        {state.agentAData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-3"
          >
            <DataMinerPanel
              data={state.agentAData}
              homeTeamName={homeTeam.nameCn}
              awayTeamName={awayTeam.nameCn}
              homeFlag={homeTeam.flag}
              awayFlag={awayTeam.flag}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Probability Bar */}
      <AnimatePresence>
        {state.prediction && pi >= phaseIndex('quant') && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
          >
            <ProbabilityBar
              homeWin={state.prediction.homeWin}
              draw={state.prediction.draw}
              awayWin={state.prediction.awayWin}
              homeTeam={homeTeam.nameCn}
              awayTeam={awayTeam.nameCn}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Agent B: Loading */}
      <AnimatePresence>
        {isAgentBLoading && pi >= phaseIndex('agent-b') && (
          <motion.div exit={{ opacity: 0, height: 0, marginBottom: 0 }} className="mb-3">
            <AgentLoadingCard {...AGENT_LOADING_CONFIG['agent-b']} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Agent B: Conspiracy Panel */}
      <AnimatePresence>
        {state.agentBData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-3"
          >
            <ConspiracyPanel data={state.agentBData} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Agent C: Loading */}
      <AnimatePresence>
        {isAgentCLoading && (
          <motion.div exit={{ opacity: 0, height: 0, marginBottom: 0 }} className="mb-3">
            <AgentLoadingCard {...AGENT_LOADING_CONFIG['agent-c']} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Agent C: Roaster Panel */}
      <AnimatePresence>
        {state.agentCData && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-3"
          >
            <RoasterPanel
              data={state.agentCData}
              homeTeamName={homeTeam.nameCn}
              awayTeamName={awayTeam.nameCn}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Agent D: Loading */}
      <AnimatePresence>
        {isAgentDLoading && (
          <motion.div exit={{ opacity: 0, height: 0, marginBottom: 0 }} className="mb-3">
            <AgentLoadingCard {...AGENT_LOADING_CONFIG['agent-d']} />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Result Section */}
      <AnimatePresence>
        {currentPhase === 'done' && state.poster && state.prediction && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            {/* Winner & Stars */}
            <div className="bg-gradient-to-r from-[#e94560]/20 to-[#f5a623]/20 rounded-xl p-4 border border-[#e94560]/30 text-center mt-4">
              <div className="text-xs text-gray-400 mb-1">预言家的终极预测</div>
              <div className="text-2xl font-black mb-1">{state.poster.title}</div>
              <div className="text-sm text-gray-300 italic mb-2">&ldquo;{state.poster.quote}&rdquo;</div>
              <StarRating stars={state.poster.stars} />
              <div className="mt-2 text-sm">
                预测赢家: <span className="font-bold text-[#f5a623]">{state.poster.winner}</span>
                <span className="text-gray-500 ml-1">({state.prediction.margin})</span>
              </div>
            </div>

            {/* Share Poster */}
            <SharePoster
              homeTeam={homeTeam}
              awayTeam={awayTeam}
              prediction={state.prediction}
              poster={state.poster}
            />

            {/* Tip Card */}
            <TipCard />

            {/* Actions */}
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => {
                  refresh();
                  router.push('/');
                }}
                className="flex-1 bg-[#1a1a2e] border border-gray-700 rounded-xl py-3 text-sm
                  font-medium hover:border-gray-500 transition-colors active:scale-95"
              >
                🔄 再来一场
              </button>
              <button
                onClick={() => {
                  if (navigator.share) {
                    navigator.share({
                      title: `AI预言家: ${homeTeam.nameCn} vs ${awayTeam.nameCn}`,
                      text: `${state.poster?.quote || ''}`,
                      url: window.location.href,
                    }).catch(() => {});
                  }
                }}
                className="flex-1 bg-gradient-to-r from-[#e94560] to-[#c62a47] rounded-xl py-3
                  text-sm font-medium text-white active:scale-95"
              >
                📤 分享给好友
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Error State */}
      {currentPhase === 'error' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mt-4 text-center"
        >
          <div className="text-red-400 text-sm mb-2">😵 AI 预言家翻车了</div>
          <div className="text-xs text-gray-500 mb-3">{state.error}</div>
          <button
            onClick={() => {
              window.location.reload();
            }}
            className="text-sm text-[#e94560] underline"
          >
            重试一下
          </button>
        </motion.div>
      )}

      {/* Loading indicator */}
      {isLoading && currentPhase !== 'wait' && currentPhase !== 'error' && (
        <div className="text-center text-xs text-gray-600 mt-4">
          <motion.div
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            AI 智能体工作中...请耐心等待 ⏳
          </motion.div>
        </div>
      )}

      <Disclaimer />
    </div>
  );
}

export default function PredictPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-500">加载中...</div>
      </div>
    }>
      <PredictContent />
    </Suspense>
  );
}
