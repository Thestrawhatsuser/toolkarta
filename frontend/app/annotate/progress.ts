interface VisibleProgressInput {
  index: number | null;
  total: number;
  annotated: number;
}

interface VisibleProgress {
  current: number;
  total: number;
  percent: number;
}

export function getVisibleProgress({
  index,
  total,
  annotated,
}: VisibleProgressInput): VisibleProgress {
  if (total <= 0) {
    return { current: 0, total: 0, percent: 0 };
  }

  const current = index === null ? annotated : Math.min(index + 1, total);
  const safeCurrent = Math.max(0, current);

  return {
    current: safeCurrent,
    total,
    percent: Math.round((safeCurrent / total) * 100),
  };
}
