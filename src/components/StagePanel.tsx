"use client";
import React from "react";
import { Status, STAGE_NAMES } from "@/lib/state";

export interface StageIndicator {
  status: string;
}

export interface StagePanelProps {
  activeStage: number;
  stages: Record<number, StageIndicator>;
  onSelect: (stage: number) => void;
  onReset?: () => void;
}

const STAGES = [1, 2, 3, 4, 5, 6];

export default function StagePanel({ activeStage, stages, onSelect, onReset }: StagePanelProps) {
  const completedCount = STAGES.filter((n) => stages[n]?.status === Status.DONE).length;

  const statusColor = (n: number) =>
    stages[n]?.status === Status.PROCESSING
      ? "bg-blue-500"
      : stages[n]?.status === Status.DONE
      ? "bg-green-500"
      : stages[n]?.status === Status.ERROR
      ? "bg-red-500"
      : "bg-neutral-300";

  return (
    <div className="w-40 md:w-48 h-full flex flex-col flex-shrink-0">
      <div className="p-3 border-b border-neutral-100 dark:border-neutral-500">
        <h2 className="font-medium text-sm">阶段进度</h2>
        <div className="mt-2">
          <div className="flex items-center gap-1 w-32 md:w-36">
            {STAGES.map((n) => (
              <div key={n} className={`h-1.5 w-4 md:w-5 rounded shrink-0 ${statusColor(n)}`} />
            ))}
          </div>
          <p className="mt-1 text-[11px] text-neutral-400">已完成 {completedCount}/6</p>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto scrollbar-thin p-2">
        <div className="h-full flex flex-col space-y-1">
          {STAGES.map((n) => (
            <button
              key={n}
              className={`group relative flex w-full items-center cursor-pointer px-3 py-2 rounded-lg transition-colors ${
                activeStage === n
                  ? "bg-white dark:bg-neutral-800/50 ring-1 ring-neutral-200 dark:ring-neutral-700"
                  : "hover:bg-neutral-100/40 dark:hover:bg-neutral-800/40"
              }`}
              onClick={() => onSelect(n)}
            >
              <div
                className={`w-6 h-6 rounded-full text-white text-[11px] font-semibold flex items-center justify-center shrink-0 ring-1 ring-neutral-200 dark:ring-neutral-700 ${statusColor(n)}`}
              >
                {n}
              </div>
              <div className="ml-2 flex-1 text-left">
                <p className="text-[13px] font-medium tracking-wide text-neutral-800 dark:text-neutral-100 group-hover:text-neutral-900 dark:group-hover:text-white">
                  {STAGE_NAMES[n]}
                </p>
                <p className="text-[11px] text-neutral-400">{stages[n]?.status ?? Status.WAITING}</p>
              </div>
              <span className={`ml-2 w-2.5 h-2.5 rounded-full shadow ring-1 ring-neutral-200 dark:ring-neutral-700 ${statusColor(n)}`} aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>
      <div className="p-3 border-t border-neutral-100 dark:border-neutral-500">
        <button
          onClick={onReset}
          className="w-full py-1.5 border border-neutral-200 dark:border-neutral-400 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-400/30 transition-colors text-sm"
        >
          重置当前流程
        </button>
      </div>
    </div>
  );
}
