"use client";

import { Button } from "@/components/ui/button";

interface GenderSelectorProps {
  value: string;
  onChange: (gender: string) => void;
}

const GENDERS = [
  { value: "Male", label: "Male" },
  { value: "Female", label: "Female" },
  { value: "Unknown", label: "Ambiguous" },
];

export default function GenderSelector({ value, onChange }: GenderSelectorProps) {
  return (
    <div className="space-y-3">
      <h3 className="text-[11px] font-semibold uppercase tracking-[0.2em] text-slate-500">Gender</h3>
      <div className="grid grid-cols-3 gap-2">
        {GENDERS.map(({ value: gValue, label }) => (
          <Button
            key={gValue}
            onClick={() => onChange(gValue)}
            variant={value === gValue ? "default" : "outline"}
            className={`h-11 text-xs font-semibold uppercase tracking-wide transition-all ${
              value === gValue
                ? "border-primary bg-primary text-white shadow-md hover:bg-primary/90"
                : "border-[#2d3548] bg-[#12151c] text-[#94a3b8] hover:border-slate-600 hover:bg-[#1a1f2e] hover:text-white"
            }`}
          >
            {label}
          </Button>
        ))}
      </div>
    </div>
  );
}
