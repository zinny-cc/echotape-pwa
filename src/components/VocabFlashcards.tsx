"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Clock,
  Coins,
  GraduationCap,
  RotateCcw,
  RotateCw,
  Sparkles,
  Trophy,
  Undo2,
  Volume2,
} from "lucide-react";
import { DAILY_WORD_GOAL, recordDailyWordLearned } from "@/lib/pets";
import {
  getPreferredAccent,
  setPreferredAccent,
  speakNaturalEnglish,
  stopSpeaking,
  type AccentPreference,
} from "@/lib/speech";
import type { SavedWord } from "@/lib/types";

interface VocabFlashcardsProps {
  words: SavedWord[];
  scopeLabel?: string;
  onExit: () => void;
  onOpenQuiz: () => void;
  onSetWordMastered: (id: string, mastered: boolean) => Promise<void>;
  onPetStateChange?: () => void;
}

type SwipeOutcome = "known" | "later";

interface HistoryEntry {
  word: SavedWord;
  prevMastered: boolean;
  outcome: SwipeOutcome;
}

const SWIPE_THRESHOLD = 68;
const FLICK_MIN_DX = 36;
const FLICK_VELOCITY = 0.35; // px per ms

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function HighlightedSentence({
  sentence,
  word,
}: {
  sentence: string;
  word: string;
}) {
  const clean = word.trim();
  if (!clean) return <>{sentence}</>;
  const regex = new RegExp(`(${escapeRegExp(clean)})`, "gi");
  const parts = sentence.split(regex);
  return (
    <>
      {parts.map((part, i) =>
        part.toLowerCase() === clean.toLowerCase() ? (
          <mark
            key={i}
            className="rounded bg-sage-soft px-1 py-0.5 font-semibold not-italic text-sage-dark"
          >
            {part}
          </mark>
        ) : (
          <span key={i}>{part}</span>
        )
      )}
    </>
  );
}

