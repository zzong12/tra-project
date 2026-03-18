'use client';

import { motion } from 'framer-motion';

interface Props {
  message: string;
}

const LOADING_EMOJIS = ['🔮', '⚽', '🤖', '📊', '🎯', '🧠'];

export default function FunWait({ message }: Props) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex flex-col items-center justify-center py-12"
    >
      <div className="flex gap-2 mb-6">
        {LOADING_EMOJIS.map((emoji, i) => (
          <motion.span
            key={i}
            className="text-2xl"
            animate={{ y: [0, -10, 0] }}
            transition={{ duration: 0.8, delay: i * 0.1, repeat: Infinity }}
          >
            {emoji}
          </motion.span>
        ))}
      </div>
      <p className="text-sm text-gray-400 text-center max-w-xs">{message}</p>
    </motion.div>
  );
}
