"use client";

import { Database, FileText, Globe, Layers } from "lucide-react";
import NavigationButtons from "@/components/NavigationButtons";

interface FileDetailsPanelProps {
  file?: string;
  language?: string;
  dataset?: string;
  fileIndex: number;
  total: number;
  onPrevious: () => void;
  onNext: () => void;
  canGoPrevious: boolean;
  canGoNext: boolean;
  loading: boolean;
  submitting: boolean;
}

function truncateFile(name: string, max = 28) {
  if (name.length <= max) return name;
  return `${name.slice(0, 12)}…${name.slice(-8)}`;
}

export default function FileDetailsPanel({
  file,
  language,
  dataset,
  fileIndex,
  total,
  onPrevious,
  onNext,
  canGoPrevious,
  canGoNext,
  loading,
  submitting,
}: FileDetailsPanelProps) {
  return (
    <div className="flex h-full flex-col rounded-2xl border border-slate-700/60 bg-[#161b26] p-5 shadow-lg">
      <h2 className="mb-5 text-lg font-semibold text-white">File Details</h2>
      <ul className="flex flex-1 flex-col gap-4 text-sm">
        {file && (
          <li className="flex items-start gap-3 text-slate-300">
            <FileText className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" aria-hidden />
            <span className="min-w-0 break-all font-mono text-xs leading-relaxed text-slate-200">
              {truncateFile(file)}
            </span>
          </li>
        )}
        {language && (
          <li className="flex items-center gap-3 text-slate-300">
            <Globe className="h-4 w-4 shrink-0 text-slate-500" aria-hidden />
            <span>
              <span className="text-slate-400">{language}</span>{" "}
              <span className="text-slate-500">Language</span>
            </span>
          </li>
        )}
        {dataset && (
          <li className="flex items-center gap-3 text-slate-300">
            <Database className="h-4 w-4 shrink-0 text-slate-500" aria-hidden />
            <span>
              <span className="text-slate-200">{dataset}</span>{" "}
              <span className="text-slate-500">Dataset</span>
            </span>
          </li>
        )}
        <li className="flex items-center gap-3 text-slate-300">
          <Layers className="h-4 w-4 shrink-0 text-slate-500" aria-hidden />
          <span className="text-slate-200">
            File {fileIndex + 1} of {total}
          </span>
        </li>
      </ul>
      <div className="mt-6 flex justify-center border-t border-slate-700/80 pt-4">
        <NavigationButtons
          onPrevious={onPrevious}
          onNext={onNext}
          canGoPrevious={canGoPrevious}
          canGoNext={canGoNext}
          loading={loading}
          submitting={submitting}
          variant="compact"
        />
      </div>
    </div>
  );
}
