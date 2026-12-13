"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  FolderPlus,
  MessageCircle,
  Plus,
  Shuffle,
  Volume2,
} from "lucide-react";
import {
  EXPRESSION_PACKS,
  NATIVE_EXPRESSIONS,
  getTodayExpressionIndex,
} from "@/data/nativeLines";
import {
  createCollection,
  getAllCollections,
  getAllSavedWords,
  saveWord,
} from "@/lib/db";
import { recordDailyWordLearned } from "@/lib/pets";
import { speakNaturalEnglish } from "@/lib/speech";
import type { CollectionTone, VocabCollection } from "@/lib/types";

interface DailyNativeLineCardProps {
  onSavedWordCountChange?: () => void;
}

const LAST_COLLECTION_KEY = "meowtape_last_collection_v1";

const NEW_TONES: CollectionTone[] = [
  "ochre",
  "terracotta",
  "sage",
  "slate",
  "plum",
  "rose",
  "olive",
  "espresso",
];

const PACK_BADGE: Record<string, string> = {
  terracotta: "bg-terracotta-soft text-terracotta-dark border-terracotta/25",
  sage: "bg-sage-soft text-sage-dark border-sage/25",
  slate: "bg-slate-soft text-slate-retro border-slate-retro/25",
  ochre: "bg-ochre-soft text-[#8B6824] border-ochre/30",
  plum: "bg-[#EFE7EC] text-[#634659] border-[#86647B]/30",
  rose: "bg-[#F4E7E8] text-[#8B5055] border-[#B8787D]/30",
  olive: "bg-[#ECEEE1] text-[#565D36] border-[#7A8252]/30",
  espresso: "bg-[#EFE8E1] text-[#664833] border-[#8A654A]/30",
};

function getColEmoji(col: VocabCollection): string {
  if (col.emoji) return col.emoji;
  if (col.id === "default") return "📚";
  if (col.name.includes("口語")) return "💬";
  if (col.name.includes("新聞") || col.name.includes("BBC")) return "📰";
  return "📌";
}

