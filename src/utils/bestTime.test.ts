import { getBestTime, LOCAL_STORAGE_KEY, saveBestTime } from './bestTime';

const BEST_TIME = JSON.stringify({ bestTime: 264 });

function setStoredValue(value: string) {
  localStorage.setItem(LOCAL_STORAGE_KEY, value);
}

describe('bestTime', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses the namespaced remarkablegames storage key', () => {
    expect(LOCAL_STORAGE_KEY).toBe('org.remarkablegames.reaction-time-test');
  });

  describe('getBestTime', () => {
    it('returns null when no best time is stored', () => {
      expect(getBestTime()).toBeNull();
    });

    it('returns the best time from JSON', () => {
      setStoredValue(BEST_TIME);

      expect(getBestTime()).toBe(264);
    });

    it.each([
      { description: 'invalid JSON', value: 'fast' },
      { description: 'a JSON primitive', value: '264' },
      { description: 'null', value: 'null' },
      { description: 'a missing bestTime', value: '{"time":264}' },
      { description: 'a non-numeric bestTime', value: '{"bestTime":"264"}' },
      { description: 'an infinite bestTime', value: '{"bestTime":1e999}' },
      { description: 'a negative bestTime', value: '{"bestTime":-1}' },
    ])('returns null for $description', ({ value }) => {
      setStoredValue(value);

      expect(getBestTime()).toBeNull();
    });

    it('returns null when storage cannot be read', () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new Error('Storage is unavailable');
      });

      expect(getBestTime()).toBeNull();
    });
  });

  describe('saveBestTime', () => {
    it('saves the best time as JSON when none exists', () => {
      expect(saveBestTime(264)).toBe(264);
      expect(localStorage.getItem(LOCAL_STORAGE_KEY)).toBe(BEST_TIME);
      expect(getBestTime()).toBe(264);
    });

    it('replaces a slower best time', () => {
      setStoredValue(JSON.stringify({ bestTime: 300 }));

      expect(saveBestTime(264)).toBe(264);
      expect(localStorage.getItem(LOCAL_STORAGE_KEY)).toBe(BEST_TIME);
      expect(getBestTime()).toBe(264);
    });

    it('keeps an existing faster best time', () => {
      const storedValue = JSON.stringify({ bestTime: 200 });
      setStoredValue(storedValue);

      expect(saveBestTime(264)).toBe(200);
      expect(localStorage.getItem(LOCAL_STORAGE_KEY)).toBe(storedValue);
      expect(getBestTime()).toBe(200);
    });

    it('keeps the in-memory best time when storage cannot be written', () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new Error('Storage is unavailable');
      });

      expect(saveBestTime(264)).toBe(264);
    });
  });
});
