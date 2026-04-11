export const GENDERS = [
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
  { value: "Ambiguous", label: "Ambiguous" },
] as const;

export type Gender = typeof GENDERS[number]["value"];

/** Keyboard shortcuts: M Male, F Female, C Ambiguous */
export const GENDER_KEY_MAP: Record<string, Gender> = {
  m: "Male",
  M: "Male",
  f: "Female",
  F: "Female",
  c: "Ambiguous",
  C: "Ambiguous",
};

export function getInitialGender(previousGender?: string | null): Gender | null {
  const match = GENDERS.find(({ value }) => value === previousGender);
  return match ? match.value : null;
}
