'use client';

import { motion } from 'framer-motion';

interface Props {
  homeWin: number;
  draw: number;
  awayWin: number;
  homeTeam: string;
  awayTeam: string;
}

export default function ProbabilityBar({ homeWin, draw, awayWin, homeTeam, awayTeam }: Props) {
  return (
    <div className="my-4">
      <div className="flex justify-between text-xs text-gray-400 mb-2">
        <span>{homeTeam}</span>
        <span>平局</span>
        <span>{awayTeam}</span>
      </div>

      <div className="flex h-8 rounded-full overflow-hidden bg-gray-800">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${homeWin}%` }}
          transition={{ duration: 1, ease: 'easeOut' }}
          className="bg-gradient-to-r from-blue-600 to-blue-500 flex items-center justify-center"
        >
          {homeWin > 15 && (
            <span className="text-xs font-bold text-white">{homeWin}%</span>
          )}
        </motion.div>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${draw}%` }}
          transition={{ duration: 1, ease: 'easeOut', delay: 0.2 }}
          className="bg-gradient-to-r from-gray-500 to-gray-400 flex items-center justify-center"
        >
          {draw > 15 && (
            <span className="text-xs font-bold text-white">{draw}%</span>
          )}
        </motion.div>
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${awayWin}%` }}
          transition={{ duration: 1, ease: 'easeOut', delay: 0.4 }}
          className="bg-gradient-to-r from-red-500 to-red-600 flex items-center justify-center"
        >
          {awayWin > 15 && (
            <span className="text-xs font-bold text-white">{awayWin}%</span>
          )}
        </motion.div>
      </div>

      <div className="flex justify-between text-xs mt-1">
        <span className="text-blue-400">{homeWin}%</span>
        <span className="text-gray-400">{draw}%</span>
        <span className="text-red-400">{awayWin}%</span>
      </div>
    </div>
  );
}
