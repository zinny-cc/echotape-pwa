"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  Coins,
  Eye,
  Folder,
  Headphones,
  Keyboard,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  Volume2,
  X,
  XCircle,
} from "lucide-react";
import { OFFLINE_QUIZ_DISTRACTORS } from "@/data/lessons";
import { DAILY_WORD_GOAL, recordDailyWordLearned } from "@/lib/pets";
import {
  getPreferredAccent,
  setPreferredAccent,
  speakNaturalEnglish,
  stopSpeaking,
  type AccentPreference,
} from "@/lib/speech";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import type { SavedWord, VocabCollection } from "@/lib/types";

export type QuizMode = "zh-to-spell" | "audio-to-zh" | "en-to-zh";

interface VocabQuizProps {
  words: SavedWord[];
  collections?: VocabCollection[];
  initialCollectionId?: string;
  onExit: () => void;
  onMarkMasteredBatch: (ids: string[]) => Promise<void>;
  onSetWordMastered?: (id: string, mastered: boolean) => Promise<void>;
  onRecordQuizResult?: (id: string, correct: boolean) => Promise<void>;
  onPetStateChange?: () => void;
}

interface QuizQuestion {
  word: SavedWord;
  promptZh: string;
  correctOptionZh: string;
  options: string[]; // For choice modes (sanitized pure Chinese)
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/**
 * Distill a saved word's Chinese definition down to ONLY its concise contextual
 * meaning (matching the article's POS), stripping secondary POS blocks, English
 * spoilers, and overly long explanations so quiz options stay crisp and readable.
 */
function sanitizeZhForQuiz(
  rawZh: string,
  targetWord?: string,
  targetPos?: string
): string {
  let text = rawZh.trim();
  if (!text) return text;

  // 1. Keep ONLY the single contextual POS block when multiple POS are joined by "｜" or "|"
  if (/[｜|]/.test(text)) {
    const blocks = text
      .split(/[｜|]+/)
      .map((b) => b.trim())
      .filter(Boolean);
    if (blocks.length > 0) {
      const normalizedPos = (targetPos || "").trim().toLowerCase();
      const matched =
        normalizedPos && normalizedPos !== "word"
          ? blocks.find((b) => b.toLowerCase().startsWith(normalizedPos))
          : null;
      text = matched ?? blocks[0];
    }
  }

  // 2. Cut off any secondary POS clause separated by semicolon, e.g. "v. 走私；adj. 走私的" -> "v. 走私"
  text = text.replace(
    /[;；]\s*(?:n\.|v\.|vt\.|vi\.|adj\.|adv\.|prep\.|conj\.|pron\.|interj\.|phr\.\s*v\.|phrase)\b[\s\S]*$/i,
    ""
  );

  // 3. Strip leading POS tags like "adj. ", "v. ", "n.[C] ", "phr. v. "
  text = text.replace(
    /^(?:n\.(?:\[[CU]\])?|v\.|vt\.|vi\.|adj\.|adv\.|prep\.|conj\.|pron\.|interj\.|phr\.\s*v\.|phrase|ph\.)\s*/i,
    ""
  );

  // 4. Strip pure-ASCII English phrase prefix before colon, e.g. "on the house：店家請客"
  text = text.replace(/^[\x00-\x7F]+[：:]\s*/, "");

  // 5. Remove parenthetical remarks that contain English words, grammatical notes, or target word
  const stripParen = (match: string, inner: string) => {
    const hasTarget =
      targetWord &&
      targetWord.length >= 2 &&
      new RegExp(escapeRegExp(targetWord), "i").test(inner);
    const hasEnglishWord = /[a-zA-Z]{2,}/.test(inner);
    const isVerboseNote = inner.length > 6 || /過去式|過去分詞|現在分詞|不可數|原指|多作/.test(inner);
    return hasTarget || hasEnglishWord || isVerboseNote ? "" : match;
  };
  text = text.replace(/（([^）]*)）/g, stripParen);
  text = text.replace(/\(([^)]*)\)/g, stripParen);

  // 6. Mask any direct remaining occurrence of targetWord (case-insensitive)
  if (targetWord && targetWord.trim().length >= 2) {
    const cleanTarget = targetWord.trim();
    text = text.replace(new RegExp(`\\b${escapeRegExp(cleanTarget)}\\b`, "gi"), "___");
    if (cleanTarget.length >= 5) {
      const stem = cleanTarget.slice(0, -1);
      text = text.replace(new RegExp(`\\b${escapeRegExp(stem)}[a-zA-Z]*\\b`, "gi"), "___");
    }
  }

  // 7. Strip leftover standalone English words inside Chinese definitions
  if (!text.startsWith("英解：") && /[\u4e00-\u9fff]/.test(text)) {
    text = text.replace(/[a-zA-Z][a-zA-Z0-9\s'’./?-]*[a-zA-Z]/g, (m) => {
      if (/^(AI|IT|UI|UX|C1|C2|B1|B2|GDP|ATM|CEO|R&D|PWA|FT|BBC|TED|QI)$/i.test(m.trim())) {
        return m;
      }
      return "";
    });
    text = text.replace(/^[：:、，,;；/\s-]+/, "").replace(/[：:、，,;；。/\s-]+$/, "");
    text = text.replace(/\s{2,}/g, " ").replace(/（\s*）/g, "").replace(/\(\s*\)/g, "");
  }

