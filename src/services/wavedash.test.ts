import {
  fetchWavedashBestTime,
  getAchievementsForBestTime,
  getSdk,
  resetWavedashStateForTesting,
  syncNewBestTime,
} from './wavedash';

const mockSdk = {
  getOrCreateLeaderboard: vi.fn(),
  getMyLeaderboardEntries: vi.fn(),
  uploadLeaderboardScore: vi.fn(),
  setAchievement: vi.fn(),
  storeStats: vi.fn(),
};

function installSdk(sdk: unknown) {
  (window as unknown as { Wavedash?: unknown }).Wavedash = sdk;
}

function uninstallSdk() {
  delete (window as unknown as { Wavedash?: unknown }).Wavedash;
}

describe('wavedash service', () => {
  beforeEach(() => {
    resetWavedashStateForTesting();
    mockSdk.getOrCreateLeaderboard.mockReset();
    mockSdk.getMyLeaderboardEntries.mockReset();
    mockSdk.uploadLeaderboardScore.mockReset();
    mockSdk.setAchievement.mockReset();
    mockSdk.storeStats.mockReset();
  });

  afterEach(() => {
    uninstallSdk();
  });

  describe('getSdk', () => {
    it('returns the window.Wavedash global when available', () => {
      installSdk(mockSdk);

      expect(getSdk()).toBe(mockSdk);
    });

    it('returns null when window.Wavedash is undefined', () => {
      uninstallSdk();
      resetWavedashStateForTesting();

      expect(getSdk()).toBeNull();
    });
  });

  describe('fetchWavedashBestTime', () => {
    it('returns null when window.Wavedash is undefined', async () => {
      uninstallSdk();
      resetWavedashStateForTesting();

      expect(await fetchWavedashBestTime()).toBeNull();
    });

    it('returns null when leaderboard creation fails', async () => {
      installSdk(mockSdk);
      mockSdk.getOrCreateLeaderboard.mockRejectedValue(new Error('boom'));

      expect(await fetchWavedashBestTime()).toBeNull();
    });

    it('returns null when entries fetch is unsuccessful', async () => {
      installSdk(mockSdk);
      mockSdk.getOrCreateLeaderboard.mockResolvedValue({
        success: true,
        data: { id: 'leaderboard-1' },
      });
      mockSdk.getMyLeaderboardEntries.mockResolvedValue({
        success: false,
        data: null,
        message: 'not found',
      });

      expect(await fetchWavedashBestTime()).toBeNull();
    });

    it('returns null for empty entries', async () => {
      installSdk(mockSdk);
      mockSdk.getOrCreateLeaderboard.mockResolvedValue({
        success: true,
        data: { id: 'leaderboard-1' },
      });
      mockSdk.getMyLeaderboardEntries.mockResolvedValue({
        success: true,
        data: [],
      });

      expect(await fetchWavedashBestTime()).toBeNull();
    });

    it('returns the lowest score from entries', async () => {
      installSdk(mockSdk);
      mockSdk.getOrCreateLeaderboard.mockResolvedValue({
        success: true,
        data: { id: 'leaderboard-1' },
      });
      mockSdk.getMyLeaderboardEntries.mockResolvedValue({
        success: true,
        data: [{ score: 300 }, { score: 200 }, { score: 250 }],
      });

      expect(await fetchWavedashBestTime()).toBe(200);
    });

    it('ignores entries with invalid scores', async () => {
      installSdk(mockSdk);
      mockSdk.getOrCreateLeaderboard.mockResolvedValue({
        success: true,
        data: { id: 'leaderboard-1' },
      });
      mockSdk.getMyLeaderboardEntries.mockResolvedValue({
        success: true,
        data: [{ score: -1 }, { score: 200 }, { score: NaN }],
      });

      expect(await fetchWavedashBestTime()).toBe(200);
    });

    it('returns null when entries fetch throws', async () => {
      installSdk(mockSdk);
      mockSdk.getOrCreateLeaderboard.mockResolvedValue({
        success: true,
        data: { id: 'leaderboard-1' },
      });
      mockSdk.getMyLeaderboardEntries.mockRejectedValue(new Error('boom'));

      expect(await fetchWavedashBestTime()).toBeNull();
    });
  });

  describe('getAchievementsForBestTime', () => {
    it('returns first_best only for times at or above 300ms', () => {
      expect(getAchievementsForBestTime(300)).toEqual(['first_best']);
      expect(getAchievementsForBestTime(500)).toEqual(['first_best']);
    });

    it('returns sub_300ms and first_best for times under 300ms but at or above 200ms', () => {
      expect(getAchievementsForBestTime(299)).toEqual([
        'sub_300ms',
        'first_best',
      ]);
      expect(getAchievementsForBestTime(250)).toEqual([
        'sub_300ms',
        'first_best',
      ]);
      expect(getAchievementsForBestTime(200)).toEqual([
        'sub_300ms',
        'first_best',
      ]);
    });

    it('returns sub_200ms, sub_300ms, first_best for times under 200ms but at or above 100ms', () => {
      expect(getAchievementsForBestTime(199)).toEqual([
        'sub_200ms',
        'sub_300ms',
        'first_best',
      ]);
      expect(getAchievementsForBestTime(150)).toEqual([
        'sub_200ms',
        'sub_300ms',
        'first_best',
      ]);
    });

    it('returns sub_100ms, sub_200ms, sub_300ms, first_best for times under 100ms', () => {
      expect(getAchievementsForBestTime(99)).toEqual([
        'sub_100ms',
        'sub_200ms',
        'sub_300ms',
        'first_best',
      ]);
      expect(getAchievementsForBestTime(50)).toEqual([
        'sub_100ms',
        'sub_200ms',
        'sub_300ms',
        'first_best',
      ]);
    });
  });

  describe('syncNewBestTime', () => {
    it('does nothing when window.Wavedash is undefined', () => {
      uninstallSdk();
      resetWavedashStateForTesting();

      expect(() => {
        syncNewBestTime(100);
      }).not.toThrow();
      expect(mockSdk.uploadLeaderboardScore).not.toHaveBeenCalled();
    });

    it('ignores invalid scores', () => {
      installSdk(mockSdk);

      expect(() => {
        syncNewBestTime(-1);
      }).not.toThrow();
      expect(() => {
        syncNewBestTime(NaN);
      }).not.toThrow();
      expect(() => {
        syncNewBestTime(Infinity);
      }).not.toThrow();

      expect(mockSdk.uploadLeaderboardScore).not.toHaveBeenCalled();
    });

    it('creates leaderboard and uploads score on first best time', async () => {
      installSdk(mockSdk);
      mockSdk.getOrCreateLeaderboard.mockResolvedValue({
        success: true,
        data: { id: 'leaderboard-1' },
      });

      syncNewBestTime(264);

      await vi.waitFor(() => {
        expect(mockSdk.getOrCreateLeaderboard).toHaveBeenCalledWith(
          'best-reaction-time',
          0,
          2,
        );
      });

      await vi.waitFor(() => {
        expect(mockSdk.uploadLeaderboardScore).toHaveBeenCalledWith(
          'leaderboard-1',
          264,
          true,
        );
      });
    });

    it('reuses cached leaderboard id without re-fetching on subsequent calls', async () => {
      installSdk(mockSdk);
      mockSdk.getOrCreateLeaderboard.mockResolvedValue({
        success: true,
        data: { id: 'leaderboard-1' },
      });

      syncNewBestTime(264);

      await vi.waitFor(() => {
        expect(mockSdk.uploadLeaderboardScore).toHaveBeenCalledTimes(1);
      });

      expect(mockSdk.getOrCreateLeaderboard).toHaveBeenCalledTimes(1);

      mockSdk.getOrCreateLeaderboard.mockClear();

      syncNewBestTime(200);

      await vi.waitFor(() => {
        expect(mockSdk.uploadLeaderboardScore).toHaveBeenCalledTimes(2);
      });

      expect(mockSdk.getOrCreateLeaderboard).not.toHaveBeenCalled();
      expect(mockSdk.uploadLeaderboardScore).toHaveBeenNthCalledWith(
        2,
        'leaderboard-1',
        200,
        true,
      );
    });

    it('does not upload when leaderboard creation fails', async () => {
      installSdk(mockSdk);
      mockSdk.getOrCreateLeaderboard.mockRejectedValue(new Error('boom'));

      syncNewBestTime(264);

      await Promise.resolve();

      expect(mockSdk.uploadLeaderboardScore).not.toHaveBeenCalled();
    });

    it('does not upload when leaderboard response is unsuccessful', async () => {
      installSdk(mockSdk);
      mockSdk.getOrCreateLeaderboard.mockResolvedValue({
        success: false,
        data: null,
        message: 'not found',
      });

      syncNewBestTime(264);

      await Promise.resolve();

      expect(mockSdk.uploadLeaderboardScore).not.toHaveBeenCalled();
    });

    it('does not throw when upload fails', () => {
      installSdk(mockSdk);
      mockSdk.getOrCreateLeaderboard.mockResolvedValue({
        success: true,
        data: { id: 'leaderboard-1' },
      });
      mockSdk.uploadLeaderboardScore.mockRejectedValue(new Error('boom'));

      expect(() => {
        syncNewBestTime(264);
      }).not.toThrow();
    });

    it('sets achievements when new best qualifies', async () => {
      installSdk(mockSdk);
      mockSdk.getOrCreateLeaderboard.mockResolvedValue({
        success: true,
        data: { id: 'leaderboard-1' },
      });

      syncNewBestTime(50);

      await Promise.resolve();

      expect(mockSdk.setAchievement).toHaveBeenCalledWith('sub_100ms');
      expect(mockSdk.setAchievement).toHaveBeenCalledWith('sub_200ms');
      expect(mockSdk.setAchievement).toHaveBeenCalledWith('sub_300ms');
      expect(mockSdk.setAchievement).toHaveBeenCalledWith('first_best');
      expect(mockSdk.storeStats).toHaveBeenCalled();
    });

    it('does not throw when achievement setting fails', () => {
      installSdk(mockSdk);
      mockSdk.getOrCreateLeaderboard.mockResolvedValue({
        success: true,
        data: { id: 'leaderboard-1' },
      });
      mockSdk.setAchievement.mockImplementation(() => {
        throw new Error('boom');
      });

      expect(() => {
        syncNewBestTime(150);
      }).not.toThrow();
    });
  });
});
