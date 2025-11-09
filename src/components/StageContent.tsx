"use client";
import React, { useState } from "react";
import { Status, STAGE_NAMES, type StageState } from "@/lib/state";

export interface StageContentProps {
  index: number;
  stage: StageState;
  canContinue?: boolean;
  onContinue?: () => void;
  requirementText?: string;
  onRequirementChange?: (v: string) => void;
  onStartStage1?: () => void;
}

export default function StageContent({ index, stage, canContinue, onContinue, requirementText, onRequirementChange, onStartStage1 }: StageContentProps) {
  const badgeClass =
    stage.status === Status.PROCESSING
      ? "stage-processing"
      : stage.status === Status.DONE
      ? "stage-completed"
      : stage.status === Status.ERROR
      ? "stage-error"
      : "stage-waiting";

  const isStage1 = index === 1;
  const [downloadOpen, setDownloadOpen] = useState(false);
  const [downloadSel, setDownloadSel] = useState<{ ASR: boolean; FR: boolean; NFR: boolean }>({ ASR: true, FR: true, NFR: true });
  const [tab, setTab] = useState<"confirm" | "ASR" | "FR" | "NFR">("confirm");
  const otherTabsEnabled = stage.status !== Status.WAITING;
  const isWideStage = index >= 2;
  const ringLightClass = index >= 2 ? "ring-neutral-200/60" : "ring-[#C9DCFF]/60";
  const containerClass = isWideStage
    ? "bg-white dark:bg-neutral-500 rounded-xl border border-neutral-200 dark:border-neutral-400 shadow-sm overflow-hidden min-h-full flex flex-col"
    : "bg-white dark:bg-neutral-500 p-6 rounded-lg shadow border border-neutral-200 dark:border-neutral-400";
  const headerClass = isWideStage
    ? "sticky top-0 z-10 flex items-center justify-between px-4 md:px-6 py-3 bg-white dark:bg-neutral-600 border-b border-neutral-100 dark:border-neutral-400"
    : "flex items-center justify-between mb-4 pb-2 border-b border-neutral-100 dark:border-neutral-400";
  const titleClass = isWideStage ? "text-xl font-semibold" : "text-lg font-medium";
  const sectionTitleClass = isWideStage ? "px-4 md:px-6 text-xs font-semibold tracking-wider text-neutral-500 uppercase mt-3 mb-2" : "text-sm font-medium text-neutral-400 mb-2";
  const outerPadClass = isWideStage ? "px-4 md:px-6 pb-6 flex-1 flex flex-col" : "";
  const resultBoxClass = isWideStage
    ? `p-6 md:p-8 bg-white dark:bg-neutral-600/30 rounded-xl flex-1 min-h-0 overflow-y-auto ring-1 ${ringLightClass} dark:ring-neutral-400/60 shadow-sm`
    : "p-3 bg-white dark:bg-neutral-500/30 rounded-lg min-h-[200px] max-h-[60vh] overflow-y-auto border border-neutral-200 dark:border-neutral-400 shadow";
  const tabButton = (
    label: string,
    key: "confirm" | "ASR" | "FR" | "NFR",
    disabled?: boolean
  ) => {
    const isActive = tab === key;
    return (
      <button
        className={
          `px-3 py-1.5 rounded-md border text-sm transition-colors ` +
          (isActive
            ? "bg-primary text-white border-primary"
            : "bg-white dark:bg-neutral-500/30 border-neutral-200 dark:border-neutral-400 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-500") +
          (disabled ? " opacity-50 cursor-not-allowed" : "")
        }
        onClick={() => !disabled && setTab(key)}
        disabled={!!disabled}
      >
        {label}
      </button>
    );
  };

  const downloadTextFile = (filename: string, content: string) => {
    try {
      const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {}
  };

  const handleDownloadSelected = () => {
    const files = stage.files || {};
    const items: Array<{ name: string; content?: string }> = [];
    if (downloadSel.ASR && files.ASR) items.push({ name: "Stage1-ASR.md", content: `# ASR\n${files.ASR}` });
    if (downloadSel.FR && files.FR) items.push({ name: "Stage1-FR.md", content: `# FR\n${files.FR}` });
    if (downloadSel.NFR && files.NFR) items.push({ name: "Stage1-NFR.md", content: `# NFR\n${files.NFR}` });
    if (!items.length) return;
    for (const it of items) {
      if (it.content) downloadTextFile(it.name, it.content);
    }
    setDownloadOpen(false);
  };

  return (
    <div className={containerClass}>
      <div className={headerClass}>
        <h2 className={titleClass}>阶段 {index} · {STAGE_NAMES[index]}</h2>
        <div className="flex items-center space-x-2">
          <button
            className="text-sm text-primary hover:text-primary/80 transition-colors flex items-center"
            onClick={() => isStage1 && setDownloadOpen((v) => !v)}
            disabled={!isStage1}
          >
            <i className="fa fa-download mr-1" aria-hidden="true" />
            下载本阶段报告
          </button>
          {index < 6 && (
            <button
              className={`px-3 py-1.5 rounded-lg text-sm flex items-center transition-colors ` +
                (canContinue
                  ? "bg-primary text-white hover:bg-primary/90"
                  : "bg-neutral-200 text-neutral-500 cursor-not-allowed")}
              onClick={() => canContinue && onContinue && onContinue()}
              disabled={!canContinue}
            >
              <i className="fa fa-step-forward mr-1" aria-hidden="true"></i>
              继续执行
            </button>
          )}
          <span className={`px-2 py-1 text-xs rounded-full ${badgeClass}`}>{stage.status}</span>
        </div>
      </div>
      {isStage1 && downloadOpen && (
        <div className="mx-4 md:mx-6 mt-2 mb-2 p-3 rounded-lg border border-neutral-200 dark:border-neutral-400 bg-white dark:bg-neutral-600 shadow-sm">
          <div className="text-sm font-medium mb-2">选择需要下载的文档</div>
          <div className="flex items-center space-x-4 mb-3">
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={downloadSel.ASR}
                onChange={(e) => setDownloadSel((s) => ({ ...s, ASR: e.target.checked }))}
              />
              <span className="text-sm">ASR</span>
            </label>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={downloadSel.FR}
                onChange={(e) => setDownloadSel((s) => ({ ...s, FR: e.target.checked }))}
              />
              <span className="text-sm">FR</span>
            </label>
            <label className="flex items-center space-x-2">
              <input
                type="checkbox"
                checked={downloadSel.NFR}
                onChange={(e) => setDownloadSel((s) => ({ ...s, NFR: e.target.checked }))}
              />
              <span className="text-sm">NFR</span>
            </label>
          </div>
          <div className="flex items-center space-x-2">
            <button
              className="px-3 py-1.5 rounded-lg text-sm bg-primary text-white hover:bg-primary/90"
              onClick={handleDownloadSelected}
            >
              下载选中
            </button>
            <button
              className="px-3 py-1.5 rounded-lg text-sm bg-neutral-200 text-neutral-700 hover:bg-neutral-300"
              onClick={() => setDownloadOpen(false)}
            >
              取消
            </button>
          </div>
        </div>
      )}
      <div className={outerPadClass}>
        <h3 className={sectionTitleClass}>{isStage1 ? "需求确认输出" : "处理结果"}</h3>
        <div className={resultBoxClass}>
          {isStage1 ? (
            <>
              <div className="prose dark:prose-invert prose-sm max-w-none whitespace-pre-wrap">
                {stage.status !== Status.WAITING && (
                  <>
                    <pre className="font-semibold">ASR:</pre>
                    {stage.files?.ASR && (
                      <pre className="whitespace-pre-wrap break-words">{stage.files.ASR}</pre>
                    )}
                  </>
                )}

                {(stage.docDone?.ASR || stage.status === Status.DONE) && (
                  <>
                    <pre className="font-semibold mt-4">FR:</pre>
                    {stage.files?.FR && (
                      <pre className="whitespace-pre-wrap break-words">{stage.files.FR}</pre>
                    )}
                  </>
                )}

                {(stage.docDone?.FR || stage.status === Status.DONE) && (
                  <>
                    <pre className="font-semibold mt-4">NFR:</pre>
                    {stage.files?.NFR && (
                      <pre className="whitespace-pre-wrap break-words">{stage.files.NFR}</pre>
                    )}
                  </>
                )}
              </div>
            </>
          ) : (
            <>
              {stage.status === Status.PROCESSING && (
                <div className="flex justify-center py-12">
                  <div className="flex flex-col items-center">
                    <div className="w-6 h-6 border-2 border-processing border-t-transparent rounded-full animate-spin" />
                    <p className="text-xs text-processing mt-2">正在处理中...</p>
                  </div>
                </div>
              )}
              {stage.status === Status.DONE && (
                <div className="prose dark:prose-invert prose-sm max-w-none" dangerouslySetInnerHTML={{ __html: stage.output }} />
              )}
              {stage.status === Status.WAITING && (
                <p className="text-xs text-neutral-400">尚未开始处理。</p>
              )}
            </>
          )}
        </div>
      </div>
      {/* 阶段1：底部输入框，始终显示 */}
      {isStage1 && (
        <div className="-mx-4 md:-mx-6 px-4 md:px-6 pt-4 pb-6">
          <div className="-mx-4 md:-mx-6 mb-4 h-[2px] bg-gradient-to-r from-transparent via-neutral-300 to-transparent dark:via-neutral-600"></div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium">输入新需求</h2>
            <button
              onClick={onStartStage1}
              disabled={stage.status === Status.PROCESSING}
              className={`px-3 py-1.5 rounded-lg text-sm flex items-center ${
                stage.status === Status.PROCESSING
                  ? "bg-neutral-200 text-neutral-500 cursor-not-allowed"
                  : "bg-primary text-white hover:bg-primary/90"
              }`}
            >
              <i
                className={
                  stage.status === Status.PROCESSING
                    ? "fa fa-spinner animate-spin mr-1"
                    : stage.status === Status.DONE || stage.status === Status.ERROR
                    ? "fa fa-refresh mr-1"
                    : "fa fa-play mr-1"
                }
                aria-hidden="true"
              ></i>
              {stage.status === Status.PROCESSING
                ? "处理中..."
                : stage.status === Status.DONE || stage.status === Status.ERROR
                ? "重新处理"
                : "开始处理"}
            </button>
          </div>
          <textarea
            placeholder="请在此输入您的需求，例如：设计一款面向年轻人的移动购物应用，包含商品浏览、搜索、推荐、购物车、支付、订单跟踪、评价等功能。"
            className="w-full p-3 text-sm rounded-lg border border-neutral-200 dark:border-neutral-400 bg-neutral-50 dark:bg-neutral-400/30 focus:ring-2 focus:ring-primary/30 focus:border-primary outline-none resize-y min-h-[120px]"
            rows={5}
            value={requirementText || ""}
            onChange={(e) => onRequirementChange && onRequirementChange(e.target.value)}
          />
          <p className="text-xs text-neutral-400 mt-2">提示：输入后点击“开始处理”。将以流式方式生成 ASR/FR/NFR 文档。</p>
        </div>
      )}
    </div>
  );
}
