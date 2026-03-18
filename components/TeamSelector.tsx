'use client';

import { useState, useRef, useEffect } from 'react';
import { TEAMS, type Team } from '@/data/teams-list';

interface Props {
  value: Team | null;
  onChange: (team: Team) => void;
  excludeTeam?: string;
  label: string;
}

export default function TeamSelector({ value, onChange, excludeTeam, label }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = TEAMS.filter(t => {
    if (excludeTeam && t.name === excludeTeam) return false;
    if (!search) return true;
    return t.nameCn.includes(search) || t.name.toLowerCase().includes(search.toLowerCase());
  });

  return (
    <div ref={ref} className="relative flex-1">
      <div className="text-xs text-gray-400 mb-1 text-center">{label}</div>
      <button
        onClick={() => setOpen(!open)}
        className="w-full bg-[#1a1a2e] border border-gray-700 rounded-xl p-3 text-center
          hover:border-[#e94560] transition-colors active:scale-95"
      >
        {value ? (
          <div>
            <div className="text-3xl mb-1">{value.flag}</div>
            <div className="text-sm font-medium">{value.nameCn}</div>
          </div>
        ) : (
          <div className="text-gray-500 py-2">
            <div className="text-2xl mb-1">🏳️</div>
            <div className="text-sm">选择球队</div>
          </div>
        )}
      </button>

      {open && (
        <div className="absolute z-50 top-full mt-1 left-0 right-0 bg-[#1a1a2e] border border-gray-700
          rounded-xl shadow-2xl max-h-64 overflow-hidden">
          <div className="p-2 border-b border-gray-700">
            <input
              type="text"
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="搜索球队..."
              className="w-full bg-[#0a0a1a] border border-gray-600 rounded-lg px-3 py-2 text-sm
                focus:outline-none focus:border-[#e94560]"
              autoFocus
            />
          </div>
          <div className="overflow-y-auto max-h-48">
            {filtered.map(team => (
              <button
                key={team.name}
                onClick={() => {
                  onChange(team);
                  setOpen(false);
                  setSearch('');
                }}
                className="w-full px-3 py-2 text-left flex items-center gap-2 hover:bg-[#2a2a4e]
                  active:bg-[#3a3a5e] transition-colors text-sm"
              >
                <span className="text-lg">{team.flag}</span>
                <span>{team.nameCn}</span>
                <span className="text-gray-500 text-xs ml-auto">{team.confederation}</span>
              </button>
            ))}
            {filtered.length === 0 && (
              <div className="px-3 py-4 text-center text-gray-500 text-sm">没找到</div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
