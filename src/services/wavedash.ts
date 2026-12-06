import type {
  LeaderboardDisplayType,
  LeaderboardId,
  LeaderboardSortOrder,
  WavedashSDK,
} from '@wvdsh/sdk-js';

const LEADERBOARD_NAME = 'best-reaction-time';
const LEADERBOARD_SORT_ORDER: LeaderboardSortOrder = 0;
const LEADERBOARD_DISPLAY_TYPE: LeaderboardDisplayType = 2;

type AchievementId = 'first_best' | 'sub_300ms' | 'sub_200ms' | 'sub_100ms';

const ACHIEVEMENT_THRESHOLDS: Record<AchievementId, number> = {
  first_best: 0,
  sub_300ms: 300,
  sub_200ms: 200,
  sub_100ms: 100,
};

let sdk: WavedashSDK | null = null;
let leaderboardId: LeaderboardId | null = null;

export function getSdk(): WavedashSDK | null {
  if (sdk !== null) {
    return sdk;
  }

  const globalSdk = (window as unknown as { Wavedash?: WavedashSDK }).Wavedash;

  sdk = globalSdk ?? null;

  return sdk;
}

function isNumericLeaderboardScore(score: number): boolean {
  return typeof score === 'number' && Number.isFinite(score) && score >= 0;
}

export function getAchievementsForBestTime(bestTime: number): AchievementId[] {
  const achievements: AchievementId[] = [];

  if (bestTime < ACHIEVEMENT_THRESHOLDS.sub_100ms) {
    achievements.push('sub_100ms');
  }

  if (bestTime < ACHIEVEMENT_THRESHOLDS.sub_200ms) {
    achievements.push('sub_200ms');
  }

  if (bestTime < ACHIEVEMENT_THRESHOLDS.sub_300ms) {
    achievements.push('sub_300ms');
  }

  achievements.push('first_best');

  return achievements;
}

async function ensureLeaderboard(
  wavedashSdk: WavedashSDK,
): Promise<LeaderboardId | null> {
  if (leaderboardId !== null) {
    return leaderboardId;
  }

  try {
    const response = await wavedashSdk.getOrCreateLeaderboard(
      LEADERBOARD_NAME,
      LEADERBOARD_SORT_ORDER,
      LEADERBOARD_DISPLAY_TYPE,
    );

    if (!response.success) {
      return null;
    }

    leaderboardId = response.data.id;

    return leaderboardId;
  } catch {
    return null;
  }
}

async function uploadScoreToLeaderboard(
  wavedashSdk: WavedashSDK,
  score: number,
): Promise<void> {
  const id = await ensureLeaderboard(wavedashSdk);

  if (id === null) {
    return;
  }

  try {
    await wavedashSdk.uploadLeaderboardScore(id, score, true);
  } catch {
    // Upload failures must not block gameplay.
  }
}

function setAchievements(wavedashSdk: WavedashSDK, bestTime: number): void {
  const achievements = getAchievementsForBestTime(bestTime);

  for (const achievement of achievements) {
    try {
      wavedashSdk.setAchievement(achievement);
    } catch {
      // Ignore individual achievement failures.
    }
  }

  try {
    wavedashSdk.storeStats();
  } catch {
    // Stats persistence failures must not block gameplay.
  }
}

export function syncNewBestTime(bestTime: number): void {
  if (!isNumericLeaderboardScore(bestTime)) {
    return;
  }

  const wavedashSdk = getSdk();

  if (wavedashSdk === null) {
    return;
  }

  void uploadScoreToLeaderboard(wavedashSdk, bestTime);
  setAchievements(wavedashSdk, bestTime);
}

export async function fetchWavedashBestTime(): Promise<number | null> {
  const wavedashSdk = getSdk();

  if (wavedashSdk === null) {
    return null;
  }

  try {
    const leaderboardId = await ensureLeaderboard(wavedashSdk);

    if (leaderboardId === null) {
      return null;
    }

    const response = await wavedashSdk.getMyLeaderboardEntries(leaderboardId);

    if (!response.success) {
      return null;
    }

    let bestScore: number | null = null;

    for (const entry of response.data) {
      const score = entry.score;

      if (typeof score === 'number' && Number.isFinite(score) && score >= 0) {
        if (bestScore === null || score < bestScore) {
          bestScore = score;
        }
      }
    }

    return bestScore;
  } catch {
    return null;
  }
}

/** Clears cached SDK and leaderboard id (for tests only). */
export function resetWavedashStateForTesting(): void {
  sdk = null;
  leaderboardId = null;
}
