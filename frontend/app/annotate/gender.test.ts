import { describe, expect, it } from "vitest";
import { GENDER_KEY_MAP, getInitialGender } from "./gender";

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

describe("GENDER_KEY_MAP", () => {
  it("maps m / f / c (and uppercase) to genders", () => {
    expect(GENDER_KEY_MAP.m).toBe("Male");
    expect(GENDER_KEY_MAP.M).toBe("Male");
    expect(GENDER_KEY_MAP.f).toBe("Female");
    expect(GENDER_KEY_MAP.F).toBe("Female");
    expect(GENDER_KEY_MAP.c).toBe("Ambiguous");
    expect(GENDER_KEY_MAP.C).toBe("Ambiguous");
  });
});
