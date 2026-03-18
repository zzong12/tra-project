'use client';

import { motion } from 'framer-motion';
import type { Team } from '@/data/teams-list';

interface Props {
  homeTeam: Team;
  awayTeam: Team;
}

export default function MatchVS({ homeTeam, awayTeam }: Props) {
  return (
    <div className="flex items-center justify-center gap-4 py-6">
      <motion.div
        initial={{ x: -50, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="text-center"
      >
        <div className="text-5xl mb-2">{homeTeam.flag}</div>
        <div className="text-sm font-bold">{homeTeam.nameCn}</div>
      </motion.div>

      <motion.div
        initial={{ scale: 0 }}
        animate={{ scale: 1 }}
        transition={{ delay: 0.2, type: 'spring', stiffness: 300 }}
        className="relative"
      >
        <div className="text-2xl font-black text-[#e94560] px-3">VS</div>
        <div className="absolute inset-0 bg-[#e94560] opacity-20 blur-xl rounded-full" />
      </motion.div>

      <motion.div
        initial={{ x: 50, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        className="text-center"
      >
        <div className="text-5xl mb-2">{awayTeam.flag}</div>
        <div className="text-sm font-bold">{awayTeam.nameCn}</div>
      </motion.div>
    </div>
  );
}
