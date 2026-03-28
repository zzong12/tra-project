import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import DataMinerPanel from '@/components/DataMinerPanel';

const panelData = {
  homeTeam: {
    fifaRank: 1,
    eloRating: 2001,
    dimensions: { attack: 90, defense: 88, midfield: 89, experience: 85, form: 84 },
    isReliable: true,
    keyPlayers: [
      { name: 'Lionel Messi', nameCn: '梅西', position: '前锋', status: 'normal' as const, statusText: '节奏控制稳定', highlight: '核心', searchKeywords: ['Messi', 'Argentina'] },
    ],
    allPlayers: [
      { name: 'Lionel Messi', nameCn: '梅西', position: '前锋', status: 'normal' as const, statusText: '节奏控制稳定', highlight: '核心', searchKeywords: ['Messi', 'Argentina'] },
      { name: 'Julian Alvarez', nameCn: '阿尔瓦雷斯', position: '前锋', status: 'fire' as const, statusText: '终结效率稳定', highlight: '终结点', searchKeywords: ['Julian Alvarez', 'Argentina'] },
    ],
    recentForm: 'WWWWW',
    style: '控球',
  },
  awayTeam: {
    fifaRank: 2,
    eloRating: 1988,
    dimensions: { attack: 87, defense: 84, midfield: 86, experience: 83, form: 82 },
    isReliable: true,
    keyPlayers: [
      { name: 'Vinicius Junior', nameCn: '维尼修斯', position: '前锋', status: 'fire' as const, statusText: '边路冲击力强', highlight: '爆点', searchKeywords: ['Vinicius Junior', 'Brazil'] },
    ],
    allPlayers: [
      { name: 'Vinicius Junior', nameCn: '维尼修斯', position: '前锋', status: 'fire' as const, statusText: '边路冲击力强', highlight: '爆点', searchKeywords: ['Vinicius Junior', 'Brazil'] },
      { name: 'Rodrygo', nameCn: '罗德里戈', position: '前锋', status: 'normal' as const, statusText: '跑位灵活', highlight: '副爆点', searchKeywords: ['Rodrygo', 'Brazil'] },
    ],
    recentForm: 'WWDWW',
    style: '反击',
  },
  h2h: {
    totalMatches: 8,
    homeWins: 4,
    draws: 2,
    awayWins: 2,
    isReliable: true,
    lastFiveResults: ['W', 'D', 'L', 'W', 'D'] as ('W' | 'D' | 'L')[],
    memorableMatch: '阿根廷与巴西多次上演经典强强对话。',
    allMatches: [
      { date: '2025-11-18', competition: '国际友谊赛', homeTeam: 'Argentina', awayTeam: 'Brazil', score: '2-1', perspectiveResult: 'W' as const },
      { date: '2024-09-10', competition: '邀请赛', homeTeam: 'Brazil', awayTeam: 'Argentina', score: '1-1', perspectiveResult: 'D' as const },
    ],
  },
  verdict: '快照数据可直接支撑本次判断。',
};

describe('DataMinerPanel', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('opens full history and player lookup flows', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      summary: '球员近况摘要',
      sources: [{ title: '搜索来源', url: 'https://example.com' }],
      searchUrl: 'https://bing.com',
    }), { status: 200 })));

    render(
      <DataMinerPanel
        data={panelData}
        homeTeamName="阿根廷"
        awayTeamName="巴西"
        homeFlag="🇦🇷"
        awayFlag="🇧🇷"
      />,
    );

    fireEvent.click(screen.getByText('查看全部交锋'));
    expect(screen.getByText('完整历史交锋')).toBeInTheDocument();
    expect(screen.getByText(/2025-11-18/)).toBeInTheDocument();

    fireEvent.click(screen.getByText('关闭'));
    fireEvent.click(screen.getAllByText('查看全队')[0]);
    expect(screen.getByText('阿根廷 全队球员')).toBeInTheDocument();

    fireEvent.click(screen.getAllByText('梅西')[1]);
    await waitFor(() => expect(screen.getByText('球员近况摘要')).toBeInTheDocument());
    expect(screen.getByText('打开外部搜索查看更多')).toBeInTheDocument();
  });

  it('auto-syncs head-to-head data when reliable records are missing', async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({
      h2h: {
        totalMatches: 12,
        homeWins: 5,
        draws: 3,
        awayWins: 4,
        isReliable: true,
        lastFiveResults: ['W', 'D', 'W', 'L', 'D'],
        memorableMatch: '同步后补齐了完整交锋。',
        allMatches: [
          { date: '2025-11-18', competition: '国际友谊赛', homeTeam: 'Argentina', awayTeam: 'Brazil', score: '2-1', perspectiveResult: 'W' },
        ],
      },
    }), { status: 200 }));
    vi.stubGlobal('fetch', fetchMock);

    render(
      <DataMinerPanel
        data={{
          ...panelData,
          h2h: {
            ...panelData.h2h,
            isReliable: false,
            allMatches: [],
          },
        }}
        homeTeamName="阿根廷"
        awayTeamName="巴西"
        homeFlag="🇦🇷"
        awayFlag="🇧🇷"
      />,
    );

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/head-to-head', expect.any(Object)));
    await waitFor(() => expect(screen.getByText('同步后补齐了完整交锋。')).toBeInTheDocument());
  });
});
