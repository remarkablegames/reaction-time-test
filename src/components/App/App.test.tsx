import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { resetWavedashStateForTesting } from 'src/services/wavedash';
import { getBestTime, LOCAL_STORAGE_KEY } from 'src/utils/bestTime';

import { App } from '.';

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  resetWavedashStateForTesting();
  delete (window as unknown as { Wavedash?: unknown }).Wavedash;
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('App', () => {
  it('renders the idle state with empty statistics', () => {
    render(<App />);

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: 'Reaction Time Test',
      }),
    ).toBeVisible();
    expect(
      screen.getByRole('button', { name: /click to start/i }),
    ).toBeVisible();
    expect(screen.getByText('Session attempts')).toBeVisible();
    expect(screen.getByText('Personal best')).toBeVisible();
    expect(screen.getByText('Session average')).toBeVisible();
    expect(screen.getAllByText('—')).toHaveLength(2);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Click to start the reaction time test.',
    );
  });

  it('warns when clicked too soon without recording an attempt', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /click to start/i }));

    const waitingBoard = screen.getByRole('button', {
      name: /wait for green/i,
    });
    expect(waitingBoard).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Wait for the board to turn green.',
    );

    await user.click(waitingBoard);

    expect(screen.getByRole('button', { name: /too soon/i })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Too soon! Click to try again.',
    );
    expect(screen.getByText('0')).toBeVisible();
    expect(getBestTime()).toBeNull();

    await user.click(screen.getByRole('button', { name: /too soon/i }));
    expect(
      screen.getByRole('button', { name: /wait for green/i }),
    ).toBeVisible();
  });

  it('measures reaction times, rates them, and keeps the best time', () => {
    let now = 0;

    vi.useFakeTimers();
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    render(<App />);

    fireEvent.click(screen.getByRole('button', { name: /click to start/i }));

    const turnGreen = (time: number) => {
      now = time;
      act(() => {
        vi.advanceTimersByTime(3_000);
      });
    };

    turnGreen(1_000);
    expect(screen.getByRole('button', { name: /click!/i })).toBeVisible();
    expect(screen.getByRole('status')).toHaveTextContent('Click now!');

    now = 1_264;
    fireEvent.pointerDown(screen.getByRole('button', { name: /click!/i }), {
      button: 0,
    });
    now = 1_500;
    fireEvent.click(screen.getByRole('button', { name: /264 ms/i }), {
      detail: 1,
    });

    expect(screen.getByRole('button', { name: /264 ms/i })).toBeVisible();
    expect(screen.getByText('Quick')).toBeVisible();
    expect(
      screen.getByText('About the reaction speed of a typical 30-year-old.'),
    ).toBeVisible();
    expect(screen.getByText('New personal best!')).toBeVisible();
    expect(screen.getAllByText('264 ms')).toHaveLength(3);
    expect(screen.getByText('1')).toBeVisible();
    expect(getBestTime()).toBe(264);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Reaction time: 264 milliseconds. Quick. About the reaction speed of a typical 30-year-old. New personal best!',
    );

    fireEvent.click(screen.getByRole('button', { name: /264 ms/i }));

    turnGreen(2_000);
    now = 2_320;
    fireEvent.click(screen.getByRole('button', { name: /click!/i }));

    expect(screen.getByRole('button', { name: /320 ms/i })).toBeVisible();
    expect(screen.getByText('Steady')).toBeVisible();
    expect(
      screen.getByText('About the reaction speed of a typical 40-year-old.'),
    ).toBeVisible();
    expect(screen.queryByText('New personal best!')).not.toBeInTheDocument();
    expect(screen.getByText('264 ms')).toBeVisible();
    expect(screen.getByText('292 ms')).toBeVisible();
    expect(screen.getByText('320 ms')).toBeVisible();
    expect(screen.getByText('2')).toBeVisible();
    expect(getBestTime()).toBe(264);
    expect(screen.getByRole('status')).toHaveTextContent(
      'Reaction time: 320 milliseconds. Steady.',
    );
  });

  it('ignores non-primary pointer buttons', () => {
    render(<App />);

    fireEvent.pointerDown(
      screen.getByRole('button', { name: /click to start/i }),
      { button: 2 },
    );

    expect(
      screen.getByRole('button', { name: /click to start/i }),
    ).toBeVisible();
  });

  it('starts a round with the keyboard', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.tab();
    expect(
      screen.getByRole('button', { name: /click to start/i }),
    ).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(
      screen.getByRole('button', { name: /wait for green/i }),
    ).toBeVisible();
  });

  it('clears the pending timer on unmount', async () => {
    const user = userEvent.setup();
    const clearTimeoutSpy = vi.spyOn(globalThis, 'clearTimeout');
    const { unmount } = render(<App />);

    await user.click(screen.getByRole('button', { name: /click to start/i }));
    clearTimeoutSpy.mockClear();
    unmount();

    expect(clearTimeoutSpy).toHaveBeenCalled();
  });

  it('loads the personal best from localStorage', () => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ bestTime: 187 }));

    render(<App />);

    expect(screen.getByText('187 ms')).toBeVisible();
    expect(
      screen.getByRole('button', { name: /click to start/i }),
    ).toBeVisible();
  });

  it('replaces a saved personal best with a faster result', () => {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ bestTime: 300 }));

    let now = 0;

    vi.useFakeTimers();
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vi.spyOn(Math, 'random').mockReturnValue(0);

    render(<App />);

    expect(screen.getByText('300 ms')).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: /click to start/i }));

    now = 1_000;
    act(() => {
      vi.advanceTimersByTime(3_000);
    });

    now = 1_264;
    fireEvent.click(screen.getByRole('button', { name: /click!/i }));

    expect(screen.getByText('New personal best!')).toBeVisible();
    expect(screen.getAllByText('264 ms')).toHaveLength(3);
    expect(getBestTime()).toBe(264);
  });

  it('syncs better best time from Wavedash into localStorage on mount', async () => {
    const mockSdk = {
      getOrCreateLeaderboard: vi.fn().mockResolvedValue({
        success: true,
        data: { id: 'leaderboard-1' },
      }),
      getMyLeaderboardEntries: vi.fn().mockResolvedValue({
        success: true,
        data: [{ score: 150 }],
      }),
    };

    (window as unknown as { Wavedash?: unknown }).Wavedash = mockSdk;

    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ bestTime: 300 }));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('150 ms')).toBeVisible();
    });

    expect(getBestTime()).toBe(150);

    delete (window as unknown as { Wavedash?: unknown }).Wavedash;
  });

  it('keeps local best time when Wavedash is worse', async () => {
    const mockSdk = {
      getOrCreateLeaderboard: vi.fn().mockResolvedValue({
        success: true,
        data: { id: 'leaderboard-1' },
      }),
      getMyLeaderboardEntries: vi.fn().mockResolvedValue({
        success: true,
        data: [{ score: 300 }],
      }),
    };

    (window as unknown as { Wavedash?: unknown }).Wavedash = mockSdk;

    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ bestTime: 200 }));

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText('200 ms')).toBeVisible();
    });

    expect(getBestTime()).toBe(200);

    delete (window as unknown as { Wavedash?: unknown }).Wavedash;
  });
});
