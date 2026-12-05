"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  Coins,
  Layers,
  List,
  MessageCircle,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trophy,
  Undo2,
  Volume2,
} from "lucide-react";
import {
  EXPRESSION_PACKS,
  NATIVE_EXPRESSIONS,
  type ExpressionPackId,
  type NativeExpression,
} from "@/data/nativeLines";
import {
  createCollection,
  getAllCollections,
  getAllSavedWords,
  saveWord,
} from "@/lib/db";
import {
  DAILY_WORD_GOAL,
  hasAnyUrgentCat,
  loadPetState,
  recordDailyWordLearned,
} from "@/lib/pets";
import {
  getPreferredAccent,
  setPreferredAccent,
  speakNaturalEnglish,
  stopSpeaking,
  type AccentPreference,
} from "@/lib/speech";
import { BottomNav } from "@/components/BottomNav";

const MEMORIZED_KEY = "meowtape_memorized_expr_v1";
const SWIPE_THRESHOLD = 82;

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

function loadMemorizedSet(): Set<string> {
  try {
    const raw = window.localStorage.getItem(MEMORIZED_KEY);
    if (!raw) return new Set();
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

function saveMemorizedSet(set: Set<string>) {
  try {
    window.localStorage.setItem(MEMORIZED_KEY, JSON.stringify(Array.from(set)));
  } catch {}
}

type SwipeOutcome = "known" | "later";

interface HistoryEntry {
  expr: NativeExpression;
  prevMemorized: boolean;
  outcome: SwipeOutcome;
}

export default function ExpressionsPage() {
  const [selectedPack, setSelectedPack] = useState<"ALL" | ExpressionPackId>("ALL");
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [accent, setAccent] = useState<AccentPreference>("us");
  const [memorizedIds, setMemorizedIds] = useState<Set<string>>(new Set());
  const [savedVocabIds, setSavedVocabIds] = useState<Set<string>>(new Set());
  const [savedWordCount, setSavedWordCount] = useState(0);
  const [petAlert, setPetAlert] = useState(false);

  // Flashcard state
  const [deck, setDeck] = useState<NativeExpression[]>(NATIVE_EXPRESSIONS);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [dragX, setDragX] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [exitDir, setExitDir] = useState<"left" | "right" | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [sessionCoins, setSessionCoins] = useState(0);
  const [coinToast, setCoinToast] = useState<string | null>(null);

  const pointerStartRef = useRef<{
    id: number;
    x: number;
    y: number;
    moved: boolean;
    axisLocked: "h" | "v" | null;
  } | null>(null);
  const isAnimatingRef = useRef(false);
  const coinToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setAccent(getPreferredAccent());
    setMemorizedIds(loadMemorizedSet());

    getAllSavedWords()
      .then((list) => {
        setSavedWordCount(list.length);
        setSavedVocabIds(new Set(list.map((w) => w.id.toLowerCase())));
      })
      .catch(() => {});

    loadPetState()
      .then((s) => setPetAlert(hasAnyUrgentCat(s)))
      .catch(() => {});

    return () => {
      stopSpeaking();
      if (coinToastTimerRef.current) {
        window.clearTimeout(coinToastTimerRef.current);
      }
    };
  }, []);

  const packExpressions = useMemo(() => {
    if (selectedPack === "ALL") return NATIVE_EXPRESSIONS;
    return NATIVE_EXPRESSIONS.filter((e) => e.packId === selectedPack);
  }, [selectedPack]);

  const resetDeck = useCallback((cards: NativeExpression[]) => {
    setDeck([...cards]);
    setCurrentIdx(0);
    setFlipped(false);
    setDragX(0);
    setDragY(0);
    setIsDragging(false);
    setExitDir(null);
    setHistory([]);
    isAnimatingRef.current = false;
  }, []);

  const handleSelectPack = (nextPack: "ALL" | ExpressionPackId) => {
    setSelectedPack(nextPack);
    const filtered =
      nextPack === "ALL"
        ? NATIVE_EXPRESSIONS
        : NATIVE_EXPRESSIONS.filter((e) => e.packId === nextPack);
    resetDeck(filtered);
  };

  const handleAccentChange = (next: AccentPreference) => {
    setAccent(next);
    setPreferredAccent(next);
  };

  const speak = useCallback(
    (text: string, rate = 0.94) => {
      void speakNaturalEnglish(text, { rate, accent });
    },
    [accent]
  );

  const speakDialogue = useCallback(
    (expr: NativeExpression) => {
      void speakNaturalEnglish(
        `${expr.dialogue[0].en} ... ${expr.dialogue[1].en}`,
        { rate: 0.92, accent }
      );
    },
    [accent]
  );

  const handleSaveToVocab = async (expr: NativeExpression) => {
    const cleanWord = expr.line.replace(/[.!?…]+$/, "").trim();
    const saveId = cleanWord.toLowerCase();
    if (savedVocabIds.has(saveId)) return;

    const pack =
      EXPRESSION_PACKS.find((p) => p.id === expr.packId) ?? EXPRESSION_PACKS[0];
    const cols = await getAllCollections();
    let targetCol = cols.find((c) => c.name === "道地口語");
    if (!targetCol) {
      targetCol = await createCollection("道地口語", "ochre", "💬");
    }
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
    setSavedVocabIds((prev) => new Set(prev).add(saveId));
    setSavedWordCount((c) => c + 1);
  };

  const currentCard = deck[currentIdx] ?? null;
  const nextCard = deck[currentIdx + 1] ?? null;
  const isFinished = deck.length === 0 || currentIdx >= deck.length;

  const knownHistory = useMemo(
    () => history.filter((h) => h.outcome === "known"),
    [history]
  );
  const laterHistory = useMemo(
    () => history.filter((h) => h.outcome === "later"),
    [history]
  );

  const commitSwipe = useCallback(
    (outcome: SwipeOutcome) => {
      if (!currentCard || isAnimatingRef.current) return;
      isAnimatingRef.current = true;
      setIsDragging(false);
      setExitDir(outcome === "known" ? "right" : "left");

      const target = currentCard;
      const prevMemorized = memorizedIds.has(target.id);

      setMemorizedIds((prev) => {
        const next = new Set(prev);
        if (outcome === "known") next.add(target.id);
        else next.delete(target.id);
        saveMemorizedSet(next);
        return next;
      });

      if (outcome === "known") {
        recordDailyWordLearned(`expr:${target.id}`)
          .then((res) => {
            if (res.earnedCoins > 0) {
              setSessionCoins((prev) => prev + res.earnedCoins);
              setCoinToast(
                `今日學滿 ${res.dailyCount} 句！獲得 +${res.earnedCoins} CC 幣`
              );
              if (coinToastTimerRef.current) {
                window.clearTimeout(coinToastTimerRef.current);
              }
              coinToastTimerRef.current = window.setTimeout(
                () => setCoinToast(null),
                2600
              );
            } else if (res.dailyCount > 0 && res.dailyCount < DAILY_WORD_GOAL) {
              setCoinToast(`今日任務 ${res.dailyCount}/${DAILY_WORD_GOAL}`);
              if (coinToastTimerRef.current) {
                window.clearTimeout(coinToastTimerRef.current);
              }
              coinToastTimerRef.current = window.setTimeout(
                () => setCoinToast(null),
                1700
              );
            }
            loadPetState()
              .then((s) => setPetAlert(hasAnyUrgentCat(s)))
              .catch(() => {});
          })
          .catch(() => {});
      }

      window.setTimeout(() => {
        setHistory((prev) => [
          ...prev,
          { expr: target, prevMemorized, outcome },
        ]);
        setCurrentIdx((i) => i + 1);
        setFlipped(false);
        setDragX(0);
        setDragY(0);
        setExitDir(null);
        isAnimatingRef.current = false;
      }, 220);
    },
    [currentCard, memorizedIds]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0 || isAnimatingRef.current) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    setMemorizedIds((prev) => {
      const next = new Set(prev);
      if (last.prevMemorized) next.add(last.expr.id);
      else next.delete(last.expr.id);
      saveMemorizedSet(next);
      return next;
    });
    setCurrentIdx((i) => Math.max(0, i - 1));
    setFlipped(false);
    setDragX(0);
    setDragY(0);
    setExitDir(null);
  }, [history]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isAnimatingRef.current) return;
    if ((e.target as HTMLElement).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointerStartRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      axisLocked: null,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = pointerStartRef.current;
    if (!st || st.id !== e.pointerId) return;
    const dx = e.clientX - st.x;
    const dy = e.clientY - st.y;
    if (!st.axisLocked && (Math.abs(dx) > 8 || Math.abs(dy) > 8)) {
      st.axisLocked = Math.abs(dx) >= Math.abs(dy) ? "h" : "v";
    }
    if (st.axisLocked === "h") {
      st.moved = true;
      setDragX(dx);
      setDragY(dy * 0.25);
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = pointerStartRef.current;
    if (!st || st.id !== e.pointerId) return;
    pointerStartRef.current = null;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    const finalDx = e.clientX - st.x;
    const finalDy = e.clientY - st.y;

    if (!st.moved && Math.abs(finalDx) < 10 && Math.abs(finalDy) < 10) {
      setIsDragging(false);
      setDragX(0);
      setDragY(0);
      setFlipped((f) => {
        const next = !f;
        if (next && currentCard) {
          speak(currentCard.line);
        }
        return next;
      });
      return;
    }

    if (st.axisLocked === "h" && finalDx > SWIPE_THRESHOLD) {
      commitSwipe("known");
    } else if (st.axisLocked === "h" && finalDx < -SWIPE_THRESHOLD) {
      commitSwipe("later");
    } else {
      setIsDragging(false);
      setDragX(0);
      setDragY(0);
    }
  };

  const swipeRatio = Math.min(1, Math.abs(dragX) / SWIPE_THRESHOLD);
  const rightStampOpacity =
    exitDir === "right" ? 1 : dragX > 18 ? Math.min(1, (dragX - 18) / 70) : 0;
  const leftStampOpacity =
    exitDir === "left" ? 1 : dragX < -18 ? Math.min(1, (-dragX - 18) / 70) : 0;
  const translateX =
    exitDir === "right" ? 420 : exitDir === "left" ? -420 : dragX;
  const translateY = exitDir ? -20 : dragY;
  const rotateDeg =
    exitDir === "right"
      ? 18
      : exitDir === "left"
      ? -18
      : Math.max(-18, Math.min(18, dragX * 0.048));

  const currentPackMeta = currentCard
    ? EXPRESSION_PACKS.find((p) => p.id === currentCard.packId) ??
      EXPRESSION_PACKS[0]
    : EXPRESSION_PACKS[0];

  const currentSaveId = currentCard
    ? currentCard.line.replace(/[.!?…]+$/, "").trim().toLowerCase()
    : "";

  return (
    <main className="min-h-dvh px-4 pt-5 pb-28">
      {/* Header */}
      <header className="mb-3.5 flex items-start justify-between gap-2">
        <div>
          <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-paper-border bg-paper-card px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
            <MessageCircle className="h-3 w-3 text-terracotta" />
            NATIVE EXPRESSIONS
          </div>
          <h1 className="font-serif text-2xl font-semibold text-ink">
            影集道地口語
          </h1>
        </div>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-full border border-paper-border bg-paper-card p-0.5 font-mono text-[10px]">
            <button
              type="button"
              onClick={() => handleAccentChange("us")}
              className={`rounded-full px-2 py-0.5 font-semibold ${
                accent === "us" ? "bg-ink text-paper-card" : "text-ink-muted"
              }`}
            >
              US
            </button>
            <button
              type="button"
              onClick={() => handleAccentChange("uk")}
              className={`rounded-full px-2 py-0.5 font-semibold ${
                accent === "uk" ? "bg-ink text-paper-card" : "text-ink-muted"
              }`}
            >
              UK
            </button>
          </div>
          <Link
            href="/"
            className="retro-pill inline-flex items-center gap-1 rounded-full bg-paper-card px-2.5 py-1 text-xs font-medium text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            首頁
          </Link>
        </div>
      </header>

      {/* Scenario Pack Filter Pills */}
      <div className="no-scrollbar mb-3 flex gap-1.5 overflow-x-auto pb-1">
        <button
          type="button"
          onClick={() => handleSelectPack("ALL")}
          className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
            selectedPack === "ALL"
              ? "border border-ink bg-ink text-paper-card"
              : "border border-paper-border bg-paper-card text-ink-muted hover:text-ink"
          }`}
        >
          全部 ({NATIVE_EXPRESSIONS.length})
        </button>
        {EXPRESSION_PACKS.map((pack) => {
          const active = selectedPack === pack.id;
          const count = NATIVE_EXPRESSIONS.filter(
            (e) => e.packId === pack.id
          ).length;
          return (
            <button
              key={pack.id}
              type="button"
              onClick={() => handleSelectPack(pack.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                active
                  ? "border border-ink bg-ink text-paper-card"
                  : "border border-paper-border bg-paper-card text-ink-muted hover:text-ink"
              }`}
            >
              {pack.label} ({count})
            </button>
          );
        })}
      </div>

      {/* Mode Switch: Scenario Flip vs List */}
      <div className="mb-3.5 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setViewMode("cards")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border py-2 text-xs font-semibold transition-colors ${
            viewMode === "cards"
              ? "border-sage bg-sage-soft text-sage-dark"
              : "border-paper-border bg-paper-card text-ink-muted"
          }`}
        >
          <Layers className="h-3.5 w-3.5" />
          情境翻卡
        </button>
        <button
          type="button"
          onClick={() => setViewMode("list")}
          className={`inline-flex items-center justify-center gap-1.5 rounded-2xl border py-2 text-xs font-semibold transition-colors ${
            viewMode === "list"
              ? "border-sage bg-sage-soft text-sage-dark"
              : "border-paper-border bg-paper-card text-ink-muted"
          }`}
        >
          <List className="h-3.5 w-3.5" />
          口語清單
        </button>
      </div>

      {/* ======================== MODE 1: SCENARIO FLIP CARDS ======================== */}
      {viewMode === "cards" ? (
        isFinished ? (
          <section className="space-y-4">
            <div className="retro-card rounded-3xl p-5 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-sage/35 bg-sage-soft text-sage-dark">
                <Trophy className="h-7 w-7" />
              </div>
              <h2 className="mt-3 font-serif text-2xl font-semibold text-ink">
                本組情境口語刷完了！
              </h2>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <div className="rounded-2xl border border-sage/30 bg-sage-soft/55 p-3">
                  <p className="font-mono text-[10px] font-semibold uppercase text-sage-dark">
                    MEMORIZED
                  </p>
                  <p className="mt-1 font-serif text-2xl font-semibold text-sage-dark">
                    {knownHistory.length}
                  </p>
                </div>
                <div className="rounded-2xl border border-terracotta/30 bg-terracotta-soft/55 p-3">
                  <p className="font-mono text-[10px] font-semibold uppercase text-terracotta-dark">
                    LEARN LATER
                  </p>
                  <p className="mt-1 font-serif text-2xl font-semibold text-terracotta-dark">
                    {laterHistory.length}
                  </p>
                </div>
              </div>

              {sessionCoins > 0 && (
                <div className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-ochre-soft px-3.5 py-1.5 font-mono text-xs font-semibold text-[#8B6824]">
                  <Coins className="h-4 w-4 text-ochre" />
                  本輪獲得 +{sessionCoins} CC 幣！
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              {laterHistory.length > 0 ? (
                <button
                  type="button"
                  onClick={() => resetDeck(laterHistory.map((h) => h.expr))}
                  className="retro-pill inline-flex items-center justify-center gap-1.5 rounded-2xl bg-terracotta py-3 text-xs font-semibold text-paper-card"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  重練 Learn Later ({laterHistory.length})
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => resetDeck(packExpressions)}
                  className="retro-pill inline-flex items-center justify-center gap-1.5 rounded-2xl bg-sage py-3 text-xs font-semibold text-paper-card"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  再刷一輪
                </button>
              )}
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className="retro-pill rounded-2xl bg-paper-card py-3 text-xs font-semibold text-ink"
              >
                看完整口語清單
              </button>
            </div>
          </section>
        ) : (
          <section className="space-y-3" aria-label="情境翻卡練習">
            {/* Progress Row */}
            <div className="flex items-center justify-between text-[11px] font-mono">
              <span className="inline-flex items-center gap-1 font-semibold text-terracotta-dark">
                <Clock className="h-3 w-3" />
                Later {laterHistory.length}
              </span>
              <span className="font-semibold text-ink">
                {currentIdx + 1} / {deck.length}
              </span>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 font-semibold text-sage-dark">
                  <Check className="h-3 w-3" />
                  Memorized {knownHistory.length}
                </span>
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={history.length === 0}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-paper-border bg-paper-card text-ink-muted hover:text-ink disabled:opacity-35"
                  aria-label="撤銷上一張"
                >
                  <Undo2 className="h-3 w-3" />
                </button>
              </div>
            </div>

            {coinToast && (
              <div className="flex items-center justify-center gap-1.5 rounded-2xl border border-ochre/40 bg-ochre-soft px-3 py-1.5 font-mono text-[11px] font-semibold text-[#8B6824]">
                <Coins className="h-3.5 w-3.5 text-ochre" />
                {coinToast}
              </div>
            )}

            {/* 3D Swipeable Card Stack */}
            <div
              className="relative mx-auto h-[400px] w-full select-none"
              style={{ perspective: "1200px" }}
            >
              {nextCard && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-3xl border border-paper-border bg-paper-soft/90 p-6"
                  style={{
                    transform: `scale(${0.94 + swipeRatio * 0.05}) translateY(${
                      12 - swipeRatio * 10
                    }px)`,
                    transition: isDragging ? "none" : "transform 220ms ease-out",
                  }}
                />
              )}

              <div
                key={currentCard.id}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUpOrCancel}
                onPointerCancel={handlePointerUpOrCancel}
                className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
                style={{
                  transform: `translate3d(${translateX}px, ${translateY}px, 0) rotate(${rotateDeg}deg)`,
                  opacity: exitDir ? 0 : 1,
                  transition: isDragging
                    ? "none"
                    : "transform 230ms cubic-bezier(0.22, 1, 0.36, 1), opacity 210ms ease-out",
                }}
              >
                {rightStampOpacity > 0.02 && (
                  <div
                    className="pointer-events-none absolute top-5 left-5 z-20 rounded-xl border-2 border-sage bg-sage-soft/95 px-3 py-1 font-mono text-sm font-bold tracking-wider text-sage-dark"
                    style={{
                      opacity: rightStampOpacity,
                      transform: "rotate(-10deg)",
                    }}
                  >
                    ✓ MEMORIZED
                  </div>
                )}
                {leftStampOpacity > 0.02 && (
                  <div
                    className="pointer-events-none absolute top-5 right-5 z-20 rounded-xl border-2 border-terracotta bg-terracotta-soft/95 px-3 py-1 font-mono text-sm font-bold tracking-wider text-terracotta-dark"
                    style={{
                      opacity: leftStampOpacity,
                      transform: "rotate(10deg)",
                    }}
                  >
                    ↺ LEARN LATER
                  </div>
                )}

                <div
                  className="relative h-full w-full"
                  style={{
                    transformStyle: "preserve-3d",
                    transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
                    transition: "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
                  }}
                >
                  {/* FRONT FACE: CHINESE TV SCENARIO */}
                  <div
                    className="retro-card absolute inset-0 flex flex-col justify-between rounded-3xl p-6"
                    style={{
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                          PACK_BADGE[currentPackMeta.tone]
                        }`}
                      >
                        {currentPackMeta.label}
                      </span>
                      <span className="font-mono text-[10px] text-ink-subtle">
                        SCENE {String(currentIdx + 1).padStart(2, "0")}
                      </span>
                    </div>

                    <div className="px-1 text-center">
                      <p className="font-mono text-[11px] font-semibold uppercase tracking-widest text-terracotta">
                        這時候美劇裡老外會怎麼說？
                      </p>
                      <h2 className="mt-4 font-serif text-xl font-semibold leading-relaxed text-ink">
                        {currentCard.scenarioZh}
                      </h2>
                    </div>

                    <div className="border-t border-paper-border/70 pt-3 text-center">
                      <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-sage-dark">
                        <Sparkles className="h-3.5 w-3.5" />
                        點一下卡片揭曉道地英文與對話
                      </span>
                    </div>
                  </div>

                  {/* BACK FACE: NATIVE LINE + 2-TURN TV DIALOGUE */}
                  <div
                    className="retro-card absolute inset-0 flex flex-col justify-between rounded-3xl p-5"
                    style={{
                      backfaceVisibility: "hidden",
                      WebkitBackfaceVisibility: "hidden",
                      transform: "rotateY(180deg)",
                    }}
                  >
                    <div className="flex shrink-0 items-start justify-between gap-2 border-b border-paper-border/70 pb-3">
                      <div className="min-w-0">
                        <h3 className="font-serif text-2xl font-semibold leading-tight text-ink">
                          {currentCard.line}
                        </h3>
                        <p className="mt-1 text-sm font-semibold text-sage-dark">
                          {currentCard.zh}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => speak(currentCard.line)}
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-slate-soft text-slate-retro hover:bg-slate-retro hover:text-paper-card"
                        aria-label="朗讀道地句子"
                      >
                        <Volume2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="my-2.5 flex-1 space-y-2.5 overflow-y-auto pr-0.5">
                      {/* 2-Turn TV Dialogue */}
                      <div className="space-y-2 rounded-2xl border border-paper-border/80 bg-paper p-3">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-ink-subtle">
                            影集小對話
                          </span>
                          <button
                            type="button"
                            onClick={() => speakDialogue(currentCard)}
                            className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-slate-retro hover:underline"
                          >
                            <Volume2 className="h-3 w-3" />
                            唸對話
                          </button>
                        </div>
                        {currentCard.dialogue.map((turn, ti) => (
                          <div key={ti} className="flex items-start gap-2">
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
                              <p className="text-[11px] text-ink-muted">
                                {turn.zh}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Nuance Note */}
                      <p className="rounded-2xl border border-ochre/25 bg-ochre-soft/45 px-3 py-2 text-[11px] leading-relaxed text-ink">
                        💡 {currentCard.nuanceZh}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center justify-between border-t border-paper-border/70 pt-2">
                      <span className="font-mono text-[10px] text-ink-subtle">
                        再點一下翻回情境題
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleSaveToVocab(currentCard)}
                        className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          savedVocabIds.has(currentSaveId)
                            ? "border-sage/35 bg-sage-soft text-sage-dark"
                            : "border-paper-border bg-paper text-ink hover:border-sage"
                        }`}
                      >
                        {savedVocabIds.has(currentSaveId) ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5" />
                            已存「道地口語」
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5" />
                            存至「道地口語」
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => commitSwipe("later")}
                className="retro-pill flex items-center justify-center gap-1.5 rounded-2xl border border-terracotta/30 bg-terracotta-soft py-3 text-xs font-semibold text-terracotta-dark hover:bg-terracotta hover:text-paper-card"
              >
                <Clock className="h-4 w-4" />
                Learn Later
              </button>

              <button
                type="button"
                onClick={() => {
                  setFlipped((f) => {
                    const next = !f;
                    if (next && currentCard) speak(currentCard.line);
                    return next;
                  });
                }}
                className="retro-pill flex h-11 w-11 items-center justify-center rounded-2xl bg-paper-card text-ink-muted hover:text-ink"
                aria-label="翻轉卡片"
              >
                <RotateCw className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => commitSwipe("known")}
                className="retro-pill flex items-center justify-center gap-1.5 rounded-2xl bg-sage py-3 text-xs font-semibold text-paper-card hover:bg-sage-dark"
              >
                <Check className="h-4 w-4" />
                Memorized
              </button>
            </div>
          </section>
        )
      ) : (
        /* ======================== MODE 2: BROWSE LIST ======================== */
        <ul className="space-y-3">
          {packExpressions.map((expr) => {
            const pack =
              EXPRESSION_PACKS.find((p) => p.id === expr.packId) ??
              EXPRESSION_PACKS[0];
            const saveId = expr.line
              .replace(/[.!?…]+$/, "")
              .trim()
              .toLowerCase();
            const isSaved = savedVocabIds.has(saveId);
            const isMem = memorizedIds.has(expr.id);
            return (
              <li key={expr.id} className="retro-card rounded-2xl p-4">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="mb-1 flex items-center gap-1.5">
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                          PACK_BADGE[pack.tone]
                        }`}
                      >
                        {pack.label}
                      </span>
                      {isMem && (
                        <span className="font-mono text-[9px] font-semibold text-sage-dark">
                          ✓ MEMORIZED
                        </span>
                      )}
                    </div>
                    <h3 className="font-serif text-lg font-semibold text-ink">
                      {expr.line}
                    </h3>
                    <p className="mt-0.5 text-sm font-medium text-sage-dark">
                      {expr.zh}
                    </p>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => speak(expr.line)}
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-soft text-slate-retro hover:bg-slate-retro hover:text-paper-card"
                      aria-label={`朗讀 ${expr.line}`}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSaveToVocab(expr)}
                      className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                        isSaved
                          ? "border-sage/40 bg-sage-soft text-sage-dark"
                          : "border-paper-border bg-paper text-ink-muted hover:text-ink"
                      }`}
                      aria-label="收藏到單字本"
                    >
                      {isSaved ? (
                        <BookmarkCheck className="h-4 w-4" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="mt-2.5 space-y-1.5 rounded-xl border border-paper-border/70 bg-paper px-3 py-2 text-xs">
                  {expr.dialogue.map((turn, ti) => (
                    <p key={ti} className="leading-relaxed text-ink">
                      <span className="mr-1.5 font-mono text-[10px] font-bold text-ink-subtle">
                        {turn.speaker}:
                      </span>
                      <span className="font-serif">{turn.en}</span>
                      <span className="ml-1.5 text-[11px] text-ink-muted">
                        （{turn.zh}）
                      </span>
                    </p>
                  ))}
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-ink-muted">
                  💡 {expr.nuanceZh}
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <BottomNav savedCount={savedWordCount} petAlert={petAlert} />
    </main>
  );
}
