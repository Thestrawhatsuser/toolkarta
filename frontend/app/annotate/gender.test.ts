import { describe, expect, it } from "vitest";
import { getInitialGender } from "./gender";

describe("getInitialGender", () => {
  it("leaves gender unselected when there is no previous saved gender", () => {
    expect(getInitialGender(null)).toBeNull();
    expect(getInitialGender(undefined)).toBeNull();
    expect(getInitialGender("")).toBeNull();
  });

  it("restores a valid previously saved gender", () => {
    expect(getInitialGender("Male")).toBe("Male");
    expect(getInitialGender("Female")).toBe("Female");
    expect(getInitialGender("Ambiguous")).toBe("Ambiguous");
  });

  it("ignores invalid previous gender values", () => {
    expect(getInitialGender("Other")).toBeNull();
  });
});
