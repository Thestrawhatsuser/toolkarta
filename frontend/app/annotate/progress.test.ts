import { describe, expect, it } from "vitest";
import { getVisibleProgress } from "./progress";

describe("getVisibleProgress", () => {
  it("uses the current row position so previous moves the progress backward", () => {
    expect(getVisibleProgress({ index: 7, total: 10, annotated: 9 })).toEqual({
      current: 8,
      total: 10,
      percent: 80,
    });

    expect(getVisibleProgress({ index: 6, total: 10, annotated: 9 })).toEqual({
      current: 7,
      total: 10,
      percent: 70,
    });
  });

  it("falls back safely when there is no active row", () => {
    expect(getVisibleProgress({ index: null, total: 10, annotated: 4 })).toEqual({
      current: 4,
      total: 10,
      percent: 40,
    });
  });
});
