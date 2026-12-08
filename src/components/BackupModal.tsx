"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Cat,
  Check,
  CheckCircle2,
  Coins,
  Copy,
  Download,
  FileJson,
  Film,
  HardDrive,
  Upload,
  X,
} from "lucide-react";
import {
  exportBackupSnapshot,
  restoreBackupSnapshot,
  type MeowTapeBackupV1,
} from "@/lib/db";
import {
  downloadBackupJson,
  encodeBackupCode,
  parseBackupInput,
  summarizeBackup,
  type BackupSummary,
} from "@/lib/backup";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";

interface BackupModalProps {
  open: boolean;
  onClose: () => void;
  onRestored?: () => void;
}

function SummaryGrid({
  summary,
  tone = "paper",
}: {
  summary: BackupSummary;
  tone?: "paper" | "sage";
}) {
  const cardCls =
    tone === "sage"
      ? "rounded-xl border border-sage/25 bg-paper-card/90 p-2.5"
      : "rounded-xl border border-paper-border bg-paper-soft/75 p-2.5";

  return (
    <div className="grid grid-cols-2 gap-2">
      <div className={cardCls}>
        <div className="flex items-center gap-1 text-[10px] font-medium text-ink-muted">
          <Coins className="h-3 w-3 text-ochre" />
          CC 幣與罐頭
        </div>
        <p className="mt-0.5 font-mono text-sm font-bold text-ink">
          {summary.ccCoins} <span className="text-[10px] font-normal">CC</span>
        </p>
        <p className="text-[10px] text-ink-subtle">
          罐頭庫存 {summary.totalCans} 罐
        </p>
      </div>

      <div className={cardCls}>
        <div className="flex items-center gap-1 text-[10px] font-medium text-ink-muted">
          <Cat className="h-3 w-3 text-terracotta" />
          貓咪親密度
        </div>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 font-mono text-xs font-bold text-ink">
          <span className="whitespace-nowrap">Verdi ♥{summary.verdiAffection}</span>
          <span className="whitespace-nowrap">牛肝菌 ♥{summary.porciniAffection}</span>
        </p>
        <p className="text-[10px] text-ink-subtle">CC狗窩狀態完整保留</p>
      </div>

      <div className={cardCls}>
        <div className="flex items-center gap-1 text-[10px] font-medium text-ink-muted">
          <BookOpen className="h-3 w-3 text-sage-dark" />
          單字本
        </div>
        <p className="mt-0.5 font-mono text-sm font-bold text-ink">
          {summary.wordCount}{" "}
          <span className="text-[10px] font-normal">個單字</span>
        </p>
        <p className="text-[10px] text-ink-subtle">
          {summary.collectionCount} 個卡片盒
        </p>
      </div>

      <div className={cardCls}>
        <div className="flex items-center gap-1 text-[10px] font-medium text-ink-muted">
          <Film className="h-3 w-3 text-slate-retro" />
          學習與自訂
        </div>
        <p className="mt-0.5 text-[11px] font-semibold text-ink">
          {summary.customLessonCount} 部影片 · {summary.readNewsCount} 篇報紙
        </p>
        <p className="text-[10px] text-ink-subtle">
          {summary.memorizedExprCount} 句已熟記翻卡
        </p>
      </div>
    </div>
  );
}

