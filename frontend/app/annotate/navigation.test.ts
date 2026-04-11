import { describe, expect, it } from "vitest";
import { getNavigationState } from "./navigation";

describe("getNavigationState", () => {
  it("allows moving backward and forward for middle rows", () => {
    expect(getNavigationState(4, 10)).toEqual({
      canGoPrev: true,
      canGoNext: true,
      prevIndex: 3,
      nextIndex: 5,
    });
  });

  it("disables previous on the first row", () => {
    expect(getNavigationState(0, 10)).toEqual({
      canGoPrev: false,
      canGoNext: true,
      prevIndex: null,
      nextIndex: 1,
    });
  });

  it("disables next on the last row", () => {
    expect(getNavigationState(9, 10)).toEqual({
      canGoPrev: true,
      canGoNext: false,
      prevIndex: 8,
      nextIndex: null,
    });
  });

  it("disables both directions when the row index is missing", () => {
    expect(getNavigationState(null, 10)).toEqual({
      canGoPrev: false,
      canGoNext: false,
      prevIndex: null,
      nextIndex: null,
    });
  });
});
