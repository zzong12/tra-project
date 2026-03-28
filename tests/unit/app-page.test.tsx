import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import HomePage from '@/app/page';

const push = vi.fn();

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
}));

vi.mock('@/hooks/useQuota', () => ({
  useQuota: () => ({ remaining: 3, limit: 3 }),
}));

vi.mock('@/components/QuotaBadge', () => ({
  default: () => <div>quota</div>,
}));

vi.mock('@/components/Disclaimer', () => ({
  default: () => <div>disclaimer</div>,
}));

vi.mock('@/components/TeamSelector', () => ({
  default: ({ label, onChange }: { label: string; onChange: (team: { name: string; nameCn: string; flag: string; confederation: string }) => void }) => (
    <button
      onClick={() => onChange(label === '主队'
        ? { name: 'Argentina', nameCn: '阿根廷', flag: '🇦🇷', confederation: 'CONMEBOL' }
        : { name: 'Brazil', nameCn: '巴西', flag: '🇧🇷', confederation: 'CONMEBOL' })}
    >
      {label}
    </button>
  ),
}));

describe('HomePage', () => {
  it('keeps the CTA disabled until two different teams are chosen', () => {
    render(<HomePage />);
    expect(screen.getByRole('button', { name: '请选择两支不同的球队' })).toBeDisabled();
  });

  it('navigates to predict page after both teams are selected', () => {
    render(<HomePage />);
    fireEvent.click(screen.getByText('主队'));
    fireEvent.click(screen.getByText('客队'));

    return waitFor(() => {
      const submit = screen.getByRole('button', { name: '🔮 开始预测' });
      expect(submit).toBeEnabled();
      fireEvent.click(submit);
      expect(push).toHaveBeenCalledWith('/predict?home=Argentina&away=Brazil');
    });
  });
});