  // 8. Keep concise core meaning (at most 2-3 short glosses, avoiding whole-paragraph dumps)
  const parts = text
    .split(/[;；]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (parts.length > 1) {
    text = parts[0].length >= 6 ? parts[0] : parts.slice(0, 2).join("、");
  }
  const commaParts = text
    .split(/[、，,]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  if (commaParts.length > 3) {
    text = commaParts.slice(0, 3).join("、");
  }
  if (text.length > 26) {
    const firstClause = text.split(/[、，,；;。]/)[0]?.trim();
    if (firstClause && firstClause.length >= 3 && firstClause.length <= 24) {
      text = firstClause;
    } else {
      text = text.slice(0, 24).replace(/[、，,；;]+$/, "") + "…";
    }
  }

  return text.trim() || "（請依發音或詞性作答）";
}

const MODE_OPTIONS: Array<{
  id: QuizMode;
  title: string;
}> = [
  { id: "zh-to-spell", title: "看中拼英" },
  { id: "audio-to-zh", title: "聽音選中" },
  { id: "en-to-zh", title: "看英選中" },
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Fair-rotation + weak-word priority quiz selector:
 * 1. Up to 3 weak words answered wrong last time (so a fresh round reinforces
 *    mistakes without turning into a "wrong-words-only" drill)
 * 2. Never-quizzed words (ensures every word in the box gets tested before repeating)
 * 3. Unmastered words sorted by oldest lastQuizzedAt
 * 4. Mastered words sorted by oldest lastQuizzedAt (then fewest quizCount)
 * 5. Any remaining weak words if the box still needs more questions to fill maxCount
 * Ties are randomized via initial shuffle, and the picked batch is shuffled again
 * so question order inside each round stays unpredictable.
 */
function selectFairQuizWords(pool: SavedWord[], maxCount = 10): SavedWord[] {
  if (pool.length <= maxCount) return shuffle(pool);

  const randomized = shuffle(pool);

  const byStaleness = (a: SavedWord, b: SavedWord) => {
    const timeDiff = (a.lastQuizzedAt ?? 0) - (b.lastQuizzedAt ?? 0);
    if (timeDiff !== 0) return timeDiff;
    return (a.quizCount ?? 0) - (b.quizCount ?? 0);
  };

  const wrongWords = randomized
    .filter((w) => w.lastResult === "wrong")
    .sort(byStaleness);
  const neverQuizzed = randomized.filter(
    (w) => w.lastResult !== "wrong" && !w.lastQuizzedAt
  );
  const unmastered = randomized
    .filter(
      (w) => w.lastResult !== "wrong" && Boolean(w.lastQuizzedAt) && !w.mastered
    )
    .sort(byStaleness);
  const mastered = randomized
    .filter(
      (w) => w.lastResult !== "wrong" && Boolean(w.lastQuizzedAt) && w.mastered
    )
    .sort(byStaleness);

  const maxWeakSlots = Math.min(3, Math.floor(maxCount / 3));
  const picked: SavedWord[] = [];
  const pickedIds = new Set<string>();

  const takeFrom = (list: SavedWord[], limit = maxCount) => {
    for (const w of list) {
      if (picked.length >= maxCount || picked.length >= limit) break;
      if (!pickedIds.has(w.id)) {
        picked.push(w);
        pickedIds.add(w.id);
      }
    }
  };

  takeFrom(wrongWords, maxWeakSlots);
  takeFrom(neverQuizzed);
  takeFrom(unmastered);
  takeFrom(mastered);
  takeFrom(wrongWords);

  return shuffle(picked);
}

function buildFallbackZhPool(): string[] {
  return OFFLINE_QUIZ_DISTRACTORS.map((zh) => sanitizeZhForQuiz(zh)).filter(
    (cleaned) => Boolean(cleaned) && cleaned !== "（請依發音或詞性作答）"
  );
}

function buildSpellingMask(word: string): string {
  const trimmed = word.trim();
  if (trimmed.length <= 2) return trimmed[0] + " _";
  return `${trimmed[0]} ${"_ ".repeat(Math.max(1, trimmed.length - 2))}${
    trimmed[trimmed.length - 1]
  }`;
}

function getCollectionEmoji(col: VocabCollection): string {
  if (col.emoji) return col.emoji;
  if (col.id === "default") return "📚";
  if (col.name.includes("口語")) return "💬";
  if (col.name.includes("新聞") || col.name.includes("BBC")) return "📰";
  return "📌";
}

export function VocabQuiz({
  words,
  collections = [],
  initialCollectionId = "ALL",
  onExit,
  onMarkMasteredBatch,
  onSetWordMastered,
  onRecordQuizResult,
  onPetStateChange,
}: VocabQuizProps) {
  const [phase, setPhase] = useState<"setup" | "playing" | "summary">("setup");
  // Empty array means "ALL" collections; non-empty array means multi-selected card boxes
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<string[]>(
    () => (initialCollectionId && initialCollectionId !== "ALL" ? [initialCollectionId] : [])
  );
  const [boxPickerOpen, setBoxPickerOpen] = useState(false);
  const [mode, setMode] = useState<QuizMode>("en-to-zh");
  const [accent, setAccent] = useState<AccentPreference>("us");

  const pickerSwipe = useSwipeToDismiss(boxPickerOpen, () =>
    setBoxPickerOpen(false)
  );

  const isAllCollections = selectedCollectionIds.length === 0;

  const toggleCollectionId = (colId: string) => {
    setSelectedCollectionIds((prev) => {
      if (prev.includes(colId)) {
        return prev.filter((id) => id !== colId);
      }
      return [...prev, colId];
    });
  };

  const scopedWords = useMemo(() => {
    if (selectedCollectionIds.length === 0) return words;
    const picked = new Set(selectedCollectionIds);
    return words.filter((w) => picked.has(w.collectionId ?? ""));
  }, [words, selectedCollectionIds]);

  const [onlyUnmastered, setOnlyUnmastered] = useState(
    () => words.some((w) => !w.mastered)
  );

  useEffect(() => {
    setAccent(getPreferredAccent());
    return () => stopSpeaking();
  }, []);

  const handleAccentChange = (next: AccentPreference) => {
    setAccent(next);
    setPreferredAccent(next);
  };

  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [spellInput, setSpellInput] = useState("");
  const [showHint, setShowHint] = useState(false);
  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [answered, setAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [results, setResults] = useState<
    Array<{ word: SavedWord; correct: boolean; userAnswer: string }>
  >([]);
  const [sessionEarnedCoins, setSessionEarnedCoins] = useState(0);
  const [lastRewardInfo, setLastRewardInfo] = useState<{
    earned: number;
    dailyCount: number;
  } | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const fallbackPool = useMemo(() => buildFallbackZhPool(), []);

  const countsByCollection = useMemo(() => {
    const counts: Record<string, number> = { ALL: words.length };
    for (const w of words) {
      const cid = w.collectionId ?? "";
      if (cid) counts[cid] = (counts[cid] || 0) + 1;
    }
    return counts;
  }, [words]);

  const unmasteredByCollection = useMemo(() => {
    const counts: Record<string, number> = { ALL: 0 };
    for (const w of words) {
      if (!w.mastered) {
        counts.ALL += 1;
        const cid = w.collectionId ?? "";
        if (cid) counts[cid] = (counts[cid] || 0) + 1;
      }
    }
    return counts;
  }, [words]);

  const unmasteredCount = useMemo(
    () => scopedWords.filter((w) => !w.mastered).length,
    [scopedWords]
  );

  const eligibleWords = useMemo(() => {
    if (onlyUnmastered && unmasteredCount > 0) {
      return scopedWords.filter((w) => !w.mastered);
    }
    return scopedWords;
  }, [scopedWords, onlyUnmastered, unmasteredCount]);

  const speak = useCallback(
    (text: string, rate = 1.0) => {
      void speakNaturalEnglish(text, { rate, accent });
    },
    [accent]
  );

  const buildQuestions = useCallback(
    (pool: SavedWord[]): QuizQuestion[] => {
      const selected = selectFairQuizWords(pool, 10);
      const allSavedZh = words
        .map((w) => sanitizeZhForQuiz(w.zh, w.word, w.pos))
        .filter((z) => z && z !== "（請依發音或詞性作答）");

      return selected.map((target) => {
        const correctZh = sanitizeZhForQuiz(target.zh, target.word, target.pos);
        const distractors = new Set<string>();

        for (const zh of shuffle(allSavedZh)) {
          if (zh !== correctZh && distractors.size < 3) {
            distractors.add(zh);
          }
        }
        for (const zh of shuffle(fallbackPool)) {
          if (zh !== correctZh && distractors.size < 3) {
            distractors.add(zh);
          }
        }

        return {
          word: target,
          promptZh: correctZh,
          correctOptionZh: correctZh,
          options: shuffle([correctZh, ...Array.from(distractors)]),
        };
      });
    },
    [words, fallbackPool]
  );

  const startSession = (pool: SavedWord[], selectedMode: QuizMode = mode) => {
    if (pool.length === 0) return;
    const built = buildQuestions(pool);
    setMode(selectedMode);
    setQuestions(built);
    setCurrentIdx(0);
    setSpellInput("");
    setShowHint(false);
    setSelectedChoice(null);
    setAnswered(false);
    setIsCorrect(false);
    setResults([]);
    setSessionEarnedCoins(0);
    setLastRewardInfo(null);
    setPhase("playing");
  };

  const currentQuestion = questions[currentIdx] ?? null;

  // Auto-play pronunciation on each new question in audio-to-zh mode
  useEffect(() => {
    if (phase === "playing" && mode === "audio-to-zh" && currentQuestion && !answered) {
      const timer = window.setTimeout(() => {
        speak(currentQuestion.word.word, 1.0);
      }, 220);
      return () => window.clearTimeout(timer);
    }
  }, [phase, mode, currentIdx, currentQuestion, answered, speak]);

  // Auto-focus spelling input
  useEffect(() => {
    if (phase === "playing" && mode === "zh-to-spell" && !answered) {
      inputRef.current?.focus();
    }
  }, [phase, mode, currentIdx, answered]);

  const trackCorrectWordReward = useCallback(
    async (wordId: string) => {
      try {
        const res = await recordDailyWordLearned(wordId);
        if (res.earnedCoins > 0) {
          setSessionEarnedCoins((prev) => prev + res.earnedCoins);
        }
        setLastRewardInfo({
          earned: res.earnedCoins,
          dailyCount: res.dailyCount,
        });
        onPetStateChange?.();
      } catch {
        // Non-blocking
      }
    },
    [onPetStateChange]
  );

  const handleSubmitSpelling = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion || answered) return;
    const cleanedUser = spellInput.trim().toLowerCase();
    const cleanedTarget = currentQuestion.word.word.trim().toLowerCase();
    const ok = cleanedUser === cleanedTarget;
    setIsCorrect(ok);
    setAnswered(true);
    setLastRewardInfo(null);
    setResults((prev) => [
      ...prev,
      { word: currentQuestion.word, correct: ok, userAnswer: spellInput.trim() },
    ]);
    if (onRecordQuizResult) {
      void onRecordQuizResult(currentQuestion.word.id, ok);
    } else if (ok) {
      if (onSetWordMastered) {
        void onSetWordMastered(currentQuestion.word.id, true);
      } else {
        void onMarkMasteredBatch([currentQuestion.word.id]);
      }
    } else if (currentQuestion.word.mastered) {
      void onSetWordMastered?.(currentQuestion.word.id, false);
    }
    if (ok) {
      void trackCorrectWordReward(currentQuestion.word.id);
    }
    speak(currentQuestion.word.word, 0.92);
  };

  const handleSelectChoice = (option: string) => {
    if (!currentQuestion || answered) return;
    const ok = option === currentQuestion.correctOptionZh;
    setSelectedChoice(option);
    setIsCorrect(ok);
    setAnswered(true);
    setLastRewardInfo(null);
    setResults((prev) => [
      ...prev,
      { word: currentQuestion.word, correct: ok, userAnswer: option },
    ]);
    if (onRecordQuizResult) {
      void onRecordQuizResult(currentQuestion.word.id, ok);
    } else if (ok) {
      if (onSetWordMastered) {
        void onSetWordMastered(currentQuestion.word.id, true);
      } else {
        void onMarkMasteredBatch([currentQuestion.word.id]);
      }
    } else if (currentQuestion.word.mastered) {
      void onSetWordMastered?.(currentQuestion.word.id, false);
    }
    if (ok) {
      void trackCorrectWordReward(currentQuestion.word.id);
    }
    if (mode === "en-to-zh") {
      speak(currentQuestion.word.word, 0.92);
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 >= questions.length) {
      setPhase("summary");
      return;
    }
    setCurrentIdx((i) => i + 1);
    setSpellInput("");
    setShowHint(false);
    setSelectedChoice(null);
    setAnswered(false);
    setIsCorrect(false);
    setLastRewardInfo(null);
  };

  const correctCount = results.filter((r) => r.correct).length;
  const missedWords = results
    .filter((r) => !r.correct)
    .map((r) => ({ ...r.word, mastered: false }));
  const correctWordIds = results
    .filter((r) => r.correct && !r.word.mastered)
    .map((r) => r.word.id);
  const demotedWordIds = results
    .filter((r) => !r.correct && r.word.mastered)
    .map((r) => r.word.id);

  // ======================== PHASE 1: SETUP ========================
  if (phase === "setup") {
    return (
      <section className="space-y-4" aria-label="單字測驗設定">
        {/* Compact Top Bar */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={onExit}
            className="retro-pill inline-flex items-center gap-1.5 rounded-full bg-paper-card px-3 py-1.5 text-xs font-medium text-ink"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            返回
          </button>

          <div className="inline-flex rounded-full border border-paper-border bg-paper-card p-0.5 font-mono text-[10px]">
            <button
              type="button"
              onClick={() => handleAccentChange("us")}
              className={`rounded-full px-2.5 py-0.5 font-semibold transition-colors ${
                accent === "us"
                  ? "bg-ink text-paper-card"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              US
            </button>
            <button
              type="button"
              onClick={() => handleAccentChange("uk")}
              className={`rounded-full px-2.5 py-0.5 font-semibold transition-colors ${
                accent === "uk"
                  ? "bg-ink text-paper-card"
                  : "text-ink-muted hover:text-ink"
              }`}
            >
              UK
            </button>
          </div>
        </div>

        {/* Collapsible Collection Picker Trigger -> Opens Spacious Bottom Sheet */}
        {collections.length > 0 && (() => {
          const pickedCols = collections.filter((c) =>
            selectedCollectionIds.includes(c.id)
          );
          const summaryTitle = isAllCollections
            ? "全部單字"
            : pickedCols.length === 1
            ? `${getCollectionEmoji(pickedCols[0])} ${pickedCols[0].name}`
            : `已選 ${pickedCols.length} 個單字盒`;
          const summarySub = isAllCollections
            ? `包含所有單字盒 · 共 ${scopedWords.length} 字`
            : pickedCols.length === 1
            ? `共 ${scopedWords.length} 字`
            : `${pickedCols.map((c) => c.name).join("、")} · 共 ${scopedWords.length} 字`;

          return (
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                單字盒範圍（可複選）
              </p>
              <button
                type="button"
                onClick={() => setBoxPickerOpen(true)}
                className="retro-card flex min-h-[58px] w-full items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition-colors hover:border-ink/50 active:scale-[0.99]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-paper-border bg-paper-soft text-ink">
                    <Folder className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate font-serif text-sm font-semibold text-ink">
                      {summaryTitle}
                    </p>
                    <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                      {summarySub}
                    </p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-paper-border bg-paper-soft px-3 py-1.5 text-xs font-semibold text-ink">
                  選擇
                  <ChevronDown className="h-3.5 w-3.5" />
                </span>
              </button>
            </div>
          );
        })()}

        {/* Compact 3-Mode Buttons */}
        <div className="space-y-2">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
            測驗模式
          </p>
          <div className="grid grid-cols-3 gap-2">
            {MODE_OPTIONS.map((item) => {
              const active = mode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setMode(item.id)}
                  className={`flex flex-col items-center justify-center gap-1.5 rounded-2xl border py-3.5 text-xs font-semibold transition-all ${
                    active
                      ? "border-sage bg-sage-soft text-sage-dark shadow-[0_2px_0_0_#A6B8AC]"
                      : "border-paper-border bg-paper-card text-ink-muted hover:text-ink"
                  }`}
                >
                  {item.id === "zh-to-spell" ? (
                    <Keyboard className="h-4 w-4" />
                  ) : item.id === "audio-to-zh" ? (
                    <Headphones className="h-4 w-4" />
                  ) : (
                    <BookOpen className="h-4 w-4" />
                  )}
                  <span>{item.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Compact Scope Toggle */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setOnlyUnmastered(true)}
            disabled={unmasteredCount === 0}
            className={`rounded-2xl border py-2.5 text-xs font-medium transition-colors disabled:opacity-40 ${
              onlyUnmastered && unmasteredCount > 0
                ? "border-sage bg-sage-soft text-sage-dark"
                : "border-paper-border bg-paper-card text-ink-muted"
            }`}
          >
            複習中 ({unmasteredCount})
          </button>
          <button
            type="button"
            onClick={() => setOnlyUnmastered(false)}
            className={`rounded-2xl border py-2.5 text-xs font-medium transition-colors ${
              !onlyUnmastered || unmasteredCount === 0
                ? "border-sage bg-sage-soft text-sage-dark"
                : "border-paper-border bg-paper-card text-ink-muted"
            }`}
          >
            全部 ({scopedWords.length})
          </button>
        </div>

        {/* Primary Start Button */}
        <button
          type="button"
          onClick={() => startSession(eligibleWords, mode)}
          disabled={eligibleWords.length === 0}
          className="retro-pill flex w-full items-center justify-center gap-2 rounded-2xl bg-terracotta py-3.5 text-sm font-semibold text-paper-card hover:bg-terracotta-dark disabled:opacity-45"
        >
          <Sparkles className="h-4 w-4" />
          開始測驗（{Math.min(10, eligibleWords.length)} 題）
        </button>

        {/* Spacious Bottom-Sheet Multi-Select Card-Box Picker */}
        {boxPickerOpen && (
          <div
            className="fixed inset-0 z-50 flex items-end justify-center bg-ink/35 backdrop-blur-[2px] sm:items-center sm:p-4"
            style={pickerSwipe.backdropStyle}
            onClick={() => setBoxPickerOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="選擇測驗單字盒"
          >
            <div
              className="flex max-h-[82dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-paper-border bg-paper-card shadow-2xl sm:rounded-3xl"
              style={pickerSwipe.sheetStyle}
              onClick={(e) => e.stopPropagation()}
              {...pickerSwipe.sheetTouchProps}
            >
              {/* Handle & Header */}
              <div
                data-sheet-handle="true"
                className="shrink-0 cursor-grab touch-none border-b border-paper-border px-5 pt-2.5 pb-3.5 active:cursor-grabbing"
                {...pickerSwipe.handlePointerProps}
              >
                <div className="mx-auto mb-2.5 h-1.5 w-11 rounded-full bg-paper-border-strong/75 sm:hidden" />
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="font-mono text-[10px] font-semibold uppercase tracking-widest text-ink-subtle">
                      QUIZ SCOPE · 多選單字盒
                    </p>
                    <h2 className="mt-0.5 font-serif text-lg font-semibold text-ink">
                      選擇要測驗的單字盒
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setBoxPickerOpen(false)}
                    className="flex h-9 w-9 items-center justify-center rounded-xl bg-paper-soft text-ink-muted hover:text-ink"
                    aria-label="關閉視窗"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Full-Width Thumb-Friendly Checkbox List */}
              <div
                ref={pickerSwipe.scrollRef}
                className="flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-4 py-3.5"
              >
                {/* ALL Collections Row */}
                <button
                  type="button"
                  onClick={() => setSelectedCollectionIds([])}
                  className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-all ${
                    isAllCollections
                      ? "border-ink bg-paper-soft shadow-sm"
                      : "border-paper-border bg-paper-card hover:border-paper-border-strong"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                        isAllCollections
                          ? "border-ink bg-ink text-paper-card"
                          : "border-paper-border-strong bg-paper text-transparent"
                      }`}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-serif text-sm font-semibold text-ink">
                        全部單字
                      </p>
                      <p className="text-[11px] text-ink-muted">
                        不限單字盒，從所有單字隨機抽題
                      </p>
                    </div>
                  </div>
                  <div className="shrink-0 text-right font-mono">
                    <p className="text-xs font-bold text-ink">
                      {countsByCollection.ALL ?? 0} 字
                    </p>
                    <p className="text-[10px] text-sage-dark">
                      複習中 {unmasteredByCollection.ALL ?? 0}
                    </p>
                  </div>
                </button>

                <div className="flex items-center gap-2 pt-1 font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                  <span className="h-px flex-1 bg-paper-border" />
                  或勾選指定單字盒（可複選）
                  <span className="h-px flex-1 bg-paper-border" />
                </div>

                {/* Individual Card Box Rows */}
                {collections.map((col) => {
                  const active = selectedCollectionIds.includes(col.id);
                  const count = countsByCollection[col.id] ?? 0;
                  const unmastered = unmasteredByCollection[col.id] ?? 0;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      disabled={count === 0}
                      onClick={() => toggleCollectionId(col.id)}
                      className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-left transition-all disabled:opacity-40 ${
                        active
                          ? "border-ink bg-sage-soft/55 shadow-sm"
                          : "border-paper-border bg-paper-card hover:border-paper-border-strong"
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border transition-colors ${
                            active
                              ? "border-sage bg-sage text-paper-card"
                              : "border-paper-border-strong bg-paper text-transparent"
                          }`}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </span>
                        <span className="shrink-0 text-lg leading-none" aria-hidden="true">
                          {getCollectionEmoji(col)}
                        </span>
                        <span className="break-words font-serif text-sm font-semibold leading-snug text-ink">
                          {col.name}
                        </span>
                      </div>

                      <div className="shrink-0 text-right font-mono">
                        <p className="text-xs font-bold text-ink">{count} 字</p>
                        {count > 0 && (
                          <p className="text-[10px] text-ink-muted">
                            複習中 {unmastered}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Sticky Bottom Confirm Bar */}
              <div className="shrink-0 border-t border-paper-border bg-paper-card px-4 py-3 pb-safe">
                <button
                  type="button"
                  onClick={() => setBoxPickerOpen(false)}
                  className="retro-pill flex w-full items-center justify-center gap-2 rounded-2xl bg-sage py-3.5 text-sm font-semibold text-paper-card hover:bg-sage-dark"
                >
                  <Check className="h-4 w-4" />
                  套用範圍（
                  {isAllCollections
                    ? "全部單字"
                    : `已選 ${selectedCollectionIds.length} 個單字盒`}
                  {" · "}
                  {scopedWords.length} 字）
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    );
  }

  // ======================== PHASE 3: SUMMARY ========================
  if (phase === "summary") {
    const pct =
      results.length > 0 ? Math.round((correctCount / results.length) * 100) : 0;

    return (
      <section className="space-y-4" aria-label="測驗結果總覽">
        <div className="retro-card rounded-3xl p-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-ochre/35 bg-ochre-soft text-[#8B6824]">
            <Trophy className="h-7 w-7" />
          </div>
          <p className="mt-3 font-mono text-[10px] uppercase tracking-widest text-ink-subtle">
            SESSION COMPLETE
          </p>
          <h2 className="mt-1 font-serif text-2xl font-semibold text-ink">
            答對 {correctCount} / {results.length} 題（{pct}%）
          </h2>
          <p className="mt-1 text-xs text-ink-muted">
            {pct >= 90
              ? "記憶超扎實！這些字已經融入你的反應反射裡了。"
              : pct >= 60
              ? "表現很棒！把下面答錯的字再重測一次就會記牢。"
              : "別灰心，多聽幾次發音並結合原句再練一輪吧！"}
          </p>

          <div className="mt-4 flex flex-col items-center gap-1.5">
            {correctWordIds.length > 0 ? (
              <p className="inline-flex items-center gap-1.5 rounded-full border border-sage/35 bg-sage-soft px-3.5 py-1.5 font-mono text-[11px] font-semibold text-sage-dark">
                <CheckCircle2 className="h-3.5 w-3.5" />
                本次答對的 {correctWordIds.length} 個單字已自動標記為「已熟記」
              </p>
            ) : correctCount > 0 ? (
              <p className="inline-flex items-center gap-1.5 rounded-full border border-sage/35 bg-sage-soft px-3.5 py-1.5 font-mono text-[11px] font-semibold text-sage-dark">
                <CheckCircle2 className="h-3.5 w-3.5" />
                答對的單字皆已保持在「已熟記」清單
              </p>
            ) : null}

            {demotedWordIds.length > 0 && (
              <p className="inline-flex items-center gap-1.5 rounded-full border border-terracotta/35 bg-terracotta-soft px-3.5 py-1.5 font-mono text-[11px] font-semibold text-terracotta-dark">
                <RotateCcw className="h-3.5 w-3.5" />
                答錯的 {demotedWordIds.length} 個已熟記單字已改回「複習中」
              </p>
            )}
          </div>

          {sessionEarnedCoins > 0 && (
            <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl border border-ochre/40 bg-ochre-soft p-3 text-[#8B6824]">
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold">
                <Coins className="h-4 w-4 text-ochre" />
                本次測驗獲得 +{sessionEarnedCoins} CC 幣！
              </p>
              <Link
                href="/pets"
                className="font-mono text-[11px] font-bold underline"
              >
                去 CC狗窩買罐頭餵 Verdi 與牛肝菌 →
              </Link>
            </div>
          )}
        </div>

        {/* Quick Actions right below summary card (no need to scroll past review list) */}
        <div className="space-y-2">
          <button
            type="button"
            disabled={scopedWords.length === 0}
            onClick={() => startSession(scopedWords, mode)}
            className="retro-pill flex w-full items-center justify-center gap-2 rounded-2xl bg-sage py-3.5 text-sm font-semibold text-paper-card hover:bg-sage-dark disabled:opacity-45"
          >
            <Shuffle className="h-4 w-4" />
            再測一次
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            {missedWords.length > 0 ? (
              <button
                type="button"
                onClick={() => startSession(missedWords, mode)}
                className="retro-pill inline-flex items-center justify-center gap-1.5 rounded-2xl bg-terracotta py-2.5 text-xs font-semibold text-paper-card hover:bg-terracotta-dark"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                只重測錯題 ({missedWords.length})
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setPhase("setup")}
                className="retro-pill inline-flex items-center justify-center gap-1.5 rounded-2xl bg-paper-card py-2.5 text-xs font-semibold text-ink"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                調整範圍 / 模式
              </button>
            )}
            <button
              type="button"
              onClick={onExit}
              className="retro-pill rounded-2xl bg-paper-card py-2.5 text-xs font-semibold text-ink"
            >
              回到單字本
            </button>
          </div>
        </div>

        {/* Review List */}
        <div className="space-y-2">
          {results.map((r, idx) => (
            <div
              key={`${r.word.id}-${idx}`}
              className="retro-card flex items-center justify-between gap-2 rounded-2xl px-4 py-3"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  {r.correct ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-sage" />
                  ) : (
                    <XCircle className="h-4 w-4 shrink-0 text-terracotta" />
                  )}
                  <span className="font-serif text-base font-semibold text-ink">
                    {r.word.word}
                  </span>
                  {r.correct ? (
                    <span className="rounded-md bg-sage-soft px-1.5 py-0.5 font-mono text-[9px] font-semibold text-sage-dark">
                      已熟記
                    </span>
                  ) : r.word.mastered ? (
                    <span className="rounded-md bg-terracotta-soft px-1.5 py-0.5 font-mono text-[9px] font-semibold text-terracotta-dark">
                      改回複習中
                    </span>
                  ) : null}
                  {r.word.ipa && (
                    <span className="font-mono text-[11px] text-ink-subtle">
                      {r.word.ipa}
                    </span>
                  )}
                </div>
                <p className="mt-0.5 truncate pl-6 text-xs text-ink-muted">
                  {sanitizeZhForQuiz(r.word.zh, r.word.word, r.word.pos)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => speak(r.word.word)}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-soft text-slate-retro"
                aria-label={`朗讀 ${r.word.word}`}
              >
                <Volume2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    );
  }

  // ======================== PHASE 2: PLAYING ========================
  if (!currentQuestion) return null;
  const { word, promptZh, correctOptionZh, options } = currentQuestion;
  const progressPct = Math.round(((currentIdx + (answered ? 1 : 0)) / questions.length) * 100);

  return (
    <section className="space-y-4" aria-label="單字測驗進行中">
      {/* Quiz Top Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setPhase("setup")}
          className="inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          結束測驗
        </button>
        <span className="font-mono text-xs font-semibold text-ink">
          {currentIdx + 1} / {questions.length}
        </span>
        <span className="rounded-full bg-sage-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-sage-dark">
          答對 {correctCount}
        </span>
      </div>

      {/* Progress Track */}
      <div className="h-2 w-full overflow-hidden rounded-full border border-paper-border bg-paper-soft">
        <div
          className="h-full rounded-full bg-sage transition-all duration-300"
          style={{ width: `${Math.max(8, progressPct)}%` }}
        />
      </div>

      {/* Prompt Card */}
      <div className="retro-card rounded-3xl p-5">
        {mode === "zh-to-spell" && (
          <div>
            <div className="flex items-center justify-between">
              <span className="rounded-md bg-ochre-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-[#8B6824]">
                看中文拼出英文 · {word.pos}
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowHint(true);
                  speak(word.word, 0.85);
                }}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-retro hover:underline"
              >
                <Eye className="h-3.5 w-3.5" />
                提示＋聽發音
              </button>
            </div>

            <h2 className="mt-3 font-serif text-xl font-semibold leading-snug text-ink">
              {promptZh}
            </h2>

            {showHint && !answered && (
              <div className="mt-2.5 flex items-center gap-2 rounded-xl bg-slate-soft/75 px-3 py-2 font-mono text-xs text-slate-retro">
                <span>提示：{buildSpellingMask(word.word)}</span>
                {word.ipa && <span className="opacity-80">{word.ipa}</span>}
              </div>
            )}

            <form onSubmit={handleSubmitSpelling} className="mt-4 space-y-3">
              <input
                ref={inputRef}
                type="text"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                disabled={answered}
                value={spellInput}
                onChange={(e) => setSpellInput(e.target.value)}
                placeholder="輸入英文單字..."
                className={`w-full rounded-2xl border bg-paper px-4 py-3 font-mono text-base tracking-wide text-ink placeholder:text-ink-subtle focus:outline-none ${
                  answered
                    ? isCorrect
                      ? "border-sage bg-sage-soft/50 text-sage-dark"
                      : "border-terracotta bg-terracotta-soft/50 text-terracotta-dark"
                    : "border-paper-border focus:border-sage"
                }`}
              />
              {!answered && (
                <button
                  type="submit"
                  disabled={!spellInput.trim()}
                  className="retro-pill w-full rounded-2xl bg-sage py-3 text-sm font-semibold text-paper-card hover:bg-sage-dark disabled:opacity-45"
                >
                  送出拼寫
                </button>
              )}
            </form>
          </div>
        )}

        {mode === "audio-to-zh" && (
          <div className="text-center">
            <span className="inline-block rounded-md bg-slate-soft px-2.5 py-0.5 font-mono text-[10px] font-semibold text-slate-retro">
              聽音辨義 · LISTENING
            </span>

            <div className="mt-4 flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => speak(word.word, 1.0)}
                className="retro-pill flex h-16 w-16 items-center justify-center rounded-full bg-terracotta text-paper-card hover:bg-terracotta-dark"
                aria-label="正常速度播放發音"
              >
                <Volume2 className="h-7 w-7" />
              </button>
              <button
                type="button"
                onClick={() => speak(word.word, 0.72)}
                className="retro-pill rounded-2xl bg-paper-soft px-3.5 py-2.5 font-mono text-xs font-semibold text-ink"
              >
                0.7x 慢速
              </button>
            </div>

            <p className="mt-3 text-xs text-ink-muted">
              {answered ? (
                <span className="font-serif text-lg font-semibold text-ink">
                  {word.word}{" "}
                  <span className="font-mono text-xs font-normal text-ink-subtle">
                    {word.ipa}
                  </span>
                </span>
              ) : (
                "點擊播放鍵聽單字發音，從下方選出正確的中文意思"
              )}
            </p>
          </div>
        )}

        {mode === "en-to-zh" && (
          <div className="text-center">
            <h2 className="font-serif text-3xl font-semibold tracking-tight text-ink">
              {word.word}
            </h2>
            <div className="mt-2 flex items-center justify-center gap-2">
              {word.ipa && (
                <span className="font-mono text-xs text-ink-subtle">{word.ipa}</span>
              )}
              <button
                type="button"
                onClick={() => speak(word.word)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-slate-soft text-slate-retro"
                aria-label="播放發音"
              >
                <Volume2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Feedback Banner & Next Button (placed right above options so mobile users never need to scroll) */}
      {answered && (
        <div
          className={`rounded-2xl border p-3.5 ${
            isCorrect
              ? "border-sage/40 bg-sage-soft/75"
              : "border-terracotta/40 bg-terracotta-soft/75"
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p
                className={`flex flex-wrap items-center gap-1.5 text-sm font-semibold ${
                  isCorrect ? "text-sage-dark" : "text-terracotta-dark"
                }`}
              >
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    答對了！
                    <span className="rounded-full bg-paper-card/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-sage-dark">
                      已標記為已熟記
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-4 w-4 shrink-0" />
                    正確答案：{word.word}
                    {word.mastered && (
                      <span className="rounded-full bg-paper-card/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-terracotta-dark">
                        已改回複習中
                      </span>
                    )}
                  </>
                )}
              </p>
              <p className="mt-1 text-xs text-ink">{correctOptionZh}</p>
              {(word.contextSentence || word.example) && (
                <p className="mt-1.5 text-[11px] italic text-ink-muted">
                  “{word.contextSentence || word.example}”
                </p>
              )}
              {isCorrect && lastRewardInfo && (
                <p
                  className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[10px] font-semibold ${
                    lastRewardInfo.earned > 0
                      ? "bg-ochre-soft text-[#8B6824]"
                      : "bg-paper-card/80 text-sage-dark"
                  }`}
                >
                  <Coins className="h-3 w-3" />
                  {lastRewardInfo.earned > 0
                    ? `今日滿 ${lastRewardInfo.dailyCount} 字！獲得 +${lastRewardInfo.earned} CC 幣`
                    : `今日單字任務 ${Math.min(
                        lastRewardInfo.dailyCount,
                        DAILY_WORD_GOAL
                      )}/${DAILY_WORD_GOAL}`}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => speak(word.word)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-paper-card text-ink"
              aria-label="再聽一次"
            >
              <Volume2 className="h-4 w-4" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleNext}
            className="retro-pill mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-ink py-2.5 text-xs font-semibold text-paper-card"
          >
            {currentIdx + 1 >= questions.length ? "查看測驗成績" : "下一題"}
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* 4 Multiple Choice Options for audio-to-zh & en-to-zh */}
      {(mode === "audio-to-zh" || mode === "en-to-zh") && (
        <div className="space-y-2.5">
          {options.map((opt, idx) => {
            const isCorrectOption = opt === correctOptionZh;
            const isPicked = selectedChoice === opt;
            let stateClass =
              "border-paper-border bg-paper-card text-ink hover:border-paper-border-strong";

            if (answered) {
              if (isCorrectOption) {
                stateClass =
                  "border-sage bg-sage-soft text-sage-dark font-semibold";
              } else if (isPicked) {
                stateClass =
                  "border-terracotta bg-terracotta-soft text-terracotta-dark";
              } else {
                stateClass = "border-paper-border/60 bg-paper-card/50 text-ink-subtle opacity-65";
              }
            }

            return (
              <button
                key={`${opt}-${idx}`}
                type="button"
                disabled={answered}
                onClick={() => handleSelectChoice(opt)}
                className={`retro-pill flex w-full items-center gap-3 rounded-2xl px-4 py-3.5 text-left text-sm transition-all ${stateClass}`}
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-current/25 font-mono text-[11px] font-semibold">
                  {String.fromCharCode(65 + idx)}
                </span>
                <span className="leading-snug">{opt}</span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
