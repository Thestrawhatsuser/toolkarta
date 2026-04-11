interface NavigationState {
  canGoPrev: boolean;
  canGoNext: boolean;
  prevIndex: number | null;
  nextIndex: number | null;
}

export function getNavigationState(index: number | null, total: number): NavigationState {
  if (index === null || total <= 0) {
    return {
      canGoPrev: false,
      canGoNext: false,
      prevIndex: null,
      nextIndex: null,
    };
  }

  const prevIndex = index > 0 ? index - 1 : null;
  const nextIndex = index < total - 1 ? index + 1 : null;

  return {
    canGoPrev: prevIndex !== null,
    canGoNext: nextIndex !== null,
    prevIndex,
    nextIndex,
  };
}
