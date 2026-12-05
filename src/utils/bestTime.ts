export const LOCAL_STORAGE_KEY = 'org.remarkablegames.reaction-time-test';

interface BestTimeRecord {
  bestTime: number;
}

function isBestTimeRecord(value: unknown): value is BestTimeRecord {
  return (
    typeof value === 'object' &&
    value !== null &&
    'bestTime' in value &&
    typeof value.bestTime === 'number' &&
    Number.isFinite(value.bestTime) &&
    value.bestTime >= 0
  );
}

export function getBestTime(): number | null {
  try {
    const value = localStorage.getItem(LOCAL_STORAGE_KEY);

    if (value === null) {
      return null;
    }

    const data: unknown = JSON.parse(value);

    return isBestTimeRecord(data) ? data.bestTime : null;
  } catch {
    return null;
  }
}

export function saveBestTime(time: number): number {
  const bestTime = getBestTime();

  if (bestTime !== null && bestTime <= time) {
    return bestTime;
  }

  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ bestTime: time }));
  } catch {
    // Storage can be blocked or full; keep the in-memory best time.
  }

  return time;
}
