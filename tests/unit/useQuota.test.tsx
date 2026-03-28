import { render, screen, waitFor } from '@testing-library/react';
import { useQuota } from '@/hooks/useQuota';

vi.mock('@/hooks/useDeviceId', () => ({
  useDeviceId: () => 'device-1',
}));

function HookHarness() {
  const { remaining, count, isOverLimit, incrementLocal, refresh } = useQuota();

  return (
    <div>
      <button onClick={incrementLocal}>increment</button>
      <button onClick={() => { void refresh(); }}>refresh</button>
      <div data-testid="count">{count}</div>
      <div data-testid="remaining">{remaining}</div>
      <div data-testid="over">{String(isOverLimit)}</div>
    </div>
  );
}

describe('useQuota', () => {
  it('hydrates quota from the API', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
      count: 1,
      remaining: 2,
      limit: 3,
      isOverLimit: false,
    }), { status: 200 })));

    render(<HookHarness />);
    await waitFor(() => expect(screen.getByTestId('remaining')).toHaveTextContent('2'));
    expect(screen.getByTestId('count')).toHaveTextContent('1');
  });

  it('falls back to localStorage when API refresh fails', async () => {
    localStorage.setItem('wc-roaster-quota', JSON.stringify({
      date: new Date().toISOString().slice(0, 10),
      count: 3,
    }));
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    render(<HookHarness />);
    await waitFor(() => expect(screen.getByTestId('over')).toHaveTextContent('true'));
    expect(screen.getByTestId('remaining')).toHaveTextContent('0');
  });
});
