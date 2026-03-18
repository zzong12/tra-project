'use client';

import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  onClose: () => void;
}

export default function TipPopup({ onClose }: Props) {
  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        onClick={onClose}
      >
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          exit={{ scale: 0.8, opacity: 0 }}
          onClick={e => e.stopPropagation()}
          className="bg-[#1a1a2e] rounded-2xl p-6 max-w-sm w-full border border-gray-700"
        >
          <h3 className="text-lg font-bold text-center mb-2">感谢支持 AI 预言家 🙏</h3>
          <p className="text-sm text-gray-400 text-center mb-4">
            长按识别下方赞赏码，随意金额都是爱
          </p>

          <div className="bg-white rounded-xl p-4 flex items-center justify-center mb-4">
            <div className="text-center text-gray-800">
              <div className="text-6xl mb-2">🎁</div>
              <div className="text-sm">赞赏码图片</div>
              <div className="text-xs text-gray-500 mt-1">
                请将赞赏码图片放入<br />public/tip/ 目录
              </div>
            </div>
          </div>

          <p className="text-xs text-gray-500 text-center mb-4">
            提示：长按图片可识别赞赏码
          </p>

          <button
            onClick={onClose}
            className="w-full bg-gray-700 hover:bg-gray-600 rounded-xl py-3 text-sm
              font-medium transition-colors active:scale-95"
          >
            关闭
          </button>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
