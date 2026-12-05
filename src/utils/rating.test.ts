import { getRating } from './rating';

describe('getRating', () => {
  it.each([
    {
      time: 199,
      label: 'Lightning',
      comparison: 'Faster than a typical 20-year-old.',
    },
    {
      time: 200,
      label: 'Sharp',
      comparison: 'About the reaction speed of a typical 20-year-old.',
    },
    {
      time: 259,
      label: 'Sharp',
      comparison: 'About the reaction speed of a typical 20-year-old.',
    },
    {
      time: 260,
      label: 'Quick',
      comparison: 'About the reaction speed of a typical 30-year-old.',
    },
    {
      time: 319,
      label: 'Quick',
      comparison: 'About the reaction speed of a typical 30-year-old.',
    },
    {
      time: 320,
      label: 'Steady',
      comparison: 'About the reaction speed of a typical 40-year-old.',
    },
    {
      time: 379,
      label: 'Steady',
      comparison: 'About the reaction speed of a typical 40-year-old.',
    },
    {
      time: 380,
      label: 'Relaxed',
      comparison: 'About the reaction speed of a typical 50-year-old.',
    },
    {
      time: 439,
      label: 'Relaxed',
      comparison: 'About the reaction speed of a typical 50-year-old.',
    },
    {
      time: 440,
      label: 'Warming up',
      comparison: 'About the reaction speed of a typical 60-year-old.',
    },
  ])('returns $label for $time ms', ({ time, label, comparison }) => {
    expect(getRating(time)).toEqual({ label, comparison });
  });
});
