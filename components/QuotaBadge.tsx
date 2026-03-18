'use client';

interface Props {
  remaining: number;
  limit: number;
}

export default function QuotaBadge({ remaining, limit }: Props) {
  const color = remaining > 0
    ? 'bg-green-500/20 text-green-400 border-green-500/30'
    : 'bg-orange-500/20 text-orange-400 border-orange-500/30';

  return (
    <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs border ${color}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${remaining > 0 ? 'bg-green-400' : 'bg-orange-400'}`} />
      <span>
        今日剩余 <strong>{remaining}</strong>/{limit} 次快速通道
      </span>
    </div>
  );
}
