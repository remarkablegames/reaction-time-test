import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { fetchWavedashBestTime, syncNewBestTime } from 'src/services/wavedash';
import { getBestTime, saveBestTime } from 'src/utils/bestTime';
import { getRating } from 'src/utils/rating';

interface BoardContent {
  title: string;
  description: string;
}

type Phase = 'idle' | 'waiting' | 'ready' | 'result' | 'tooSoon';

const MIN_DELAY_MS = 1_000;
const MAX_DELAY_MS = 3_000;

const BOARD_CONTENT: Record<Exclude<Phase, 'result'>, BoardContent> = {
  idle: {
    title: 'Click to start',
    description: 'When the board turns green, click as fast as you can.',
  },
  waiting: {
    title: 'Wait for green...',
    description: 'Clicking early will end the round.',
  },
  ready: {
    title: 'Click!',
    description: 'Go!',
  },
  tooSoon: {
    title: 'Too soon!',
    description: 'You clicked before the board turned green.',
  },
};

const BOARD_CLASSES: Record<Phase, string> = {
  idle: 'bg-slate-800 text-white hover:bg-slate-700 dark:bg-slate-700 dark:hover:bg-slate-600',
  waiting: 'bg-red-600 text-white',
  ready: 'bg-green-600 text-white',
  result: 'bg-indigo-600 text-white',
  tooSoon: 'bg-amber-500 text-slate-950',
};

const STATUS_TEXT: Record<Exclude<Phase, 'result'>, string> = {
  idle: 'Click to start the reaction time test.',
  waiting: 'Wait for the board to turn green.',
  ready: 'Click now!',
  tooSoon: 'Too soon! Click to try again.',
};

export function App() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [reactionTime, setReactionTime] = useState(0);
  const [attempts, setAttempts] = useState<number[]>([]);
  const [bestTime, setBestTime] = useState<number | null>(() => getBestTime());
  const [isNewBest, setIsNewBest] = useState(false);
  const startedAt = useRef(0);

  useEffect(() => {
    if (phase !== 'waiting') {
      return;
    }

    const timeout = setTimeout(
      () => {
        setPhase('ready');
      },
      MIN_DELAY_MS + Math.random() * (MAX_DELAY_MS - MIN_DELAY_MS),
    );

    return () => {
      clearTimeout(timeout);
    };
  }, [phase]);

  useLayoutEffect(() => {
    if (phase === 'ready') {
      startedAt.current = performance.now();
    }
  }, [phase]);

  useEffect(() => {
    let cancelled = false;

    async function syncFromWavedash() {
      const wavedashBest = await fetchWavedashBestTime();

      /* v8 ignore start */
      if (cancelled) {
        return;
      }
      /* v8 ignore stop */

      const localBest = getBestTime();

      if (
        wavedashBest !== null &&
        (localBest === null || wavedashBest < localBest)
      ) {
        saveBestTime(wavedashBest);
        setBestTime(wavedashBest);
      }
    }

    void syncFromWavedash();

    return () => {
      cancelled = true;
    };
  }, []);

  const average =
    attempts.length === 0
      ? null
      : Math.round(
          attempts.reduce((total, attempt) => total + attempt, 0) /
            attempts.length,
        );

  const rating = getRating(reactionTime);
  const boardContent: BoardContent =
    phase === 'result'
      ? {
          title: `${String(reactionTime)} ms`,
          description: 'Click to try again.',
        }
      : BOARD_CONTENT[phase];

  const handleAction = () => {
    if (phase === 'waiting') {
      setPhase('tooSoon');
      return;
    }

    if (phase === 'ready') {
      const time = Math.round(performance.now() - startedAt.current);

      const newBest = bestTime === null || time < bestTime;

      setReactionTime(time);
      setAttempts((previousAttempts) => [...previousAttempts, time]);
      setIsNewBest(newBest);
      setBestTime(saveBestTime(time));

      if (newBest) {
        syncNewBestTime(time);
      }

      setPhase('result');
      return;
    }

    setPhase('waiting');
  };

  return (
    <main className="flex min-h-screen w-full flex-col items-center justify-center gap-6 p-6 text-center dark:text-slate-100">
      <header className="space-y-2">
        <h1 className="text-3xl font-bold sm:text-4xl">Reaction Time Test</h1>
        <p className="text-md max-w-md text-slate-600 dark:text-slate-400">
          Click the board when it turns green. Your time is measured in
          milliseconds.
        </p>
      </header>

      <button
        className={`flex min-h-80 w-full max-w-xl cursor-pointer touch-manipulation flex-col items-center justify-center gap-3 rounded-2xl px-6 py-10 shadow-xl select-none focus-visible:ring-4 focus-visible:ring-slate-900 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-slate-100 dark:focus-visible:ring-offset-slate-900 ${BOARD_CLASSES[phase]}`}
        onClick={(event) => {
          if (event.detail === 0) {
            handleAction();
          }
        }}
        onPointerDown={(event) => {
          if (event.button === 0) {
            handleAction();
          }
        }}
        type="button"
      >
        <span className="text-3xl font-bold sm:text-5xl">
          {boardContent.title}
        </span>

        {phase === 'result' && (
          <>
            <span className="text-xl font-semibold sm:text-2xl">
              {rating.label}
            </span>
            <span className="max-w-sm text-sm sm:text-base">
              {rating.comparison}
            </span>
            {isNewBest && (
              <span className="rounded-full bg-white/20 px-3 py-1 text-sm font-semibold">
                New personal best!
              </span>
            )}
          </>
        )}

        <span className="max-w-sm text-sm opacity-80 sm:text-base">
          {boardContent.description}
        </span>
      </button>

      <dl className="grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-slate-100 px-4 py-3 dark:bg-slate-800">
          <dt className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Session attempts
          </dt>
          <dd className="mt-1 text-xl font-semibold">{attempts.length}</dd>
        </div>

        <div className="rounded-xl bg-slate-100 px-4 py-3 dark:bg-slate-800">
          <dt className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Personal best
          </dt>
          <dd className="mt-1 text-xl font-semibold">
            {bestTime === null ? '—' : `${String(bestTime)} ms`}
          </dd>
        </div>

        <div className="rounded-xl bg-slate-100 px-4 py-3 dark:bg-slate-800">
          <dt className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Session average
          </dt>
          <dd className="mt-1 text-xl font-semibold">
            {average === null ? '—' : `${String(average)} ms`}
          </dd>
        </div>
      </dl>

      <p className="text-md max-w-md text-slate-500 dark:text-slate-400">
        Age comparisons are approximate and just for fun.
      </p>

      <p className="sr-only" role="status">
        {phase === 'result'
          ? `Reaction time: ${String(reactionTime)} milliseconds. ${rating.label}. ${rating.comparison}${isNewBest ? ' New personal best!' : ''}`
          : STATUS_TEXT[phase]}
      </p>
    </main>
  );
}