export function VocabFlashcards({
  words,
  scopeLabel,
  onExit,
  onOpenQuiz,
  onSetWordMastered,
  onPetStateChange,
}: VocabFlashcardsProps) {
  const unmasteredInitial = useMemo(
    () => words.filter((w) => !w.mastered),
    [words]
  );

  const [deckMode, setDeckMode] = useState<"learning" | "all">(() =>
    unmasteredInitial.length > 0 ? "learning" : "all"
  );
  const [deck, setDeck] = useState<SavedWord[]>(() =>
    unmasteredInitial.length > 0 ? [...unmasteredInitial] : [...words]
  );
  const [currentIdx, setCurrentIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [accent, setAccent] = useState<AccentPreference>("us");

  // Swipe gesture state
  const [dragX, setDragX] = useState(0);
  const [dragY, setDragY] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [exitDir, setExitDir] = useState<"left" | "right" | null>(null);

  // Session progress & undo history
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [sessionCoins, setSessionCoins] = useState(0);
  const [coinToast, setCoinToast] = useState<string | null>(null);

  const pointerStartRef = useRef<{
    id: number;
    x: number;
    y: number;
    lastDx: number;
    lastDy: number;
    startTime: number;
    moved: boolean;
    axisLocked: "h" | "v" | null;
  } | null>(null);
  const cardStackRef = useRef<HTMLDivElement | null>(null);
  const isAnimatingRef = useRef(false);
  const coinToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setAccent(getPreferredAccent());
    return () => {
      stopSpeaking();
      if (coinToastTimerRef.current) {
        window.clearTimeout(coinToastTimerRef.current);
      }
    };
  }, []);

  const handleAccentChange = (next: AccentPreference) => {
    setAccent(next);
    setPreferredAccent(next);
  };

  const speak = useCallback(
    (text: string, rate = 0.96) => {
      void speakNaturalEnglish(text, { rate, accent });
    },
    [accent]
  );

  const startDeck = useCallback((cards: SavedWord[], modeLabel?: "learning" | "all") => {
    if (modeLabel) setDeckMode(modeLabel);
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

  const handleSwitchMode = (nextMode: "learning" | "all") => {
    const nextCards =
      nextMode === "learning"
        ? words.filter((w) => !w.mastered)
        : words;
    if (nextCards.length === 0) return;
    startDeck(nextCards, nextMode);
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

      const targetCard = currentCard;
      const prevMastered = Boolean(targetCard.mastered);

      // Persist mastery & award daily CC coin progress on right-swipe ("記得了")
      void onSetWordMastered(targetCard.id, outcome === "known");

      if (outcome === "known") {
        recordDailyWordLearned(targetCard.id)
          .then((res) => {
            if (res.earnedCoins > 0) {
              setSessionCoins((prev) => prev + res.earnedCoins);
              setCoinToast(
                `今日學滿 ${res.dailyCount} 字！獲得 +${res.earnedCoins} CC 幣`
              );
              if (coinToastTimerRef.current) {
                window.clearTimeout(coinToastTimerRef.current);
              }
              coinToastTimerRef.current = window.setTimeout(
                () => setCoinToast(null),
                2600
              );
            } else if (res.dailyCount > 0 && res.dailyCount < DAILY_WORD_GOAL) {
              setCoinToast(
                `今日學習 ${res.dailyCount}/${DAILY_WORD_GOAL} 字`
              );
              if (coinToastTimerRef.current) {
                window.clearTimeout(coinToastTimerRef.current);
              }
              coinToastTimerRef.current = window.setTimeout(
                () => setCoinToast(null),
                1800
              );
            }
            onPetStateChange?.();
          })
          .catch(() => {});
      }

      window.setTimeout(() => {
        setHistory((prev) => [
          ...prev,
          { word: targetCard, prevMastered, outcome },
        ]);
        setCurrentIdx((i) => i + 1);
        setFlipped(false);
        setDragX(0);
        setDragY(0);
        setExitDir(null);
        isAnimatingRef.current = false;
      }, 220);
    },
    [currentCard, onSetWordMastered, onPetStateChange]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0 || isAnimatingRef.current) return;
    const last = history[history.length - 1];
    setHistory((prev) => prev.slice(0, -1));
    void onSetWordMastered(last.word.id, last.prevMastered);
    setCurrentIdx((i) => Math.max(0, i - 1));
    setFlipped(false);
    setDragX(0);
    setDragY(0);
    setExitDir(null);
  }, [history, onSetWordMastered]);

  // Desktop keyboard shortcuts: Space/Enter flip, Left = Learn Later, Right = Known, Z = Undo
  useEffect(() => {
    if (isFinished) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        commitSwipe("known");
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        commitSwipe("later");
      } else if (e.key.toLowerCase() === "z" && (e.metaKey || e.ctrlKey || !e.shiftKey)) {
        if (history.length > 0 && !e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          handleUndo();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFinished, commitSwipe, handleUndo, history.length]);

  // Prevent iOS Safari / Android Chrome from hijacking horizontal card swipes
  useEffect(() => {
    const el = cardStackRef.current;
    if (!el || isFinished) return;
    const onTouchMove = (e: TouchEvent) => {
      const st = pointerStartRef.current;
      if (!st || e.touches.length !== 1) return;
      const t = e.touches[0];
      const dx = t.clientX - st.x;
      const dy = t.clientY - st.y;
      if (
        st.axisLocked === "h" ||
        (!st.axisLocked &&
          Math.abs(dx) > 6 &&
          Math.abs(dx) * 1.15 >= Math.abs(dy))
      ) {
        e.preventDefault();
      }
    };
    el.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => el.removeEventListener("touchmove", onTouchMove);
  }, [isFinished, currentIdx]);

  // Pointer drag handlers for silky touch + mouse swipe
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isAnimatingRef.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    // Ignore pointer starts on interactive buttons (audio speaker, etc.)
    if ((e.target as HTMLElement).closest("button")) return;
    if (e.pointerType !== "touch") {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {}
    }
    pointerStartRef.current = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      lastDx: 0,
      lastDy: 0,
      startTime: performance.now(),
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

    if (!st.axisLocked && (Math.abs(dx) > 6 || Math.abs(dy) > 6)) {
      st.axisLocked = Math.abs(dx) * 1.15 >= Math.abs(dy) ? "h" : "v";
    }

    if (st.axisLocked === "h") {
      st.moved = true;
      st.lastDx = dx;
      st.lastDy = dy;
      setDragX(dx);
      setDragY(dy * 0.18);
    }
  };

  const releaseCaptureIfNeeded = (
    el: HTMLDivElement,
    pointerId: number
  ) => {
    try {
      if (el.hasPointerCapture(pointerId)) {
        el.releasePointerCapture(pointerId);
      }
    } catch {}
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = pointerStartRef.current;
    if (!st || st.id !== e.pointerId) return;
    pointerStartRef.current = null;
    releaseCaptureIfNeeded(e.currentTarget, e.pointerId);

    const isZeroedSynthetic =
      e.clientX === 0 && e.clientY === 0 && st.moved;
    const finalDx = isZeroedSynthetic ? st.lastDx : e.clientX - st.x;
    const finalDy = isZeroedSynthetic ? st.lastDy : e.clientY - st.y;

    if (!st.moved && Math.abs(finalDx) < 10 && Math.abs(finalDy) < 10) {
      // Crisp tap -> flip card!
      setIsDragging(false);
      setDragX(0);
      setDragY(0);
      setFlipped((f) => !f);
      return;
    }

    const elapsedMs = Math.max(16, performance.now() - st.startTime);
    const velocity = finalDx / elapsedMs;

    if (
      st.axisLocked === "h" &&
      (finalDx > SWIPE_THRESHOLD ||
        (finalDx > FLICK_MIN_DX && velocity > FLICK_VELOCITY))
    ) {
      commitSwipe("known");
    } else if (
      st.axisLocked === "h" &&
      (finalDx < -SWIPE_THRESHOLD ||
        (finalDx < -FLICK_MIN_DX && velocity < -FLICK_VELOCITY))
    ) {
      commitSwipe("later");
    } else {
      // Snap smoothly back to center
      setIsDragging(false);
      setDragX(0);
      setDragY(0);
    }
  };

  // Never trust e.clientX on pointercancel (iOS Safari often reports 0, which
  // turned right-swipes into negative finalDx -> false left-swipes!)
  const handlePointerCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    const st = pointerStartRef.current;
    if (!st || st.id !== e.pointerId) return;
    pointerStartRef.current = null;
    releaseCaptureIfNeeded(e.currentTarget, e.pointerId);

    if (st.axisLocked === "h" && st.lastDx > SWIPE_THRESHOLD) {
      commitSwipe("known");
    } else if (st.axisLocked === "h" && st.lastDx < -SWIPE_THRESHOLD) {
      commitSwipe("later");
    } else {
      setIsDragging(false);
      setDragX(0);
      setDragY(0);
    }
  };

  // ======================== SUMMARY SCREEN ========================
  if (isFinished) {
    const laterCards = laterHistory.map((h) => h.word);
    return (
      <section className="space-y-4" aria-label="單字卡學習完成">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onExit}
            className="retro-pill inline-flex items-center gap-1.5 rounded-full bg-paper-card px-3 py-1.5 text-xs font-medium text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回單字本
          </button>
          {history.length > 0 && (
            <button
              type="button"
              onClick={handleUndo}
              className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
            >
              <Undo2 className="h-3.5 w-3.5" />
              撤銷最後一張
            </button>
          )}
        </div>

        <div className="retro-card rounded-3xl p-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-sage/35 bg-sage-soft text-sage-dark">
            <Trophy className="h-7 w-7" />
          </div>
          <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-ink-subtle">
            FLASHCARD SESSION COMPLETE
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-ink">
            本輪單字卡完成！
          </h2>
          {scopeLabel && (
            <p className="mt-1 text-xs text-ink-muted">學習範圍：{scopeLabel}</p>
          )}

          <div className="mt-4 grid grid-cols-2 gap-2.5">
            <div className="rounded-2xl border border-sage/30 bg-sage-soft/55 p-3">
              <p className="font-mono text-[10px] font-semibold uppercase text-sage-dark">
                MEMORIZED · RIGHT
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold text-sage-dark">
                {knownHistory.length}
              </p>
            </div>
            <div className="rounded-2xl border border-terracotta/30 bg-terracotta-soft/55 p-3">
              <p className="font-mono text-[10px] font-semibold uppercase text-terracotta-dark">
                LEARN LATER · LEFT
              </p>
              <p className="mt-1 font-serif text-2xl font-semibold text-terracotta-dark">
                {laterHistory.length}
              </p>
            </div>
          </div>

          {sessionCoins > 0 && (
            <div className="mt-4 flex flex-col items-center gap-1.5 rounded-2xl border border-ochre/40 bg-ochre-soft p-3 text-[#8B6824]">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <Coins className="h-4 w-4 text-ochre" />
                本輪學習獲得 +{sessionCoins} CC 幣！
              </p>
              <Link
                href="/pets"
                className="font-mono text-[11px] font-bold underline"
              >
                去 CC狗窩餵 Verdi 與牛肝菌 →
              </Link>
            </div>
          )}
        </div>

        {laterCards.length > 0 && (
          <div className="retro-card rounded-2xl p-4">
            <p className="mb-2 font-mono text-[10px] font-semibold uppercase tracking-wider text-terracotta-dark">
              LEARN LATER 清單 ({laterCards.length})
            </p>
            <ul className="space-y-2">
              {laterCards.map((w) => (
                <li
                  key={w.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-paper-border/70 bg-paper px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="font-serif text-sm font-semibold text-ink">
                      {w.word}
                    </p>
                    <p className="truncate text-[11px] text-ink-muted">
                      {w.zh.split("｜")[0]?.trim()}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => speak(w.word)}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-soft text-slate-retro"
                    aria-label={`朗讀 ${w.word}`}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2.5">
          {laterCards.length > 0 ? (
            <button
              type="button"
              onClick={() => startDeck(laterCards)}
              className="retro-pill inline-flex items-center justify-center gap-1.5 rounded-2xl bg-terracotta py-3 text-xs font-semibold text-paper-card"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              重練 Learn Later ({laterCards.length})
            </button>
          ) : (
            <button
              type="button"
              onClick={() => startDeck(words, "all")}
              className="retro-pill inline-flex items-center justify-center gap-1.5 rounded-2xl bg-sage py-3 text-xs font-semibold text-paper-card"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              全部再刷一輪
            </button>
          )}
          <button
            type="button"
            onClick={onOpenQuiz}
            className="retro-pill inline-flex items-center justify-center gap-1.5 rounded-2xl bg-ink py-3 text-xs font-semibold text-paper-card"
          >
            <GraduationCap className="h-3.5 w-3.5" />
            去隨堂測驗
          </button>
        </div>
      </section>
    );
  }

  // ======================== ACTIVE FLASHCARD DECK ========================
  const remainingCount = deck.length - currentIdx;
  const progressPct = Math.round((currentIdx / Math.max(1, deck.length)) * 100);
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

  const zhLines = currentCard.zh
    .split("｜")
    .map((s) => s.trim())
    .filter(Boolean);

  const unmasteredCount = words.filter((w) => !w.mastered).length;

  return (
    <section className="space-y-3.5 overflow-x-hidden" aria-label="單字卡滑動學習">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onExit}
          className="retro-pill inline-flex items-center gap-1.5 rounded-full bg-paper-card px-3 py-1.5 text-xs font-medium text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          返回單字本
        </button>

        <div className="flex items-center gap-1.5">
          <div className="inline-flex rounded-full border border-paper-border bg-paper-card p-0.5 font-mono text-[10px]">
            <button
              type="button"
              onClick={() => handleSwitchMode("learning")}
              disabled={unmasteredCount === 0}
              className={`rounded-full px-2.5 py-0.5 font-semibold transition-colors disabled:opacity-40 ${
                deckMode === "learning"
                  ? "bg-sage text-paper-card"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              待學 ({unmasteredCount})
            </button>
            <button
              type="button"
              onClick={() => handleSwitchMode("all")}
              className={`rounded-full px-2.5 py-0.5 font-semibold transition-colors ${
                deckMode === "all"
                  ? "bg-ink text-paper-card"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              全部 ({words.length})
            </button>
          </div>

          <button
            type="button"
            onClick={handleUndo}
            disabled={history.length === 0}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-paper-border bg-paper-card text-ink-muted transition-colors hover:text-ink disabled:opacity-35"
            aria-label="撤銷上一張"
            title="撤銷上一張"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Progress & Live Counters */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-[11px] font-mono">
          <span className="inline-flex items-center gap-1 font-semibold text-terracotta-dark">
            <Clock className="h-3 w-3" />
            Later {laterHistory.length}
          </span>
          <span className="font-semibold text-ink">
            {currentIdx + 1} / {deck.length}
            {scopeLabel ? ` · ${scopeLabel}` : ""}
          </span>
          <span className="inline-flex items-center gap-1 font-semibold text-sage-dark">
            <Check className="h-3 w-3" />
            Memorized {knownHistory.length}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full border border-paper-border bg-paper-soft">
          <div
            className="h-full rounded-full bg-sage transition-all duration-300"
            style={{ width: `${Math.max(6, progressPct)}%` }}
          />
        </div>
      </div>

      {coinToast && (
        <div className="flex items-center justify-center gap-1.5 rounded-2xl border border-ochre/40 bg-ochre-soft px-3 py-1.5 font-mono text-[11px] font-semibold text-[#8B6824]">
          <Coins className="h-3.5 w-3.5 text-ochre" />
          {coinToast}
        </div>
      )}

      {/* Interactive Swipeable 3D Card Stack */}
      <div
        ref={cardStackRef}
        className="relative mx-auto h-[520px] w-full select-none sm:h-[560px]"
        style={{ perspective: "1200px" }}
      >
        {/* Peeking Next Card Underneath */}
        {nextCard && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 rounded-3xl border border-paper-border bg-paper-soft/90 p-6 shadow-sm"
            style={{
              transform: `scale(${0.94 + swipeRatio * 0.05}) translateY(${
                12 - swipeRatio * 10
              }px)`,
              transition: isDragging ? "none" : "transform 220ms ease-out",
            }}
          >
            <div className="flex h-full flex-col items-center justify-center opacity-45">
              <span className="font-mono text-[10px] uppercase tracking-widest text-ink-subtle">
                NEXT CARD · {nextCard.pos}
              </span>
              <p className="mt-2 font-serif text-2xl font-semibold text-ink">
                {nextCard.word}
              </p>
            </div>
          </div>
        )}

        {/* Active Draggable & Flippable Card */}
        <div
          key={currentCard.id}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerCancel}
          className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
          style={{
            transform: `translate3d(${translateX}px, ${translateY}px, 0) rotate(${rotateDeg}deg)`,
            opacity: exitDir ? 0 : 1,
            willChange: "transform",
            transition: isDragging
              ? "none"
              : "transform 230ms cubic-bezier(0.22, 1, 0.36, 1), opacity 210ms ease-out",
          }}
        >
          {/* Swipe Stamp: Right = Memorized */}
          {rightStampOpacity > 0.02 && (
            <div
              className="pointer-events-none absolute top-5 left-5 z-20 rounded-xl border-2 border-sage bg-sage-soft/95 px-3 py-1 font-mono text-sm font-bold tracking-wider text-sage-dark shadow-sm"
              style={{
                opacity: rightStampOpacity,
                transform: "rotate(-10deg)",
              }}
            >
              ✓ MEMORIZED
            </div>
          )}

          {/* Swipe Stamp: Left = LEARN LATER */}
          {leftStampOpacity > 0.02 && (
            <div
              className="pointer-events-none absolute top-5 right-5 z-20 rounded-xl border-2 border-terracotta bg-terracotta-soft/95 px-3 py-1 font-mono text-sm font-bold tracking-wider text-terracotta-dark shadow-sm"
              style={{
                opacity: leftStampOpacity,
                transform: "rotate(10deg)",
              }}
            >
              ↺ LEARN LATER
            </div>
          )}

          {/* 3D Flipper Container */}
          <div
            className="relative h-full w-full"
            style={{
              transformStyle: "preserve-3d",
              transform: flipped ? "rotateY(180deg)" : "rotateY(0deg)",
              transition: "transform 420ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
          >
            {/* ==================== FRONT FACE (ENGLISH) ==================== */}
            <div
              className="retro-card absolute inset-0 flex flex-col justify-between rounded-3xl p-6"
              style={{ backfaceVisibility: "hidden", WebkitBackfaceVisibility: "hidden" }}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-md bg-ochre-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-[#8B6824]">
                    {currentCard.pos}
                  </span>
                  <span className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                    CARD {String(currentIdx + 1).padStart(2, "0")}
                  </span>
                </div>
                <div className="inline-flex rounded-lg border border-paper-border bg-paper p-0.5 font-mono text-[10px]">
                  <button
                    type="button"
                    onClick={() => handleAccentChange("us")}
                    className={`rounded px-1.5 py-0.5 font-semibold ${
                      accent === "us"
                        ? "bg-ink text-paper-card"
                        : "text-ink-muted"
                    }`}
                  >
                    US
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAccentChange("uk")}
                    className={`rounded px-1.5 py-0.5 font-semibold ${
                      accent === "uk"
                        ? "bg-ink text-paper-card"
                        : "text-ink-muted"
                    }`}
                  >
                    UK
                  </button>
                </div>
              </div>

              <div className="flex flex-col items-center px-2 text-center">
                <h2 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-4xl">
                  {currentCard.word}
                </h2>
                {currentCard.ipa && (
                  <p className="mt-2 font-mono text-sm text-ink-subtle">
                    {currentCard.ipa}
                  </p>
                )}

                <button
                  type="button"
                  onClick={() => speak(currentCard.word)}
                  className="retro-pill mt-5 inline-flex items-center gap-2 rounded-2xl bg-slate-soft px-4 py-2.5 text-xs font-semibold text-slate-retro hover:bg-slate-retro hover:text-paper-card"
                  aria-label={`朗讀 ${currentCard.word}`}
                >
                  <Volume2 className="h-4 w-4" />
                  聆聽發音
                </button>
              </div>

              <div className="flex flex-col items-center border-t border-paper-border/70 pt-3">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-sage-dark">
                  <Sparkles className="h-3.5 w-3.5" />
                  點一下卡片翻面看中文解釋與例句
                </span>
              </div>
            </div>

            {/* ==================== BACK FACE (CHINESE + EXAMPLES) ==================== */}
            <div
              className="retro-card absolute inset-0 flex flex-col justify-between rounded-3xl p-4 sm:p-5"
              style={{
                backfaceVisibility: "hidden",
                WebkitBackfaceVisibility: "hidden",
                transform: "rotateY(180deg)",
              }}
            >
              {/* Back Top Header */}
              <div className="flex shrink-0 items-center justify-between gap-2 border-b border-paper-border/70 pb-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-baseline gap-2">
                    <h3 className="font-serif text-xl font-semibold text-ink">
                      {currentCard.word}
                    </h3>
                    {currentCard.ipa && (
                      <span className="font-mono text-[11px] text-ink-subtle">
                        {currentCard.ipa}
                      </span>
                    )}
                    <span className="rounded-md bg-ochre-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#8B6824]">
                      {currentCard.pos}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => speak(currentCard.word)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-soft text-slate-retro hover:bg-slate-retro hover:text-paper-card"
                  aria-label={`重聽 ${currentCard.word}`}
                >
                  <Volume2 className="h-4 w-4" />
                </button>
              </div>

              {/* Scrollable Meanings & Examples */}
              <div className="my-2 flex-1 space-y-2.5 overflow-y-auto pr-0.5">
                {/* Complete Chinese Meanings */}
                <div className="rounded-2xl border border-sage/30 bg-sage-soft/30 px-3.5 py-2.5">
                  <p className="font-mono text-[9px] font-semibold uppercase tracking-wider text-sage-dark">
                    中文解釋
                  </p>
                  {zhLines.length > 1 ? (
                    <ul className="mt-1 space-y-1">
                      {zhLines.map((line, li) => (
                        <li
                          key={li}
                          className={
                            li === 0
                              ? "text-[15px] font-semibold leading-snug text-ink"
                              : "text-xs leading-relaxed text-ink-muted"
                          }
                        >
                          {line}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-base font-semibold leading-snug text-ink">
                      {currentCard.zh}
                    </p>
                  )}
                </div>

                {/* Article Context Sentence */}
                {currentCard.contextSentence && (
                  <div className="rounded-2xl border border-paper-border/80 bg-paper px-3.5 py-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-ink-subtle">
                        文章原句
                      </span>
                      <button
                        type="button"
                        onClick={() => speak(currentCard.contextSentence ?? "", 0.92)}
                        className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-slate-retro hover:underline"
                      >
                        <Volume2 className="h-3 w-3" />
                        唸整句
                      </button>
                    </div>
                    <p className="mt-1 font-serif text-[13px] italic leading-relaxed text-ink">
                      “
                      <HighlightedSentence
                        sentence={currentCard.contextSentence}
                        word={currentCard.word}
                      />
                      ”
                    </p>
                    {currentCard.lessonTitle && (
                      <p className="mt-1 truncate font-mono text-[10px] text-ink-subtle">
                        來自：{currentCard.lessonTitle}
                      </p>
                    )}
                  </div>
                )}

                {/* Dictionary Example (when distinct from context sentence) */}
                {currentCard.example &&
                  currentCard.example.trim().toLowerCase() !==
                    currentCard.contextSentence?.trim().toLowerCase() && (
                    <div className="rounded-2xl border border-paper-border/70 bg-paper/70 px-3.5 py-2">
                      <span className="font-mono text-[9px] font-semibold uppercase tracking-wider text-ink-subtle">
                        字典例句
                      </span>
                      <p className="mt-1 text-xs italic leading-relaxed text-ink-muted">
                        “{currentCard.example}”
                      </p>
                    </div>
                  )}
              </div>

              {/* Back Bottom Hint */}
              <div className="shrink-0 border-t border-paper-border/70 pt-2 text-center font-mono text-[10px] text-ink-subtle">
                再點一下翻回正面
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tactile Bottom Action Buttons (Mirroring Swipe Left / Flip / Swipe Right) */}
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
          onClick={() => setFlipped((f) => !f)}
          className="retro-pill flex h-11 w-11 items-center justify-center rounded-2xl bg-paper-card text-ink-muted hover:text-ink"
          aria-label="翻轉卡片"
          title="翻轉卡片"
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

      <p className="text-center font-mono text-[10px] text-ink-subtle">
        還剩 {remainingCount} 張 · 支援左右滑動或點擊按鈕
      </p>
    </section>
  );
}
