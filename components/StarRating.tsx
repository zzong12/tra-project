'use client';

interface Props {
  stars: number;
  label?: string;
}

export default function StarRating({ stars, label = '预测信心指数' }: Props) {
  const clamped = Math.min(5, Math.max(1, Math.round(stars)));
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-400">{label}</span>
      <div className="flex gap-0.5">
        {Array.from({ length: 5 }).map((_, i) => (
          <span key={i} className={`text-lg ${i < clamped ? 'opacity-100' : 'opacity-20'}`}>
            ⭐
          </span>
        ))}
      </div>
    </div>
  );
}
