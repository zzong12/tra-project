'use client';

import { useState } from 'react';
import TipPopup from './TipPopup';

const TIP_QUOTES = [
  "觉得这波分析够骚？赏个一块让 AI 继续发疯 🤪",
  "预言家说：打赏的人今晚看球不会输！（不是）⚽",
  "本次预测消耗算力约 0.3 元，你的赞赏让 AI 不用去送外卖 🛵",
  "如果预测对了，请赏一杯奶茶；如果错了...也赏一杯安慰 AI 🧋",
  "打赏不能提高预测准确率，但能让 AI 今天更嘴替 🎙️",
  "足球是圆的，赞赏码也是圆的（不是），反正都扫一扫嘛 😏",
];

export default function TipCard() {
  const [showPopup, setShowPopup] = useState(false);
  const [quote] = useState(() => TIP_QUOTES[Math.floor(Math.random() * TIP_QUOTES.length)]);

  return (
    <>
      <div className="bg-gradient-to-r from-[#1a1a2e] to-[#2a1a3e] rounded-xl p-4 border border-gray-700 mt-4">
        <div className="text-center">
          <div className="text-sm text-gray-300 mb-3">{quote}</div>
          <div className="flex gap-2 justify-center">
            {[
              { label: '请喝水 💧', amount: '1元' },
              { label: '请喝咖啡 ☕', amount: '2元' },
              { label: '请吃饭 🍜', amount: '5元' },
            ].map(({ label, amount }) => (
              <button
                key={amount}
                onClick={() => setShowPopup(true)}
                className="bg-[#e94560]/20 hover:bg-[#e94560]/30 border border-[#e94560]/40
                  rounded-lg px-3 py-2 text-sm transition-colors active:scale-95"
              >
                <div className="font-medium">{label}</div>
                <div className="text-xs text-gray-400">{amount}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {showPopup && <TipPopup onClose={() => setShowPopup(false)} />}
    </>
  );
}
