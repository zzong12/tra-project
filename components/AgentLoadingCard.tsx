'use client';

import { motion } from 'framer-motion';

interface Props {
  emoji: string;
  title: string;
  subtitle: string;
  color: string;
}

export default function AgentLoadingCard({ emoji, title, subtitle, color }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-xl border bg-[#1a1a2e] p-4"
      style={{ borderColor: `${color}33` }}
    >
      <div className="flex items-center gap-2">
        <span className="text-xl">{emoji}</span>
        <div className="flex-1">
          <div className="text-sm font-bold" style={{ color }}>{title}</div>
          <div className="text-[10px] text-gray-500">{subtitle}</div>
        </div>
        <div className="flex gap-1">
          <motion.span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: color }}
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: 0 }}
          />
          <motion.span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: color }}
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: 0.2 }}
          />
          <motion.span
            className="w-1.5 h-1.5 rounded-full"
            style={{ backgroundColor: color }}
            animate={{ opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: 0.4 }}
          />
        </div>
      </div>
      <motion.div
        className="mt-3 space-y-2"
        animate={{ opacity: [0.3, 0.6, 0.3] }}
        transition={{ duration: 2, repeat: Infinity }}
      >
        <div className="h-2.5 bg-gray-800 rounded-full w-full" />
        <div className="h-2.5 bg-gray-800 rounded-full w-3/4" />
        <div className="h-2.5 bg-gray-800 rounded-full w-1/2" />
      </motion.div>
      <div className="text-xs text-gray-600 mt-3 text-center italic">
        {title}正在分析中...
      </div>
    </motion.div>
  );
}
