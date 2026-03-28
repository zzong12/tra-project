'use client';

import { useRef, useState } from 'react';
import Image from 'next/image';
import type { PredictionResult } from '@/lib/prediction/elo-engine';
import type { PosterData } from '@/lib/agents/agent-d-poster';
import type { Team } from '@/data/teams-list';

interface Props {
  homeTeam: Team;
  awayTeam: Team;
  prediction: PredictionResult;
  poster: PosterData;
}

export default function SharePoster({ homeTeam, awayTeam, prediction, poster }: Props) {
  const posterRef = useRef<HTMLDivElement>(null);
  const [generating, setGenerating] = useState(false);
  const [imageUrl, setImageUrl] = useState<string>('');

  async function generatePoster() {
    if (!posterRef.current) return;
    setGenerating(true);

    try {
      const html2canvas = (await import('html2canvas')).default;
      const canvas = await html2canvas(posterRef.current, {
        backgroundColor: '#0a0a1a',
        scale: 2,
        useCORS: true,
      });
      const url = canvas.toDataURL('image/png');
      setImageUrl(url);
    } catch {
      alert('海报生成失败，请长按页面截图分享');
    } finally {
      setGenerating(false);
    }
  }

  const stars = '⭐'.repeat(Math.min(5, Math.max(1, poster.stars)));

  return (
    <div className="mt-4">
      <button
        onClick={generatePoster}
        disabled={generating}
        className="w-full bg-gradient-to-r from-[#f5a623] to-[#e94560] rounded-xl py-3
          text-sm font-bold text-white active:scale-95 disabled:opacity-50"
      >
        {generating ? '🎨 生成中...' : '🖼️ 生成分享海报'}
      </button>

      {/* Hidden poster template for html2canvas */}
      <div className="overflow-hidden h-0">
        <div
          ref={posterRef}
          style={{
            width: '375px',
            padding: '32px 24px',
            background: 'linear-gradient(135deg, #0a0a1a 0%, #1a1a2e 50%, #2a1a3e 100%)',
            color: '#fff',
            fontFamily: '-apple-system, BlinkMacSystemFont, PingFang SC, sans-serif',
          }}
        >
          {/* Poster header */}
          <div style={{ textAlign: 'center', marginBottom: '24px' }}>
            <div style={{ fontSize: '14px', color: '#e94560', fontWeight: 'bold', letterSpacing: '2px' }}>
              世界杯嘴替 · AI预言家
            </div>
          </div>

          {/* VS */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '16px', marginBottom: '20px' }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '48px' }}>{homeTeam.flag}</div>
              <div style={{ fontSize: '14px', fontWeight: 'bold', marginTop: '4px' }}>{homeTeam.nameCn}</div>
            </div>
            <div style={{ fontSize: '24px', fontWeight: 900, color: '#e94560' }}>VS</div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '48px' }}>{awayTeam.flag}</div>
              <div style={{ fontSize: '14px', fontWeight: 'bold', marginTop: '4px' }}>{awayTeam.nameCn}</div>
            </div>
          </div>

          {/* Probability */}
          <div style={{ display: 'flex', height: '24px', borderRadius: '12px', overflow: 'hidden', marginBottom: '8px' }}>
            <div style={{ width: `${prediction.homeWin}%`, background: 'linear-gradient(90deg, #3b82f6, #60a5fa)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 'bold' }}>
              {prediction.homeWin}%
            </div>
            <div style={{ width: `${prediction.draw}%`, background: '#6b7280', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 'bold' }}>
              {prediction.draw}%
            </div>
            <div style={{ width: `${prediction.awayWin}%`, background: 'linear-gradient(90deg, #ef4444, #dc2626)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 'bold' }}>
              {prediction.awayWin}%
            </div>
          </div>

          {/* Title & Quote */}
          <div style={{ textAlign: 'center', margin: '20px 0', padding: '16px', background: 'rgba(233,69,96,0.15)', borderRadius: '12px', border: '1px solid rgba(233,69,96,0.3)' }}>
            <div style={{ fontSize: '20px', fontWeight: 900, marginBottom: '8px' }}>{poster.title}</div>
            <div style={{ fontSize: '13px', color: '#ccc', fontStyle: 'italic' }}>&ldquo;{poster.quote}&rdquo;</div>
            <div style={{ marginTop: '8px' }}>{stars}</div>
          </div>

          {/* Footer */}
          <div style={{ textAlign: 'center', marginTop: '20px' }}>
            <div style={{ fontSize: '11px', color: '#666' }}>
              AI 预测准确率约 51% · 比抛硬币强了 1 个百分点 · 纯属娱乐
            </div>
          </div>
        </div>
      </div>

      {/* Generated image modal */}
      {imageUrl && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setImageUrl('')}
        >
          <div onClick={e => e.stopPropagation()} className="max-w-sm w-full">
            <Image
              src={imageUrl}
              alt="分享海报"
              width={375}
              height={667}
              unoptimized
              className="w-full rounded-xl shadow-2xl"
            />
            <p className="text-center text-sm text-gray-400 mt-3">长按图片保存到相册</p>
            <button
              onClick={() => setImageUrl('')}
              className="w-full mt-3 bg-gray-700 rounded-xl py-3 text-sm font-medium"
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
