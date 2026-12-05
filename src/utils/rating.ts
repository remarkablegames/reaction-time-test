export interface Rating {
  label: string;
  comparison: string;
}

export function getRating(time: number): Rating {
  if (time < 200) {
    return {
      label: 'Lightning',
      comparison: 'Faster than a typical 20-year-old.',
    };
  }

  if (time < 260) {
    return {
      label: 'Sharp',
      comparison: 'About the reaction speed of a typical 20-year-old.',
    };
  }

  if (time < 320) {
    return {
      label: 'Quick',
      comparison: 'About the reaction speed of a typical 30-year-old.',
    };
  }

  if (time < 380) {
    return {
      label: 'Steady',
      comparison: 'About the reaction speed of a typical 40-year-old.',
    };
  }

  if (time < 440) {
    return {
      label: 'Relaxed',
      comparison: 'About the reaction speed of a typical 50-year-old.',
    };
  }

  return {
    label: 'Warming up',
    comparison: 'About the reaction speed of a typical 60-year-old.',
  };
}