export function BackupModal({ open, onClose, onRestored }: BackupModalProps) {
  const [tab, setTab] = useState<"export" | "import">("export");
  const [snapshot, setSnapshot] = useState<MeowTapeBackupV1 | null>(null);
  const [backupCode, setBackupCode] = useState("");
  const [showRawCode, setShowRawCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [downloadedFile, setDownloadedFile] = useState<string | null>(null);

  const [importText, setImportText] = useState("");
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [restoring, setRestoring] = useState(false);
  const [restoredDone, setRestoredDone] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const codeBoxRef = useRef<HTMLTextAreaElement>(null);

  const swipe = useSwipeToDismiss(open, onClose);

  useEffect(() => {
    if (!open) return;
    setCopied(false);
    setDownloadedFile(null);
    setRestoredDone(false);
    setRestoreError(null);
    setShowRawCode(false);

    exportBackupSnapshot()
      .then((snap) => {
        setSnapshot(snap);
        setBackupCode(encodeBackupCode(snap));
      })
      .catch(() => {});
  }, [open]);

  const currentSummary = useMemo(
    () => (snapshot ? summarizeBackup(snapshot) : null),
    [snapshot]
  );

  const parsedImport = useMemo<{
    snapshot: MeowTapeBackupV1 | null;
    summary: BackupSummary | null;
    error: string | null;
  }>(() => {
    if (!importText.trim()) {
      return { snapshot: null, summary: null, error: null };
    }
    try {
      const snap = parseBackupInput(importText);
      return { snapshot: snap, summary: summarizeBackup(snap), error: null };
    } catch (err) {
      return {
        snapshot: null,
        summary: null,
        error: err instanceof Error ? err.message : "備份格式無法解析",
      };
    }
  }, [importText]);

  if (!open) return null;

  const handleCopyCode = async () => {
    if (!backupCode) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(backupCode);
      } else {
        throw new Error("no clipboard");
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2600);
    } catch {
      // Fallback for iOS Safari standalone / non-HTTPS contexts
      setShowRawCode(true);
      setTimeout(() => {
        const el = codeBoxRef.current;
        if (el) {
          el.focus();
          el.select();
          try {
            document.execCommand("copy");
            setCopied(true);
            setTimeout(() => setCopied(false), 2600);
          } catch {}
        }
      }, 40);
    }
  };

  const handleDownloadJson = () => {
    if (!snapshot) return;
    const filename = downloadBackupJson(snapshot);
    setDownloadedFile(filename);
    setTimeout(() => setDownloadedFile(null), 3000);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      setImportText(text);
      setImportFileName(file.name);
      setRestoreError(null);
    } catch {
      setRestoreError("讀取檔案失敗，請重試一次");
    } finally {
      e.target.value = "";
    }
  };

  const handleConfirmRestore = async () => {
    if (!parsedImport.snapshot || restoring) return;
    setRestoring(true);
    setRestoreError(null);
    try {
      await restoreBackupSnapshot(parsedImport.snapshot);
      setRestoredDone(true);
      onRestored?.();
      setTimeout(() => {
        window.location.reload();
      }, 950);
    } catch {
      setRestoreError("還原時發生錯誤，請重新再試");
      setRestoring(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 backdrop-blur-[2px] sm:items-center sm:p-4"
      style={swipe.backdropStyle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="備份與還原個人進度"
        style={swipe.sheetStyle}
        {...swipe.sheetTouchProps}
        className="flex max-h-[88dvh] w-full max-w-[460px] flex-col overflow-hidden rounded-t-3xl border border-paper-border bg-paper-card shadow-2xl sm:rounded-3xl"
      >
        {/* Drag handle for swipe-down dismiss */}
        <div
          {...swipe.handlePointerProps}
          className="flex cursor-grab justify-center pt-2.5 pb-1 active:cursor-grabbing sm:hidden"
        >
          <span className="h-1 w-10 rounded-full bg-paper-border" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-paper-border px-5 pt-3 pb-3.5 sm:pt-4">
          <div>
            <div className="mb-1 inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-subtle">
              <HardDrive className="h-3 w-3 text-sage-dark" />
              DEVICE BACKUP · 進度轉移
            </div>
            <h2 className="font-serif text-lg font-semibold text-ink">
              備份與還原個人紀錄
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-paper-border bg-paper-soft text-ink-muted hover:text-ink"
            aria-label="關閉視窗"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="border-b border-paper-border bg-paper-soft/50 px-5 py-2.5">
          <div className="grid grid-cols-2 gap-1.5 rounded-2xl border border-paper-border bg-paper p-1">
            <button
              type="button"
              onClick={() => setTab("export")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
                tab === "export"
                  ? "bg-paper-card text-ink shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Download className="h-3.5 w-3.5 text-sage-dark" />
              匯出備份
            </button>
            <button
              type="button"
              onClick={() => setTab("import")}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-all ${
                tab === "import"
                  ? "bg-paper-card text-ink shadow-sm"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              <Upload className="h-3.5 w-3.5 text-terracotta-dark" />
              還原進度
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div
          ref={swipe.scrollRef}
          className="flex-1 overflow-y-auto px-5 py-4"
        >
          {tab === "export" ? (
            <div className="space-y-3.5">
              {/* Helper Note */}
              <div className="rounded-2xl border border-ochre/30 bg-ochre-soft/60 px-3.5 py-2.5 text-[11px] leading-relaxed text-[#7A5B1D]">
                <strong>重加主畫面圖示或換手機前</strong>
                ，先按下方「複製備份碼」貼到手機備忘錄（或下載{" "}
                <code className="font-mono">.json</code>{" "}
                檔），之後打開新圖示切到「還原進度」貼回即可完整帶走所有紀錄。
              </div>

              {/* Current Device Snapshot Summary */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-ink">
                    目前這台裝置將備份的內容
                  </span>
                  <span className="font-mono text-[10px] text-ink-subtle">
                    不含 API Key
                  </span>
                </div>
                {currentSummary ? (
                  <SummaryGrid summary={currentSummary} />
                ) : (
                  <div className="rounded-xl border border-paper-border bg-paper-soft p-4 text-center text-xs text-ink-muted">
                    正在讀取本機紀錄…
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  onClick={handleCopyCode}
                  disabled={!backupCode}
                  className={`retro-pill flex w-full items-center justify-center gap-2 rounded-2xl px-4 py-3 text-xs font-semibold transition-colors ${
                    copied
                      ? "border-sage bg-sage text-paper-card"
                      : "border-sage bg-sage text-paper-card hover:bg-sage-dark"
                  } disabled:opacity-50`}
                >
                  {copied ? (
                    <>
                      <Check className="h-4 w-4" />
                      已複製備份碼！快貼到備忘錄保存
                    </>
                  ) : (
                    <>
                      <Copy className="h-4 w-4" />
                      一鍵複製備份碼（最推薦，免存檔案）
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadJson}
                  disabled={!snapshot}
                  className="retro-pill flex w-full items-center justify-center gap-2 rounded-2xl border-paper-border bg-paper px-4 py-2.5 text-xs font-semibold text-ink hover:bg-paper-soft disabled:opacity-50"
                >
                  <FileJson className="h-4 w-4 text-slate-retro" />
                  {downloadedFile
                    ? `已下載 ${downloadedFile}`
                    : "下載備份檔 (.json)"}
                </button>
              </div>

              {/* Optional Manual Code Viewer */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowRawCode((v) => !v)}
                  className="text-[11px] font-medium text-ink-subtle underline decoration-paper-border underline-offset-4 hover:text-ink"
                >
                  {showRawCode ? "隱藏備份碼文字" : "檢視 / 手動選取備份碼"}
                </button>
                {showRawCode && (
                  <textarea
                    ref={codeBoxRef}
                    readOnly
                    value={backupCode}
                    rows={3}
                    onFocus={(e) => e.currentTarget.select()}
                    className="mt-2 w-full rounded-xl border border-paper-border bg-paper p-2.5 font-mono text-[10px] leading-relaxed text-ink-muted focus:border-sage focus:outline-none"
                  />
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3.5">
              {restoredDone ? (
                <div className="rounded-2xl border border-sage/40 bg-sage-soft p-5 text-center">
                  <CheckCircle2 className="mx-auto mb-2 h-8 w-8 text-sage-dark" />
                  <p className="font-serif text-base font-semibold text-sage-dark">
                    進度已成功還原！
                  </p>
                  <p className="mt-1 text-xs text-ink-muted">
                    正在重新載入 CC 幣、貓咪與單字本…
                  </p>
                </div>
              ) : (
                <>
                  {/* File Picker */}
                  <div>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,application/json,text/plain"
                      onChange={handleFileChange}
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-paper-border bg-paper-soft/70 px-4 py-3 text-xs font-semibold text-ink transition-colors hover:border-sage hover:bg-sage-soft/40"
                    >
                      <FileJson className="h-4 w-4 text-sage-dark" />
                      {importFileName
                        ? `已選取：${importFileName}`
                        : "選擇 .json 備份檔"}
                    </button>
                  </div>

                  {/* Divider */}
                  <div className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-ink-subtle">
                    <span className="h-px flex-1 bg-paper-border" />
                    或直接貼上備份碼
                    <span className="h-px flex-1 bg-paper-border" />
                  </div>

                  {/* Paste Textarea */}
                  <div>
                    <textarea
                      value={importText}
                      onChange={(e) => {
                        setImportText(e.target.value);
                        setImportFileName(null);
                        setRestoreError(null);
                      }}
                      rows={3}
                      placeholder="貼上 MEOWTAPE1:... 開頭的備份碼，或 .json 內容"
                      className="w-full rounded-2xl border border-paper-border bg-paper p-3 font-mono text-[11px] leading-relaxed text-ink placeholder:font-sans placeholder:text-ink-subtle focus:border-sage focus:outline-none"
                    />
                    {importText && (
                      <div className="mt-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => {
                            setImportText("");
                            setImportFileName(null);
                            setRestoreError(null);
                          }}
                          className="text-[11px] text-ink-subtle hover:text-ink"
                        >
                          清除貼上內容
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Validation Error */}
                  {(parsedImport.error || restoreError) && (
                    <div className="flex items-start gap-2 rounded-2xl border border-terracotta/35 bg-terracotta-soft px-3.5 py-2.5 text-xs text-terracotta-dark">
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                      <span>{restoreError ?? parsedImport.error}</span>
                    </div>
                  )}

                  {/* Valid Preview Card */}
                  {parsedImport.summary && (
                    <div className="space-y-2.5 rounded-2xl border border-sage/35 bg-sage-soft/55 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sage-dark">
                          <CheckCircle2 className="h-4 w-4" />
                          偵測到有效備份
                        </span>
                        {parsedImport.summary.exportedAtLabel && (
                          <span className="font-mono text-[10px] text-ink-muted">
                            {parsedImport.summary.exportedAtLabel}
                          </span>
                        )}
                      </div>

                      <SummaryGrid summary={parsedImport.summary} tone="sage" />

                      <button
                        type="button"
                        onClick={handleConfirmRestore}
                        disabled={restoring}
                        className="retro-pill flex w-full items-center justify-center gap-2 rounded-2xl border-terracotta bg-terracotta px-4 py-3 text-xs font-semibold text-paper-card hover:bg-terracotta-dark disabled:opacity-60"
                      >
                        <Upload className="h-4 w-4" />
                        {restoring
                          ? "正在還原進度…"
                          : "確認還原這份進度（覆蓋本機紀錄）"}
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
