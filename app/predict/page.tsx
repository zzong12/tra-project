'use client';

import { useSearchParams, useRouter } from 'next/navigation';
import { useEffect, useState, useCallback, Suspense } from 'react';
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
  'agent-a': { emoji: '🤓', title: '数据搬运工', subtitle: 'Data Miner · 本地快照装载中', color: '#4a9eff' },
  'agent-b': { emoji: '🕵️', title: '战术阴谋论者', subtitle: 'Entertainment Pack · 趣味内容加速生成', color: '#a855f7' },
  'agent-c': { emoji: '🎙️', title: '毒舌评论员', subtitle: 'The Roaster · 补充节目效果', color: '#e94560' },
  'agent-d': { emoji: '🎨', title: '海报文案师', subtitle: 'Poster · 输出分享文案', color: '#f5a623' },
};

function isWeChatBrowser(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /MicroMessenger/i.test(navigator.userAgent);
}

function PredictContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const { state, isLoading, startPrediction, loadResult } = usePredict();
  const { deviceId, incrementLocal, refresh } = useQuota();
  const [showShareTip, setShowShareTip] = useState(false);
  const [copySuccess, setCopySuccess] = useState(false);

  const resultId = searchParams.get('id');
  const homeName = searchParams.get('home') || '';
  const awayName = searchParams.get('away') || '';
  const homeTeam = TEAM_MAP.get(state.prediction?.homeTeam || homeName);
  const awayTeam = TEAM_MAP.get(state.prediction?.awayTeam || awayName);

  useEffect(() => {
    if (resultId) {
      if (state.phase === 'idle') {
        loadResult(resultId);
      }
      return;
    }

    if (!homeTeam || !awayTeam || !deviceId) return;
    if (state.phase !== 'idle') return;

    incrementLocal();
    startPrediction(homeName, awayName, deviceId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [deviceId, resultId]);

  useEffect(() => {
    if (state.phase === 'done' && state.resultId && !resultId) {
      const url = new URL(window.location.href);
      url.searchParams.delete('home');
      url.searchParams.delete('away');
      url.searchParams.set('id', state.resultId);
      window.history.replaceState(null, '', url.toString());
    }
  }, [state.phase, state.resultId, resultId]);

  const getShareUrl = useCallback(() => {
    if (state.resultId) {
      return `${window.location.origin}/predict?id=${state.resultId}`;
    }
    return window.location.href;
  }, [state.resultId]);

  const handleShare = useCallback(async () => {
    const shareUrl = getShareUrl();
    const shareTitle = homeTeam && awayTeam
      ? `AI预言家: ${homeTeam.nameCn} vs ${awayTeam.nameCn}`
      : '世界杯嘴替 · AI预言家';
    const shareText = state.poster?.quote || '来看看 AI 怎么预测比赛结果！';

    if (isWeChatBrowser()) {
      setShowShareTip(true);
      setTimeout(() => setShowShareTip(false), 3000);
      try {
        await navigator.clipboard.writeText(shareUrl);
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 2000);
      } catch {
        /* clipboard not available */
      }
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({ title: shareTitle, text: shareText, url: shareUrl });
        return;
      } catch { /* user cancelled or share failed */ }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopySuccess(true);
      setTimeout(() => setCopySuccess(false), 2000);
    } catch {
      /* fallback: do nothing */
    }
  }, [getShareUrl, homeTeam, awayTeam, state.poster]);

  if (!resultId && !homeTeam || !resultId && !awayTeam) {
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
  }

  if (resultId && state.phase === 'error') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4">
        <p className="text-gray-400 mb-2">😵 {state.error}</p>
        <button onClick={() => router.push('/')} className="text-[#e94560] underline">
          返回首页重新预测
        </button>
      </div>
    );
  }

  if (resultId && !homeTeam && !awayTeam && state.phase !== 'done') {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <motion.div
          animate={{ opacity: [0.3, 1, 0.3] }}
          transition={{ duration: 1.5, repeat: Infinity }}
          className="text-gray-500"
        >
          加载预测结果...
        </motion.div>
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
      <button
        onClick={() => router.push('/')}
        className="text-sm text-gray-500 hover:text-gray-300 mb-4 flex items-center gap-1"
      >
        ← 返回
      </button>

      {homeTeam && awayTeam && (
        <MatchVS homeTeam={homeTeam} awayTeam={awayTeam} />
      )}

      <AnimatePresence>
        {currentPhase === 'wait' && (
          <FunWait message={state.waitMessage} />
        )}
      </AnimatePresence>

      {currentPhase !== 'idle' && currentPhase !== 'wait' && currentPhase !== 'error' && currentPhase !== 'done' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="mb-4"
        >
          <div className="text-xs text-gray-500 mb-2 text-center">
            核心概率已优先计算，趣味内容正在补齐...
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

      <AnimatePresence>
        {isAgentALoading && (
          <motion.div exit={{ opacity: 0, height: 0, marginBottom: 0 }} className="mb-3">
            <AgentLoadingCard {...AGENT_LOADING_CONFIG['agent-a']} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {state.agentAData && homeTeam && awayTeam && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-3"
          >
            {(state.dataSyncedAt || state.dataVersion) && (
              <div className="mb-3 rounded-xl border border-cyan-500/20 bg-cyan-500/5 px-3 py-2 text-[11px] text-cyan-100">
                数据快照 {state.dataVersion ? `· ${state.dataVersion}` : ''} {state.dataSyncedAt ? `· 同步于 ${state.dataSyncedAt}` : ''}
              </div>
            )}
            {state.agentAData.hasReliableData === false && (
              <div className="mb-3 rounded-xl border border-yellow-500/20 bg-yellow-500/5 px-3 py-2 text-[11px] text-yellow-100">
                当前只完成了核心概率计算，详细球队、球员和交锋信息仍待同步。
              </div>
            )}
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

      <AnimatePresence>
        {state.prediction && homeTeam && awayTeam && pi >= phaseIndex('quant') && (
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

      <AnimatePresence>
        {isAgentBLoading && pi >= phaseIndex('agent-b') && (
          <motion.div exit={{ opacity: 0, height: 0, marginBottom: 0 }} className="mb-3">
            <AgentLoadingCard {...AGENT_LOADING_CONFIG['agent-b']} />
          </motion.div>
        )}
      </AnimatePresence>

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

      <AnimatePresence>
        {isAgentCLoading && (
          <motion.div exit={{ opacity: 0, height: 0, marginBottom: 0 }} className="mb-3">
            <AgentLoadingCard {...AGENT_LOADING_CONFIG['agent-c']} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {state.agentCData && homeTeam && awayTeam && (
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

      <AnimatePresence>
        {isAgentDLoading && (
          <motion.div exit={{ opacity: 0, height: 0, marginBottom: 0 }} className="mb-3">
            <AgentLoadingCard {...AGENT_LOADING_CONFIG['agent-d']} />
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {currentPhase === 'done' && state.poster && state.prediction && homeTeam && awayTeam && (
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            {state.funFallback && (
              <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-3 text-center text-xs text-yellow-200 mt-4">
                趣味解说已切到极速兜底文案，核心概率和数据结论不受影响。
              </div>
            )}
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

            <SharePoster
              homeTeam={homeTeam}
              awayTeam={awayTeam}
              prediction={state.prediction}
              poster={state.poster}
            />

            <TipCard />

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
                onClick={handleShare}
                className="flex-1 bg-gradient-to-r from-[#e94560] to-[#c62a47] rounded-xl py-3
                  text-sm font-medium text-white active:scale-95 relative"
              >
                {copySuccess ? '✅ 链接已复制' : '📤 分享给好友'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* WeChat share tip overlay */}
      <AnimatePresence>
        {showShareTip && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/70 flex flex-col items-end pt-4 pr-4"
            onClick={() => setShowShareTip(false)}
          >
            <div className="bg-white rounded-2xl p-5 max-w-[260px] text-center">
              <div className="text-4xl mb-2">↗️</div>
              <div className="text-gray-800 text-sm font-medium mb-1">
                点击右上角「...」按钮
              </div>
              <div className="text-gray-500 text-xs">
                选择「发送给朋友」或「分享到朋友圈」
              </div>
              <div className="text-green-600 text-xs mt-2">
                链接已复制到剪贴板，也可直接粘贴发送
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {currentPhase === 'error' && !resultId && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="bg-red-500/10 border border-red-500/30 rounded-xl p-4 mt-4 text-center"
        >
          <div className="text-red-400 text-sm mb-2">😵 AI 预言家翻车了</div>
          <div className="text-xs text-gray-500 mb-3">{state.error}</div>
          <button
            onClick={() => { window.location.reload(); }}
            className="text-sm text-[#e94560] underline"
          >
            重试一下
          </button>
        </motion.div>
      )}

      {isLoading && currentPhase !== 'wait' && currentPhase !== 'error' && currentPhase !== 'done' && (
        <div className="text-center text-xs text-gray-600 mt-4">
          <motion.div
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.5, repeat: Infinity }}
          >
            核心结果会优先返回，趣味解说随后补齐 ⏳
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
