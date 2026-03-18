'use client';

import { motion } from 'framer-motion';

interface Props {
  agent: {
    emoji: string;
    name: string;
    title: string;
    color: string;
  };
  isActive: boolean;
  isComplete: boolean;
  text: string;
  isStreaming: boolean;
}

const agents = {
  'agent-a': { emoji: '🤓', name: 'Data Miner', title: '数据搬运工', color: '#4a9eff' },
  'agent-b': { emoji: '🕵️', name: 'Conspiracy Theorist', title: '战术阴谋论者', color: '#a855f7' },
  'agent-c': { emoji: '🎙️', name: 'The Roaster', title: '毒舌评论员', color: '#e94560' },
  'agent-d': { emoji: '🎨', name: 'Meme Lord', title: '海报文案师', color: '#f5a623' },
};

export type AgentKey = keyof typeof agents;
export { agents as AGENT_META };

export default function AgentStage({ agent, isActive, isComplete, text, isStreaming }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`rounded-xl p-4 mb-3 border transition-all ${
        isActive
          ? 'border-[var(--agent-color)] bg-[#1a1a2e] shadow-lg'
          : isComplete
          ? 'border-gray-700 bg-[#1a1a2e]/50'
          : 'border-gray-800 bg-[#0f0f1f] opacity-50'
      }`}
      style={{ '--agent-color': agent.color } as React.CSSProperties}
    >
      <div className="flex items-center gap-2 mb-2">
        <span className="text-2xl">{agent.emoji}</span>
        <div>
          <div className="text-sm font-bold" style={{ color: agent.color }}>
            {agent.title}
          </div>
          <div className="text-xs text-gray-500">{agent.name}</div>
        </div>
        {isActive && !isComplete && (
          <div className="ml-auto flex gap-1">
            <span className="w-1.5 h-1.5 bg-[var(--agent-color)] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
            <span className="w-1.5 h-1.5 bg-[var(--agent-color)] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
            <span className="w-1.5 h-1.5 bg-[var(--agent-color)] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
          </div>
        )}
        {isComplete && (
          <span className="ml-auto text-green-500 text-sm">✓</span>
        )}
      </div>

      {text && (
        <div className="text-sm text-gray-300 leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
          {text}
          {isStreaming && <span className="inline-block w-2 h-4 bg-white/70 ml-0.5 animate-pulse" />}
        </div>
      )}

      {isActive && !text && (
        <div className="text-sm text-gray-500 italic">
          {agent.title}正在思考中...
        </div>
      )}
    </motion.div>
  );
}
