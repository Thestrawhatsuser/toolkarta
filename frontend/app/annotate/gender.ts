export const GENDERS = [
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
  { value: "Ambiguous", label: "Ambiguous" },
] as const;

export type Gender = typeof GENDERS[number]["value"];

export function getInitialGender(previousGender?: string | null): Gender | null {
  const match = GENDERS.find(({ value }) => value === previousGender);
  return match ? match.value : null;
}
