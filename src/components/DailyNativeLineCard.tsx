"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  MessageCircle,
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

interface DailyNativeLineCardProps {
  onSavedWordCountChange?: () => void;
}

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

export function DailyNativeLineCard({
  onSavedWordCountChange,
}: DailyNativeLineCardProps) {
  const [idx, setIdx] = useState<number>(() => getTodayExpressionIndex());
  const [showDialogue, setShowDialogue] = useState(false);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    getAllSavedWords()
      .then((list) => setSavedIds(new Set(list.map((w) => w.id.toLowerCase()))))
      .catch(() => {});
  }, []);

  const expr = NATIVE_EXPRESSIONS[idx] ?? NATIVE_EXPRESSIONS[0];
  const pack =
    EXPRESSION_PACKS.find((p) => p.id === expr.packId) ?? EXPRESSION_PACKS[0];
  const saveId = expr.line.replace(/[.!?…]+$/, "").trim().toLowerCase();
  const isSaved = savedIds.has(saveId);

  const handleNext = () => {
    setIdx((prev) => (prev + 1) % NATIVE_EXPRESSIONS.length);
  };

  const handleSave = async () => {
    if (isSaved) return;
    const cols = await getAllCollections();
    let targetCol = cols.find((c) => c.name === "道地口語");
    if (!targetCol) {
      targetCol = await createCollection("道地口語", "ochre", "💬");
    }
    const cleanWord = expr.line.replace(/[.!?…]+$/, "").trim();
    await saveWord({
      id: saveId,
      word: cleanWord,
      pos: "phrase",
      zh: expr.zh,
      contextSentence: `${expr.dialogue[0].en} — ${expr.dialogue[1].en}`,
      example: expr.nuanceZh,
      lessonId: `expr-${expr.id}`,
      lessonTitle: `影集口語 · ${pack.label}`,
      collectionId: targetCol.id,
      savedAt: Date.now(),
      mastered: false,
    });
    setSavedIds((prev) => new Set(prev).add(saveId));
    void recordDailyWordLearned(saveId);
    onSavedWordCountChange?.();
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
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowDialogue((v) => !v)}
              className="inline-flex items-center gap-1 rounded-xl border border-paper-border bg-paper px-2.5 py-1.5 text-[11px] font-medium text-ink-muted hover:text-ink"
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

            <button
              type="button"
              onClick={handleSave}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-medium transition-colors ${
                isSaved
                  ? "border-sage/35 bg-sage-soft text-sage-dark"
                  : "border-paper-border bg-paper text-ink-muted hover:text-ink"
              }`}
            >
              {isSaved ? (
                <>
                  <BookmarkCheck className="h-3.5 w-3.5" />
                  已存「道地口語」
                </>
              ) : (
                <>
                  <Bookmark className="h-3.5 w-3.5" />
                  收藏至道地口語
                </>
              )}
            </button>
          </div>

          <Link
            href="/expressions"
            className="retro-pill inline-flex items-center gap-1 rounded-xl bg-terracotta px-3 py-1.5 text-[11px] font-semibold text-paper-card hover:bg-terracotta-dark"
          >
            情境翻卡 ({NATIVE_EXPRESSIONS.length})
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
}