export function DailyNativeLineCard({
  onSavedWordCountChange,
}: DailyNativeLineCardProps) {
  const [idx, setIdx] = useState<number>(() => getTodayExpressionIndex());
  const [showDialogue, setShowDialogue] = useState(false);
  const [savedColMap, setSavedColMap] = useState<Record<string, string>>({});
  const [collections, setCollections] = useState<VocabCollection[]>([]);
  const [pickedColId, setPickedColId] = useState<string>("");
  const [pickerOpen, setPickerOpen] = useState(false);
  const [creatingCol, setCreatingCol] = useState(false);
  const [newColName, setNewColName] = useState("");

  useEffect(() => {
    Promise.all([getAllSavedWords(), getAllCollections()])
      .then(([list, cols]) => {
        const map: Record<string, string> = {};
        for (const w of list) {
          map[w.id.toLowerCase()] = w.collectionId ?? "";
        }
        setSavedColMap(map);
        setCollections(cols);

        let defaultId = "";
        try {
          const last = window.localStorage.getItem(LAST_COLLECTION_KEY);
          if (last && cols.some((c) => c.id === last)) {
            defaultId = last;
          }
        } catch {}
        if (!defaultId) {
          const spoken = cols.find((c) => c.name === "道地口語");
          defaultId = spoken?.id ?? cols[0]?.id ?? "";
        }
        setPickedColId(defaultId);
      })
      .catch(() => {});
  }, []);

  const expr = NATIVE_EXPRESSIONS[idx] ?? NATIVE_EXPRESSIONS[0];
  const pack =
    EXPRESSION_PACKS.find((p) => p.id === expr.packId) ?? EXPRESSION_PACKS[0];
  const saveId = expr.line.replace(/[.!?…]+$/, "").trim().toLowerCase();
  const isSaved = Object.prototype.hasOwnProperty.call(savedColMap, saveId);
  const savedColId = isSaved ? savedColMap[saveId] : null;
  const activeColId = isSaved && savedColId !== null ? savedColId : pickedColId;
  const activeColName =
    collections.find((c) => c.id === activeColId)?.name ??
    (collections.length === 0 ? "道地口語" : "全部單字");

  const handleNext = () => {
    setIdx((prev) => (prev + 1) % NATIVE_EXPRESSIONS.length);
    setPickerOpen(false);
    setCreatingCol(false);
  };

  const saveToCollection = async (explicitColId?: string) => {
    let targetId = explicitColId ?? pickedColId;
    if (!targetId) {
      const cols = await getAllCollections();
      let targetCol = cols.find((c) => c.name === "道地口語") ?? cols[0];
      if (!targetCol) {
        targetCol = await createCollection("道地口語", "ochre", "💬");
        setCollections((prev) => [...prev, targetCol!]);
      }
      targetId = targetCol.id;
      setPickedColId(targetId);
    }

    const cleanWord = expr.line.replace(/[.!?…]+$/, "").trim();
    const alreadyHad = isSaved;
    await saveWord({
      id: saveId,
      word: cleanWord,
      pos: "phrase",
      zh: expr.zh,
      contextSentence: `${expr.dialogue[0].en} — ${expr.dialogue[1].en}`,
      example: expr.nuanceZh,
      lessonId: `expr-${expr.id}`,
      lessonTitle: `影集口語 · ${pack.label}`,
      collectionId: targetId,
      savedAt: Date.now(),
      mastered: false,
    });
    try {
      window.localStorage.setItem(LAST_COLLECTION_KEY, targetId);
    } catch {}
    setSavedColMap((prev) => ({ ...prev, [saveId]: targetId }));
    setPickedColId(targetId);
    if (!alreadyHad) {
      void recordDailyWordLearned(saveId);
      onSavedWordCountChange?.();
    }
  };

  const handleCreateCol = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newColName.trim();
    if (!cleaned) return;
    const tone = NEW_TONES[collections.length % NEW_TONES.length];
    const created = await createCollection(cleaned, tone, "📌");
    setCollections((prev) => [...prev, created]);
    setNewColName("");
    setCreatingCol(false);
    await saveToCollection(created.id);
    setPickerOpen(false);
  };

  return (
    <section
      className="retro-card mb-4 overflow-hidden rounded-3xl"
      aria-label="今日道地一句"
    >
      {/* Top Strip */}
      <div className="flex items-center justify-between border-b border-paper-border/75 bg-paper-soft/70 px-4 py-2">
        <div className="flex items-center gap-1.5">
          <MessageCircle className="h-3.5 w-3.5 text-terracotta" />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-muted">
            TODAY&apos;S NATIVE LINE
          </span>
          <span
            className={`rounded-md border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
              PACK_BADGE[pack.tone]
            }`}
          >
            {pack.label}
          </span>
        </div>

        <button
          type="button"
          onClick={handleNext}
          className="inline-flex items-center gap-1 rounded-full border border-paper-border bg-paper-card px-2 py-0.5 font-mono text-[10px] font-medium text-ink-muted hover:text-ink"
        >
          <Shuffle className="h-2.5 w-2.5" />
          換一句
        </button>
      </div>

      {/* Main Expression Body */}
      <div className="p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-serif text-xl font-semibold leading-snug text-ink">
              {expr.line}
            </h2>
            <p className="mt-1 text-sm font-medium text-sage-dark">{expr.zh}</p>
          </div>

          <button
            type="button"
            onClick={() => void speakNaturalEnglish(expr.line, { rate: 0.94 })}
            className="retro-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-soft text-slate-retro hover:bg-slate-retro hover:text-paper-card"
            aria-label={`朗讀 ${expr.line}`}
          >
            <Volume2 className="h-4 w-4" />
          </button>
        </div>

        {/* Expandable 2-Turn TV Dialogue */}
        {showDialogue && (
          <div className="mt-3 space-y-2 rounded-2xl border border-paper-border/80 bg-paper p-3">
            {expr.dialogue.map((turn, i) => (
              <div key={i} className="flex items-start gap-2">
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold ${
                    turn.speaker === "A"
                      ? "bg-paper-soft text-ink-muted"
                      : "bg-sage-soft text-sage-dark"
                  }`}
                >
                  {turn.speaker}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-serif text-xs font-medium leading-relaxed text-ink">
                    {turn.en}
                  </p>
                  <p className="text-[11px] text-ink-muted">{turn.zh}</p>
                </div>
              </div>
            ))}
            <p className="border-t border-paper-border/70 pt-2 text-[11px] leading-relaxed text-ink-muted">
              💡 {expr.nuanceZh}
            </p>
          </div>
        )}

        {/* Action Row */}
        <div className="mt-3.5 flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowDialogue((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-paper-border bg-paper px-2.5 py-1.5 text-[11px] font-medium text-ink-muted hover:text-ink"
            >
              {showDialogue ? (
                <>
                  <ChevronUp className="h-3.5 w-3.5" />
                  收合對話
                </>
              ) : (
                <>
                  <ChevronDown className="h-3.5 w-3.5" />
                  看影集對話
                </>
              )}
            </button>

            <div
              className={`inline-flex min-w-0 items-center overflow-hidden rounded-xl border transition-colors ${
                isSaved
                  ? "border-sage/35 bg-sage-soft text-sage-dark"
                  : "border-paper-border bg-paper text-ink-muted"
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  if (isSaved) {
                    setPickerOpen((v) => !v);
                  } else {
                    void saveToCollection();
                  }
                }}
                className="inline-flex min-w-0 items-center gap-1 px-2.5 py-1.5 text-[11px] font-medium hover:text-ink"
              >
                {isSaved ? (
                  <>
                    <BookmarkCheck className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">已存「{activeColName}」</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">存至「{activeColName}」</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setPickerOpen((v) => !v)}
                className="border-l border-current/15 px-1.5 py-1.5 hover:bg-ink/5"
                aria-label="選擇要存入的單字集合"
                title="選擇要存入的單字集合"
              >
                <ChevronDown
                  className={`h-3 w-3 transition-transform ${
                    pickerOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>
          </div>

          <Link
            href="/expressions"
            className="retro-pill inline-flex shrink-0 items-center gap-1 rounded-xl bg-terracotta px-3 py-1.5 text-[11px] font-semibold text-paper-card hover:bg-terracotta-dark"
          >
            情境翻卡
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Inline Collection Picker Drawer */}
        {pickerOpen && (
          <div className="mt-2.5 rounded-2xl border border-paper-border/80 bg-paper p-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                {isSaved ? "更改這句的單字集合" : "選擇要加入的單字集合"}
              </span>
              <button
                type="button"
                onClick={() => setCreatingCol((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-terracotta-dark hover:underline"
              >
                <FolderPlus className="h-3 w-3" />
                {creatingCol ? "取消" : "+ 新建"}
              </button>
            </div>

            {creatingCol && (
              <form onSubmit={handleCreateCol} className="mb-2 flex gap-1.5">
                <input
                  type="text"
                  autoFocus
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  placeholder="輸入新集合名稱"
                  className="min-w-0 flex-1 rounded-xl border border-paper-border bg-paper-card px-2.5 py-1 text-xs text-ink placeholder:text-ink-subtle focus:border-sage focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!newColName.trim()}
                  className="retro-pill inline-flex items-center gap-0.5 rounded-xl bg-terracotta px-2.5 py-1 text-xs font-semibold text-paper-card disabled:opacity-45"
                >
                  <Plus className="h-3 w-3" />
                  建立
                </button>
              </form>
            )}

            <div className="flex flex-wrap gap-1.5">
              {collections.map((col) => {
                const selected = activeColId === col.id;
                return (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => {
                      void saveToCollection(col.id);
                      setPickerOpen(false);
                    }}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors ${
                      selected
                        ? "border border-ink bg-ink text-paper-card"
                        : "border border-paper-border bg-paper-card text-ink-muted hover:text-ink"
                    }`}
                  >
                    <span aria-hidden="true">{getColEmoji(col)}</span>
                    <span>{col.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
