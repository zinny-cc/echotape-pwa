"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  Clock,
  Coins,
  Folder,
  FolderPlus,
  Layers,
  List,
  MessageCircle,
  Plus,
  RotateCcw,
  RotateCw,
  Shuffle,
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
import type { CollectionTone, VocabCollection } from "@/lib/types";

const MEMORIZED_KEY = "meowtape_memorized_expr_v1";
const LAST_COLLECTION_KEY = "meowtape_last_collection_v1";
const SWIPE_THRESHOLD = 68;
const FLICK_MIN_DX = 36;
const FLICK_VELOCITY = 0.35;

const NEW_COL_TONES: CollectionTone[] = [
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

const PACK_CARD_STYLE: Record<
  string,
  { card: string; bar: string; badge: string }
> = {
  terracotta: {
    card: "border-terracotta/35 bg-[#F6EAE5]",
    bar: "bg-terracotta",
    badge: "bg-terracotta/15 text-terracotta-dark border-terracotta/30",
  },
  sage: {
    card: "border-sage/35 bg-[#EEF3EE]",
    bar: "bg-sage",
    badge: "bg-sage/15 text-sage-dark border-sage/30",
  },
  slate: {
    card: "border-slate-retro/35 bg-[#EAEFF3]",
    bar: "bg-slate-retro",
    badge: "bg-slate-retro/15 text-slate-retro border-slate-retro/30",
  },
  ochre: {
    card: "border-ochre/40 bg-[#F7F1E2]",
    bar: "bg-ochre",
    badge: "bg-ochre/20 text-[#8B6824] border-ochre/35",
  },
  olive: {
    card: "border-[#7A8252]/35 bg-[#F0F2E6]",
    bar: "bg-[#7A8252]",
    badge: "bg-[#7A8252]/15 text-[#565D36] border-[#7A8252]/30",
  },
  rose: {
    card: "border-[#B8787D]/35 bg-[#F6ECEC]",
    bar: "bg-[#B8787D]",
    badge: "bg-[#B8787D]/15 text-[#8B5055] border-[#B8787D]/30",
  },
  espresso: {
    card: "border-[#8A654A]/35 bg-[#F2ECE6]",
    bar: "bg-[#8A654A]",
    badge: "bg-[#8A654A]/15 text-[#664833] border-[#8A654A]/30",
  },
  plum: {
    card: "border-[#86647B]/35 bg-[#F2EBF0]",
    bar: "bg-[#86647B]",
    badge: "bg-[#86647B]/15 text-[#634659] border-[#86647B]/30",
  },
};

const PACK_EMOJI: Record<ExpressionPackId, string> = {
  banter: "🔥",
  comeback: "⚡",
  workplace: "💼",
  feelings: "💭",
  social: "🍻",
  dating: "💘",
  daily: "☕",
  opinions: "🎙️",
};

function shuffleCards<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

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
  // null = 2-column Scenario Pack Selection Grid; "ALL" or packId = Active Pack Studio
  const [selectedPack, setSelectedPack] = useState<null | "ALL" | ExpressionPackId>(null);
  const [viewMode, setViewMode] = useState<"cards" | "list">("cards");
  const [accent, setAccent] = useState<AccentPreference>("us");
  const [memorizedIds, setMemorizedIds] = useState<Set<string>>(new Set());
  const [savedColMap, setSavedColMap] = useState<Record<string, string>>({});
  const [collections, setCollections] = useState<VocabCollection[]>([]);
  const [targetColId, setTargetColId] = useState<string>("");
  const [creatingCol, setCreatingCol] = useState(false);
  const [newColName, setNewColName] = useState("");
  const [savedWordCount, setSavedWordCount] = useState(0);
  const [petAlert, setPetAlert] = useState(false);

  // Flashcard state (always shuffled on entry!)
  const [deck, setDeck] = useState<NativeExpression[]>([]);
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
    setMemorizedIds(loadMemorizedSet());

    Promise.all([getAllSavedWords(), getAllCollections()])
      .then(([list, cols]) => {
        setSavedWordCount(list.length);
        const map: Record<string, string> = {};
        for (const w of list) {
          map[w.id.toLowerCase()] = w.collectionId ?? "";
        }
        setSavedColMap(map);
        setCollections(cols);

        let initialId = "";
        try {
          const last = window.localStorage.getItem(LAST_COLLECTION_KEY);
          if (last && cols.some((c) => c.id === last)) {
            initialId = last;
          }
        } catch {}
        if (!initialId) {
          const spoken = cols.find((c) => c.name === "道地口語");
          initialId = spoken?.id ?? cols[0]?.id ?? "";
        }
        setTargetColId(initialId);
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
    if (!selectedPack || selectedPack === "ALL") return NATIVE_EXPRESSIONS;
    return NATIVE_EXPRESSIONS.filter((e) => e.packId === selectedPack);
  }, [selectedPack]);

  const resetDeck = useCallback((cards: NativeExpression[]) => {
    // Always shuffle randomly so Scenario Flip cards never repeat the same fixed order
    setDeck(shuffleCards(cards));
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
    setViewMode("cards");
    const filtered =
      nextPack === "ALL"
        ? NATIVE_EXPRESSIONS
        : NATIVE_EXPRESSIONS.filter((e) => e.packId === nextPack);
    resetDeck(filtered);
    window.scrollTo({ top: 0, behavior: "smooth" });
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

  const targetColName =
    collections.find((c) => c.id === targetColId)?.name ??
    (collections.length === 0 ? "道地口語" : "全部單字");

  const handleSelectTargetCol = (nextId: string) => {
    setTargetColId(nextId);
    try {
      window.localStorage.setItem(LAST_COLLECTION_KEY, nextId);
    } catch {}
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newColName.trim();
    if (!cleaned) return;
    const tone = NEW_COL_TONES[collections.length % NEW_COL_TONES.length];
    const created = await createCollection(cleaned, tone, "📌");
    setCollections((prev) => [...prev, created]);
    handleSelectTargetCol(created.id);
    setNewColName("");
    setCreatingCol(false);
  };

  const handleSaveToVocab = async (expr: NativeExpression) => {
    const cleanWord = expr.line.replace(/[.!?…]+$/, "").trim();
    const saveId = cleanWord.toLowerCase();
    const alreadyHad = Object.prototype.hasOwnProperty.call(savedColMap, saveId);

    const pack =
      EXPRESSION_PACKS.find((p) => p.id === expr.packId) ?? EXPRESSION_PACKS[0];
    let resolvedColId = targetColId;
    if (!resolvedColId) {
      const cols = await getAllCollections();
      let targetCol = cols.find((c) => c.name === "道地口語") ?? cols[0];
      if (!targetCol) {
        targetCol = await createCollection("道地口語", "ochre", "💬");
        setCollections((prev) => [...prev, targetCol!]);
      }
      resolvedColId = targetCol.id;
      handleSelectTargetCol(resolvedColId);
    }

    if (alreadyHad && savedColMap[saveId] === resolvedColId) return;

    await saveWord({
      id: saveId,
      word: cleanWord,
      pos: "phrase",
      zh: expr.zh,
      contextSentence: `${expr.dialogue[0].en} — ${expr.dialogue[1].en}`,
      example: expr.nuanceZh,
      lessonId: `expr-${expr.id}`,
      lessonTitle: `影集口語 · ${pack.label}`,
      collectionId: resolvedColId,
      savedAt: Date.now(),
      mastered: false,
    });
    setSavedColMap((prev) => ({ ...prev, [saveId]: resolvedColId }));
    if (!alreadyHad) {
      setSavedWordCount((c) => c + 1);
    }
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

  useEffect(() => {
    const el = cardStackRef.current;
    if (!el || isFinished || viewMode !== "cards") return;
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
  }, [isFinished, viewMode, currentIdx, selectedPack]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isAnimatingRef.current) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button, select, input")) return;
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
      setIsDragging(false);
      setDragX(0);
      setDragY(0);
    }
  };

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

  const activePackMeta =
    selectedPack && selectedPack !== "ALL"
      ? EXPRESSION_PACKS.find((p) => p.id === selectedPack) ?? null
      : null;

  return (
    <main className="min-h-dvh px-4 pt-5 pb-28">
      {selectedPack === null ? (
        /* ======================== LEVEL 1: 2-COLUMN SCENARIO PACK GRID ======================== */
        <>
          <header className="mb-4 flex items-start justify-between gap-2">
            <div>
              <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-paper-border bg-paper-card px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                <MessageCircle className="h-3 w-3 text-terracotta" />
                NATIVE EXPRESSIONS
              </div>
              <h1 className="font-serif text-2xl font-semibold text-ink">
                影集道地口語
              </h1>
            </div>

            <Link
              href="/"
              className="retro-pill inline-flex items-center gap-1 rounded-full bg-paper-card px-3 py-1.5 text-xs font-medium text-ink"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              首頁
            </Link>
          </header>

          {/* All 200 Random Flip CTA */}
          <button
            type="button"
            onClick={() => handleSelectPack("ALL")}
            className="retro-pill mb-4 flex w-full items-center justify-between gap-3 rounded-2xl bg-terracotta px-4 py-3.5 text-paper-card transition-colors hover:bg-terracotta-dark"
          >
            <div className="flex items-center gap-2.5">
              <Shuffle className="h-4 w-4 shrink-0" />
              <span className="text-sm font-semibold">
                全部 {NATIVE_EXPRESSIONS.length} 句隨機翻卡
              </span>
            </div>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </button>

          {/* 2-Column Color-Coded Pack Grid */}
          <section className="space-y-2.5" aria-label="情境分類">
            <div className="flex items-center justify-between px-0.5">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                SCENARIO PACKS · 8 大情境主題
              </span>
              <span className="font-mono text-[10px] text-sage-dark">
                已記 {memorizedIds.size} / {NATIVE_EXPRESSIONS.length}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {EXPRESSION_PACKS.map((pack) => {
                const items = NATIVE_EXPRESSIONS.filter(
                  (e) => e.packId === pack.id
                );
                const memCount = items.filter((e) =>
                  memorizedIds.has(e.id)
                ).length;
                const style =
                  PACK_CARD_STYLE[pack.tone] ?? PACK_CARD_STYLE.sage;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    onClick={() => handleSelectPack(pack.id)}
                    className={`group relative flex min-h-[132px] flex-col justify-between overflow-hidden rounded-3xl border p-4 pt-5 text-left shadow-[0_2px_0_0_rgba(47,44,39,0.06)] transition-all hover:brightness-[0.98] active:translate-y-[1px] ${style.card}`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute inset-x-0 top-0 h-1.5 ${style.bar}`}
                    />
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="flex h-9 w-9 items-center justify-center rounded-xl border border-paper-card/80 bg-paper-card/90 text-lg leading-none shadow-sm"
                        aria-hidden="true"
                      >
                        {PACK_EMOJI[pack.id]}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${style.badge}`}
                      >
                        {memCount}/{items.length}
                      </span>
                    </div>

                    <div className="mt-3">
                      <div className="flex items-center justify-between gap-1">
                        <h2 className="font-serif text-base font-semibold text-ink">
                          {pack.label}
                        </h2>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                      </div>
                      <p className="mt-1 line-clamp-1 font-serif text-[11px] text-ink-muted">
                        {items[0]?.line}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        /* ======================== LEVEL 2: ACTIVE PACK STUDIO ======================== */
        <>
          <header className="mb-3.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedPack(null)}
                className="retro-pill inline-flex shrink-0 items-center gap-1 rounded-full bg-paper-card px-3 py-1.5 text-xs font-medium text-ink"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                分類
              </button>
              <div className="flex min-w-0 items-center gap-1.5">
                {activePackMeta && (
                  <span className="text-lg leading-none" aria-hidden="true">
                    {PACK_EMOJI[activePackMeta.id]}
                  </span>
                )}
                <h1 className="truncate font-serif text-xl font-semibold text-ink">
                  {activePackMeta ? activePackMeta.label : "全部隨機"}
                </h1>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {viewMode === "cards" && (
                <button
                  type="button"
                  onClick={() => resetDeck(packExpressions)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-paper-border bg-paper-card text-ink-muted hover:text-ink"
                  aria-label="重新隨機洗牌"
                  title="重新隨機洗牌"
                >
                  <Shuffle className="h-3.5 w-3.5" />
                </button>
              )}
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
            </div>
          </header>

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
              口語清單 ({packExpressions.length})
            </button>
          </div>

          {/* Target Collection Selector Strip for Saving Expressions */}
          <div className="mb-3 rounded-2xl border border-paper-border/80 bg-paper-card px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <Folder className="h-3.5 w-3.5 shrink-0 text-ochre" />
                <span className="shrink-0 text-[11px] font-medium text-ink-muted">
                  收藏存入：
                </span>
                {collections.length > 0 ? (
                  <select
                    value={targetColId}
                    onChange={(e) => handleSelectTargetCol(e.target.value)}
                    aria-label="選擇收藏存入的單字集合"
                    className="min-w-0 max-w-[160px] truncate rounded-lg border border-paper-border bg-paper px-2 py-0.5 text-xs font-semibold text-ink focus:border-sage focus:outline-none"
                  >
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs font-semibold text-ink">道地口語</span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setCreatingCol((v) => !v)}
                className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-terracotta-dark hover:underline"
              >
                <FolderPlus className="h-3 w-3" />
                {creatingCol ? "取消" : "+ 新建集合"}
              </button>
            </div>
            {creatingCol && (
              <form onSubmit={handleCreateCollection} className="mt-2 flex gap-1.5">
                <input
                  type="text"
                  autoFocus
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  placeholder="輸入新集合名稱"
                  className="min-w-0 flex-1 rounded-xl border border-paper-border bg-paper px-2.5 py-1 text-xs text-ink placeholder:text-ink-subtle focus:border-sage focus:outline-none"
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
              ref={cardStackRef}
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
                        className={`inline-flex max-w-[180px] items-center gap-1 rounded-xl border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                          Object.prototype.hasOwnProperty.call(savedColMap, currentSaveId) &&
                          savedColMap[currentSaveId] === targetColId
                            ? "border-sage/35 bg-sage-soft text-sage-dark"
                            : "border-paper-border bg-paper text-ink hover:border-sage"
                        }`}
                      >
                        {Object.prototype.hasOwnProperty.call(savedColMap, currentSaveId) &&
                        savedColMap[currentSaveId] === targetColId ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">已存「{targetColName}」</span>
                          </>
                        ) : Object.prototype.hasOwnProperty.call(savedColMap, currentSaveId) ? (
                          <>
                            <Bookmark className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">改存「{targetColName}」</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">存至「{targetColName}」</span>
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
            const isSaved = Object.prototype.hasOwnProperty.call(
              savedColMap,
              saveId
            );
            const isSavedInTarget = isSaved && savedColMap[saveId] === targetColId;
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
                        isSavedInTarget
                          ? "border-sage/40 bg-sage-soft text-sage-dark"
                          : "border-paper-border bg-paper text-ink-muted hover:text-ink"
                      }`}
                      aria-label={
                        isSavedInTarget
                          ? `已存至「${targetColName}」`
                          : isSaved
                          ? `改存至「${targetColName}」`
                          : `收藏至「${targetColName}」`
                      }
                      title={
                        isSavedInTarget
                          ? `已存至「${targetColName}」`
                          : isSaved
                          ? `改存至「${targetColName}」`
                          : `收藏至「${targetColName}」`
                      }
                    >
                      {isSavedInTarget ? (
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
        </>
      )}

      <BottomNav savedCount={savedWordCount} petAlert={petAlert} />
    </main>
  );
}
