import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import RoasterPanel from '@/components/RoasterPanel';

const data = {
  headline: '这场球的主线很简单，阿根廷更稳，巴西更炸。',
  sections: [
    { title: '分析', content: '阿根廷的中后场衔接更完整，比赛容错更高。', type: 'analysis' as const, targetTeam: 'home' as const },
    { title: '结论', content: '如果节奏进入阵地战，阿根廷赢面更大。', type: 'verdict' as const },
    { title: '毒舌', content: '巴西想靠边路一把梭，失手就容易被反咬。', type: 'roast' as const, targetTeam: 'away' as const },
    { title: '捧杀', content: '阿根廷一旦过于控节奏，也可能把机会拖没。', type: 'hype' as const, targetTeam: 'home' as const },
  ],
  goldenQuotes: ['先稳住，再下嘴。', '巴西的爆点是真爆，风险也是真大。'],
  selfRoast: '嘴很硬，锅不背。',
};

describe('RoasterPanel', () => {
  it('keeps the default view concise and expands on demand', async () => {
    render(<RoasterPanel data={data} homeTeamName="阿根廷" awayTeamName="巴西" />);

    expect(screen.getByText('这场球的主线很简单，阿根廷更稳，巴西更炸。')).toBeInTheDocument();
    expect(screen.getByText(/先稳住，再下嘴。/)).toBeInTheDocument();
    expect(screen.queryByText('巴西的爆点是真爆，风险也是真大。')).not.toBeInTheDocument();

    fireEvent.click(screen.getByText('展开毒舌完整版'));
    expect(screen.getByText(/巴西的爆点是真爆，风险也是真大。/)).toBeInTheDocument();

    fireEvent.click(screen.getByText('收起完整版'));
    await waitFor(() => {
      expect(screen.queryByText(/巴西的爆点是真爆，风险也是真大。/)).not.toBeInTheDocument();
    });
  });
});
