"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  FolderPlus,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import {
  detectPhraseAroundWord,
  inferContextPos,
  lookupCuratedPhrase,
  tokenizeSentenceWords,
  type DetectedPhraseMatch,
} from "@/lib/phrases";
import { speakNaturalEnglish } from "@/lib/speech";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import type {
  CollectionTone,
  SavedWord,
  VocabCollection,
  WordAnnotation,
} from "@/lib/types";

interface WordSheetProps {
  selectedWord: {
    word: string;
    contextSentence: string;
    curatedNote?: WordAnnotation;
  } | null;
  lessonId: string;
  lessonTitle: string;
  existingSavedWord: SavedWord | null;
  collections: VocabCollection[];
  onClose: () => void;
  onSaveWord: (word: SavedWord) => Promise<void>;
  onRemoveWord: (id: string) => Promise<void>;
  onCreateCollection: (name: string, tone: CollectionTone) => Promise<VocabCollection>;
}

interface SenseItem {
  zh: string;
  en: string;
  example?: string;
}

interface PosMeaningGroup {
  pos: string;
  zhTerms: string[];
  senses?: SenseItem[];
  enDefinitions?: string[];
  example?: string;
}

interface LookupData {
  word: string;
  surfaceQuery?: string;
  ipa: string;
  pos: string;
  zh: string;
  contextPosHint?: string;
  contextZh?: string;
  meanings: PosMeaningGroup[];
  enDefinition?: string;
  example: string;
  isPhrase?: boolean;
}

const LAST_COLLECTION_KEY = "meowtape_last_collection_v1";

function getCollectionEmoji(col: VocabCollection): string {
  if (col.emoji) return col.emoji;
  if (col.id === "default") return "📚";
  if (col.name.includes("口語")) return "💬";
  if (col.name.includes("新聞") || col.name.includes("BBC")) return "📰";
  return "📌";
}

function readLastCollectionId(collections: VocabCollection[]): string {
  if (typeof window !== "undefined") {
    try {
      const saved = window.localStorage.getItem(LAST_COLLECTION_KEY);
      if (saved && collections.some((c) => c.id === saved)) {
        return saved;
      }
    } catch {}
  }
  return collections[0]?.id ?? "";
}

function writeLastCollectionId(id: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LAST_COLLECTION_KEY, id);
  } catch {}
}

const NEW_TONES: CollectionTone[] = [
  "terracotta",
  "slate",
  "ochre",
  "sage",
  "plum",
  "rose",
  "olive",
  "espresso",
];

// Singleton in-memory cache of the offline Traditional Chinese dictionary (/dict-zh.json)
let offlineDictPromise: Promise<Record<string, string>> | null = null;

function loadOfflineDict(): Promise<Record<string, string>> {
  if (!offlineDictPromise) {
    offlineDictPromise = fetch("/dict-zh.json")
      .then((res) => (res.ok ? (res.json() as Promise<Record<string, string>>) : {}))
      .catch(() => ({}));
  }
  return offlineDictPromise;
}

function lookupOfflineWord(
  dict: Record<string, string>,
  rawWord: string
): string | null {
  const w = rawWord.replace(/[’‘]/g, "'").toLowerCase().trim();
  if (!w) return null;
  if (dict[w]) return dict[w];
  const candidates: string[] = [];
  if (w.endsWith("'s") || w.endsWith("s'")) candidates.push(w.slice(0, -2));
  if (w.endsWith("ies") && w.length > 4) candidates.push(w.slice(0, -3) + "y");
  if (w.endsWith("es") && w.length > 3) candidates.push(w.slice(0, -2));
  if (w.endsWith("s") && w.length > 2) candidates.push(w.slice(0, -1));
  if (w.endsWith("ied") && w.length > 4) candidates.push(w.slice(0, -3) + "y");
  if (w.endsWith("ed") && w.length > 3) {
    candidates.push(w.slice(0, -1));
    candidates.push(w.slice(0, -2));
    if (w.length > 4 && w[w.length - 3] === w[w.length - 4]) {
      candidates.push(w.slice(0, -3));
    }
  }
  if (w.endsWith("ing") && w.length > 4) {
    candidates.push(w.slice(0, -3));
    candidates.push(w.slice(0, -3) + "e");
    if (w.length > 5 && w[w.length - 4] === w[w.length - 5]) {
      candidates.push(w.slice(0, -4));
    }
  }
  for (const c of candidates) {
    if (dict[c]) return dict[c];
  }
  return null;
}

export function WordSheet({
  selectedWord,
  lessonId,
  lessonTitle,
  existingSavedWord,
  collections,
  onClose,
  onSaveWord,
  onRemoveWord,
  onCreateCollection,
}: WordSheetProps) {
  // Interactive phrase selection state inside the context sentence
  const [activeQuery, setActiveQuery] = useState<string>("");
  const [rangeStart, setRangeStart] = useState<number>(-1);
  const [rangeEnd, setRangeEnd] = useState<number>(-1);

  const [data, setData] = useState<LookupData | null>(null);
  const [loading, setLoading] = useState(false);
  const [pickedCollectionId, setPickedCollectionId] = useState<string>(
    () => collections[0]?.id ?? ""
  );
  const [creatingNew, setCreatingNew] = useState(false);
  const [newColName, setNewColName] = useState("");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [justSavedIds, setJustSavedIds] = useState<Set<string>>(new Set());
  const swipe = useSwipeToDismiss(Boolean(selectedWord), onClose, selectedWord);

  // Compute sentence tokens & focused ribbon window around the tapped word
  const ribbon = useMemo(() => {
    if (!selectedWord?.contextSentence) {
      return { words: [] as string[], winStart: 0, tappedLocalIdx: -1 };
    }
    const allWords = tokenizeSentenceWords(selectedWord.contextSentence);
    const targetLower = selectedWord.word.replace(/[’‘]/g, "'").toLowerCase().trim();
    const globalIdx = allWords.findIndex((w) => w.toLowerCase() === targetLower);
    if (globalIdx === -1) {
      return { words: allWords.slice(0, 10), winStart: 0, tappedLocalIdx: -1 };
    }
    const winStart = Math.max(0, globalIdx - 3);
    const winEnd = Math.min(allWords.length, globalIdx + 6);
    return {
      words: allWords.slice(winStart, winEnd),
      winStart,
      tappedLocalIdx: globalIdx - winStart,
    };
  }, [selectedWord]);

  // Detect any curated idiom / separable phrasal verb (e.g. "rein them in" -> "rein in") immediately!
  const detectedPhrase: DetectedPhraseMatch | null = useMemo(() => {
    if (!selectedWord) return null;
    return detectPhraseAroundWord(selectedWord.contextSentence, selectedWord.word);
  }, [selectedWord]);

  // Reset activeQuery & phrase range whenever a new word is tapped
  useEffect(() => {
    if (!selectedWord) {
      setActiveQuery("");
      setRangeStart(-1);
      setRangeEnd(-1);
      setData(null);
      setCreatingNew(false);
      setNewColName("");
      setSavedNotice(null);
      return;
    }

    const fallbackColId = readLastCollectionId(collections);
    const existingColValid =
      existingSavedWord?.collectionId &&
      collections.some((c) => c.id === existingSavedWord.collectionId);
    setPickedCollectionId(
      existingColValid ? existingSavedWord!.collectionId! : fallbackColId
    );
    setSavedNotice(null);
    setCreatingNew(false);
    setNewColName("");

    // If the tapped word is part of a clear curated phrasal verb/idiom (like "rein them in"),
    // show the single word OR auto-select? Let's start on the tapped word when there's a curatedNote,
    // and AUTO-SELECT the detected phrasal verb when tapping into an idiom like "rein them in" so
    // the learner immediately sees the true contextual phrase meaning (with 1-tap toggle back to single word)!
    if (!selectedWord.curatedNote && detectedPhrase) {
      setActiveQuery(detectedPhrase.surface);
      const localStart = detectedPhrase.startWordIdx - ribbon.winStart;
      const localEnd = detectedPhrase.endWordIdx - ribbon.winStart;
      if (localStart >= 0 && localEnd < ribbon.words.length) {
        setRangeStart(localStart);
        setRangeEnd(localEnd);
      } else {
        setRangeStart(ribbon.tappedLocalIdx);
        setRangeEnd(ribbon.tappedLocalIdx);
      }
    } else {
      setActiveQuery(selectedWord.word);
      setRangeStart(ribbon.tappedLocalIdx);
      setRangeEnd(ribbon.tappedLocalIdx);
    }
  }, [selectedWord, detectedPhrase, ribbon.winStart, ribbon.words.length, ribbon.tappedLocalIdx, existingSavedWord?.collectionId, collections]);

  // Resolve lookup whenever activeQuery changes (supports single word OR multi-word phrase!)
  useEffect(() => {
    if (!selectedWord || !activeQuery) return;

    const queryClean = activeQuery.trim();
    const isInitialWord =
      queryClean.toLowerCase() === selectedWord.word.toLowerCase();

    // If viewing the original word and it has a curated lesson note
    if (isInitialWord && selectedWord.curatedNote) {
      setData({
        word: selectedWord.curatedNote.word,
        ipa: selectedWord.curatedNote.ipa ?? "",
        pos: selectedWord.curatedNote.pos,
        zh: selectedWord.curatedNote.zh,
        meanings: [
          {
            pos: selectedWord.curatedNote.pos,
            zhTerms: [selectedWord.curatedNote.zh],
            example: selectedWord.curatedNote.example,
          },
        ],
        example: selectedWord.curatedNote.example ?? "",
        isPhrase: selectedWord.curatedNote.word.includes(" "),
      });
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);

    const resolveQuery = async () => {
      const curatedPhrase = lookupCuratedPhrase(queryClean);
      const isPhrase = queryClean.includes(" ") || Boolean(curatedPhrase);
      const contextPosHint = !isPhrase
        ? inferContextPos(selectedWord.contextSentence, queryClean) ?? undefined
        : undefined;

      // 1. Instant local result: curated phrase bank OR offline single-word dict (< 5ms)
      let instantZh = curatedPhrase?.zh ?? null;
      if (!instantZh && !isPhrase) {
        const dict = await loadOfflineDict();
        instantZh = lookupOfflineWord(dict, queryClean);
      }

      if (!cancelled && instantZh) {
        setData({
          word: curatedPhrase ? curatedPhrase.phrase : queryClean,
          surfaceQuery: queryClean,
          ipa: "",
          pos: curatedPhrase?.pos || contextPosHint || (isPhrase ? "phrase" : "word"),
          zh: instantZh,
          contextPosHint,
          meanings: [
            {
              pos: curatedPhrase?.pos || contextPosHint || (isPhrase ? "phrase" : "word"),
              zhTerms: [instantZh],
            },
          ],
          example: "",
          isPhrase,
        });
        setLoading(false);
      }

      // 2. Rich online lookup (multi-POS meanings, context POS ranking, IPA, examples, phrase translation)
      try {
        const params = new URLSearchParams({
          word: queryClean,
          context: selectedWord.contextSentence.slice(0, 260),
        });
        const res = await fetch(`/api/dictionary?${params.toString()}`);
        if (!res.ok) throw new Error("lookup failed");
        const json = (await res.json()) as Partial<LookupData> & {
          online?: boolean;
        };
        if (cancelled) return;

        const apiMeanings = Array.isArray(json.meanings) ? json.meanings : [];
        const bestZh =
          curatedPhrase?.zh ||
          (json.zh && json.zh.trim()) ||
          instantZh ||
          "暫無釋義，仍可直接收藏並搭配原句複習。";

        // Merge curated phrase meaning at top if present alongside online phrase breakdown
        const mergedMeanings: PosMeaningGroup[] = curatedPhrase
          ? [
              { pos: curatedPhrase.pos, zhTerms: [curatedPhrase.zh] },
              ...apiMeanings.filter((m) => m.zhTerms.length > 0 || (m.enDefinitions?.length ?? 0) > 0),
            ]
          : apiMeanings.length > 0
          ? apiMeanings
          : instantZh
          ? [{ pos: json.pos || contextPosHint || "word", zhTerms: [instantZh] }]
          : [];

        setData({
          word: curatedPhrase ? curatedPhrase.phrase : json.word || queryClean,
          surfaceQuery: queryClean,
          ipa: json.ipa || "",
          pos: curatedPhrase?.pos || json.pos || contextPosHint || (isPhrase ? "phrase" : "word"),
          zh: bestZh,
          contextPosHint: json.contextPosHint || contextPosHint,
          contextZh: json.contextZh || "",
          meanings: mergedMeanings,
          enDefinition: json.enDefinition || "",
          example: json.example || "",
          isPhrase: isPhrase || Boolean(json.isPhrase),
        });
      } catch {
        if (!cancelled && !instantZh) {
          setData({
            word: queryClean,
            surfaceQuery: queryClean,
            ipa: "",
            pos: isPhrase ? "phrase" : "word",
            zh: "目前無法連線外部字典，仍可直接收藏至離線單字本。",
            meanings: [],
            example: "",
            isPhrase,
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void resolveQuery();
    return () => {
      cancelled = true;
    };
  }, [selectedWord, activeQuery]);

  if (!selectedWord) return null;

  const displayHeadword = data?.word || activeQuery || selectedWord.word;
  const activeSaveId = displayHeadword.toLowerCase();
  const matchesParentSaved =
    existingSavedWord && existingSavedWord.id.toLowerCase() === activeSaveId;
  const isSaved = Boolean(matchesParentSaved || justSavedIds.has(activeSaveId));
  const currentSavedColId = matchesParentSaved
    ? existingSavedWord.collectionId ?? ""
    : "";
  const collectionChanged =
    Boolean(matchesParentSaved) && pickedCollectionId !== currentSavedColId;

  const isViewingPhrase = activeQuery.includes(" ");

  const handleTapRibbonWord = (idx: number) => {
    setSavedNotice(null);
    if (rangeStart === -1 || rangeEnd === -1) {
      setRangeStart(idx);
      setRangeEnd(idx);
      setActiveQuery(ribbon.words[idx]);
      return;
    }

    // Clicking inside an already-expanded range resets to that single word
    if (idx >= rangeStart && idx <= rangeEnd && rangeEnd > rangeStart) {
      setRangeStart(idx);
      setRangeEnd(idx);
      setActiveQuery(ribbon.words[idx]);
      return;
    }

    // Expand range smoothly (cap at 6 words so phrase stays crisp)
    const nextStart = Math.min(rangeStart, idx);
    const nextEnd = Math.max(rangeEnd, idx);
    if (nextEnd - nextStart + 1 > 6) {
      setRangeStart(idx);
      setRangeEnd(idx);
      setActiveQuery(ribbon.words[idx]);
    } else {
      setRangeStart(nextStart);
      setRangeEnd(nextEnd);
      setActiveQuery(ribbon.words.slice(nextStart, nextEnd + 1).join(" "));
    }
  };

  const handleResetToSingleWord = () => {
    setSavedNotice(null);
    setActiveQuery(selectedWord.word);
    setRangeStart(ribbon.tappedLocalIdx);
    setRangeEnd(ribbon.tappedLocalIdx);
  };

  const handleSwitchToDetectedPhrase = () => {
    if (!detectedPhrase) return;
    setSavedNotice(null);
    setActiveQuery(detectedPhrase.surface);
    const localStart = detectedPhrase.startWordIdx - ribbon.winStart;
    const localEnd = detectedPhrase.endWordIdx - ribbon.winStart;
    if (localStart >= 0 && localEnd < ribbon.words.length) {
      setRangeStart(localStart);
      setRangeEnd(localEnd);
    }
  };

  const speak = (text: string) => {
    void speakNaturalEnglish(text, { rate: 0.96 });
  };

  const buildWordPayload = (collectionId: string): SavedWord => {
    const entry = data ?? {
      word: displayHeadword,
      ipa: "",
      pos: isViewingPhrase ? "phrase" : "word",
      zh: "跟讀收藏",
      meanings: [],
      example: "",
    };

    // Save ALL parts of speech & meanings so the learner can study the complete word in Vocab Book
    // (article's contextual POS is stored in `pos` and placed first so VocabQuiz tests only the contextual meaning!)
    return {
      id: entry.word.toLowerCase(),
      word: entry.word,
      ipa: entry.ipa || undefined,
      pos: entry.pos,
      zh: entry.zh,
      example: entry.example || undefined,
      contextSentence: selectedWord.contextSentence,
      lessonId,
      lessonTitle,
      collectionId,
      savedAt: matchesParentSaved ? existingSavedWord.savedAt : Date.now(),
      mastered: matchesParentSaved ? existingSavedWord.mastered : false,
    };
  };

  const handleSaveOrMove = async () => {
    const payload = buildWordPayload(pickedCollectionId);
    writeLastCollectionId(pickedCollectionId);
    await onSaveWord(payload);
    setJustSavedIds((prev) => new Set(prev).add(payload.id));
    const colName =
      collections.find((c) => c.id === pickedCollectionId)?.name ?? "全部單字";
    setSavedNotice(
      collectionChanged
        ? `已移至「${colName}」`
        : `已將「${payload.word}」收錄於「${colName}」`
    );
  };

  const handleCreateAndSelect = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newColName.trim();
    if (!cleaned) return;
    const tone = NEW_TONES[collections.length % NEW_TONES.length];
    const created = await onCreateCollection(cleaned, tone);
    setPickedCollectionId(created.id);
    writeLastCollectionId(created.id);
    setNewColName("");
    setCreatingNew(false);
  };

  const selectedColName =
    collections.find((c) => c.id === pickedCollectionId)?.name ?? "全部單字";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 backdrop-blur-[1.5px]"
      style={swipe.backdropStyle}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="語境單字與片語字典"
    >
      <div
        className="flex max-h-[86dvh] w-full max-w-md flex-col rounded-t-3xl border-x border-t border-paper-border bg-paper-card px-5 pt-3.5 pb-safe shadow-2xl"
        style={swipe.sheetStyle}
        onClick={(e) => e.stopPropagation()}
        {...swipe.sheetTouchProps}
      >
        {/* Swipe-down Handle & Top Headword Area */}
        <div
          data-sheet-handle="true"
          className="-mx-5 -mt-3.5 shrink-0 cursor-grab touch-none px-5 pt-3 active:cursor-grabbing"
          {...swipe.handlePointerProps}
        >
          <div className="mx-auto mb-2.5 h-1.5 w-11 rounded-full bg-paper-border-strong/75" />

          {/* Top Headword Row */}
          <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-2">
              <h3 className="font-serif text-2xl font-semibold leading-tight text-ink">
                {displayHeadword}
              </h3>
              {data?.ipa && (
                <span className="font-mono text-xs text-ink-subtle">
                  {data.ipa}
                </span>
              )}
              {data?.pos && data.pos !== "word" && (
                <span className="rounded-md bg-ochre-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-[#8B6824]">
                  {data.pos}
                </span>
              )}
            </div>

            {data?.surfaceQuery &&
              data.surfaceQuery.toLowerCase() !== displayHeadword.toLowerCase() && (
                <p className="mt-0.5 font-mono text-[11px] text-sage-dark">
                  文中用法：“{data.surfaceQuery}”
                </p>
              )}

            {selectedWord.curatedNote && !isViewingPhrase && (
              <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-sage-dark">
                ★ 本課精選道地用法
              </p>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => speak(data?.surfaceQuery || displayHeadword)}
              className="retro-pill flex h-9 w-9 items-center justify-center rounded-xl bg-slate-soft text-slate-retro"
              aria-label="唸出單字或片語發音"
            >
              <Volume2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-paper-soft text-ink-muted hover:text-ink"
              aria-label="關閉"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
        </div>

        {/* Scrollable Middle Content */}
        <div
          ref={swipe.scrollRef}
          className="mt-2.5 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-0.5"
        >
          {/* Auto-detected Phrase Banner (e.g. "rein them in" -> "rein in") */}
          {detectedPhrase && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-terracotta/30 bg-terracotta-soft/65 px-3 py-2">
              <div className="min-w-0">
                <p className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-terracotta-dark">
                  <Sparkles className="h-3 w-3 shrink-0" />
                  自動偵測本句片語：{detectedPhrase.canonical}
                </p>
                <p className="mt-0.5 truncate text-xs text-ink">
                  “{detectedPhrase.surface}” → {detectedPhrase.zh}
                </p>
              </div>
              {activeQuery.toLowerCase() === detectedPhrase.surface.toLowerCase() ? (
                <button
                  type="button"
                  onClick={handleResetToSingleWord}
                  className="shrink-0 rounded-xl border border-paper-border bg-paper-card px-2.5 py-1 text-[10px] font-semibold text-ink-muted hover:text-ink"
                >
                  只查「{selectedWord.word}」
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSwitchToDetectedPhrase}
                  className="shrink-0 rounded-xl bg-terracotta px-2.5 py-1 text-[10px] font-semibold text-paper-card"
                >
                  查片語 →
                </button>
              )}
            </div>
          )}

          {/* Interactive Tap-to-Extend Phrase Ribbon */}
          {ribbon.words.length > 1 && (
            <div className="rounded-2xl border border-paper-border/80 bg-paper px-3 py-2">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold text-ink-muted">
                  點相鄰字延伸選取片語（可直接收藏整組片語）
                </span>
                {isViewingPhrase && (
                  <button
                    type="button"
                    onClick={handleResetToSingleWord}
                    className="inline-flex shrink-0 items-center gap-0.5 font-mono text-[10px] font-semibold text-sage-dark hover:underline"
                  >
                    <RotateCcw className="h-2.5 w-2.5" />
                    重設單字
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-1">
                {ribbon.words.map((w, idx) => {
                  const inRange =
                    rangeStart !== -1 && idx >= rangeStart && idx <= rangeEnd;
                  return (
                    <button
                      key={`${w}-${idx}`}
                      type="button"
                      onClick={() => handleTapRibbonWord(idx)}
                      className={`rounded-lg px-2 py-0.5 font-serif text-xs transition-colors ${
                        inRange
                          ? "bg-sage font-semibold text-paper-card shadow-sm"
                          : "border border-paper-border bg-paper-card text-ink-muted hover:border-sage/50 hover:text-ink"
                      }`}
                    >
                      {w}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Multi-POS Meanings & Contextual Definitions */}
          <div className="min-h-[64px]">
            {loading ? (
              <p className="animate-pulse font-mono text-xs text-ink-subtle">
                查詢完整詞性、片語釋義與例句中...
              </p>
            ) : (
              <div className="space-y-2.5">
                {data?.contextPosHint && !data.isPhrase && (
                  <div className="inline-flex items-center gap-1 rounded-full border border-sage/30 bg-sage-soft px-2.5 py-0.5 font-mono text-[10px] font-semibold text-sage-dark">
                    依本句語境優先顯示：{data.contextPosHint}
                  </div>
                )}

                {data?.meanings && data.meanings.length > 0 ? (
                  <div className="space-y-2">
                    {data.meanings.map((group, idx) => (
                      <div
                        key={`${group.pos}-${idx}`}
                        className={`rounded-2xl border px-3 py-2.5 ${
                          idx === 0
                            ? "border-sage/40 bg-sage-soft/30"
                            : "border-paper-border/75 bg-paper/70"
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          <span className="mt-0.5 shrink-0 rounded-md bg-ochre-soft px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#8B6824]">
                            {group.pos}
                          </span>
                          <div className="min-w-0 flex-1">
                            {group.zhTerms.length > 0 && (
                              <p className="text-sm font-semibold leading-snug text-ink">
                                {group.zhTerms.join("、")}
                              </p>
                            )}
                            {group.senses && group.senses.length > 0 ? (
                              <ol className={`${group.zhTerms.length > 0 ? "mt-1.5" : ""} space-y-2`}>
                                {group.senses.map((sense, si) => (
                                  <li key={si} className="flex items-start gap-1.5">
                                    <span className="mt-0.5 shrink-0 font-mono text-[10px] font-semibold text-sage-dark">
                                      {si + 1}.
                                    </span>
                                    <div className="min-w-0 flex-1">
                                      {sense.zh && (
                                        <p className="text-[13px] font-medium leading-snug text-ink">
                                          {sense.zh}
                                        </p>
                                      )}
                                      <p className="mt-0.5 text-[11px] leading-relaxed text-ink-muted">
                                        {sense.en}
                                      </p>
                                      {sense.example && (
                                        <p className="mt-1 border-l-2 border-paper-border-strong pl-2 text-[11px] italic leading-relaxed text-ink-subtle">
                                          “{sense.example}”
                                        </p>
                                      )}
                                    </div>
                                  </li>
                                ))}
                              </ol>
                            ) : (
                              <>
                                {group.enDefinitions && group.enDefinitions.length > 0 && (
                                  <ul className="mt-1 space-y-0.5 text-[11px] leading-relaxed text-ink-muted">
                                    {group.enDefinitions.map((def, di) => (
                                      <li key={di}>• {def}</li>
                                    ))}
                                  </ul>
                                )}
                                {group.example && (
                                  <p className="mt-1.5 border-l-2 border-paper-border-strong pl-2 text-[11px] italic leading-relaxed text-ink-muted">
                                    “{group.example}”
                                  </p>
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[15px] font-medium leading-relaxed text-ink">
                    {data?.zh}
                  </p>
                )}

                {data?.contextZh && (
                  <div className="rounded-xl border border-paper-border/70 bg-paper px-3 py-2">
                    <span className="font-mono text-[9px] uppercase tracking-wider text-ink-subtle">
                      原句對照參考
                    </span>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                      {data.contextZh}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Sticky Bottom Collection Picker + Save Bar (always visible without scrolling!) */}
        <div className="shrink-0 border-t border-paper-border/80 pt-2.5 pb-2">
          {/* Compact Always-Visible Collection Selector */}
          <div className="mb-2.5">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-muted">
                放入單字集合
              </span>
              <button
                type="button"
                onClick={() => setCreatingNew((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-terracotta-dark hover:underline"
              >
                <FolderPlus className="h-3 w-3" />
                {creatingNew ? "取消" : "+ 新建集合"}
              </button>
            </div>

            {creatingNew && (
              <form onSubmit={handleCreateAndSelect} className="mb-2 flex gap-1.5">
                <input
                  type="text"
                  autoFocus
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  placeholder="新集合名稱（如：BBC新聞、慣用語）"
                  className="min-w-0 flex-1 rounded-xl border border-paper-border bg-paper px-3 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-sage focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!newColName.trim()}
                  className="retro-pill inline-flex items-center gap-1 rounded-xl bg-terracotta px-3 py-1.5 text-xs font-semibold text-paper-card disabled:opacity-45"
                >
                  <Plus className="h-3.5 w-3.5" />
                  建立
                </button>
              </form>
            )}

            <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {collections.length === 0 ? (
                <span className="shrink-0 rounded-full border border-ink bg-ink px-3 py-1 text-xs font-medium text-paper-card">
                  全部單字
                </span>
              ) : (
                collections.map((col) => {
                  const active = pickedCollectionId === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => {
                        setPickedCollectionId(col.id);
                        writeLastCollectionId(col.id);
                        setSavedNotice(null);
                      }}
                      className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "border border-ink bg-ink text-paper-card"
                          : "border border-paper-border bg-paper text-ink-muted hover:text-ink"
                      }`}
                    >
                      <span aria-hidden="true">{getCollectionEmoji(col)}</span>
                      <span>{col.name}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {savedNotice && (
            <p className="mb-2 text-center font-mono text-[11px] font-medium text-sage-dark">
              ✓ {savedNotice}
            </p>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleSaveOrMove}
              className={`retro-pill flex flex-1 items-center justify-center gap-1.5 rounded-2xl px-3 py-3 text-sm font-semibold transition-colors ${
                isSaved && !collectionChanged
                  ? "border-sage/30 bg-sage-soft text-sage-dark"
                  : "bg-sage text-paper-card hover:bg-sage-dark"
              }`}
            >
              {isSaved && !collectionChanged ? (
                <>
                  <BookmarkCheck className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    已收錄於「{selectedColName}」
                  </span>
                </>
              ) : collectionChanged ? (
                <>
                  <BookmarkCheck className="h-4 w-4 shrink-0" />
                  <span className="truncate">改存至「{selectedColName}」</span>
                </>
              ) : (
                <>
                  <Bookmark className="h-4 w-4 shrink-0" />
                  <span className="truncate">
                    收藏至「{selectedColName}」
                  </span>
                </>
              )}
            </button>

            {matchesParentSaved && existingSavedWord && (
              <button
                type="button"
                onClick={async () => {
                  await onRemoveWord(existingSavedWord.id);
                  setJustSavedIds((prev) => {
                    const next = new Set(prev);
                    next.delete(existingSavedWord.id.toLowerCase());
                    return next;
                  });
                  setSavedNotice(null);
                }}
                className="retro-pill flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-terracotta-soft text-terracotta-dark"
                aria-label="從單字本移除"
                title="從單字本移除"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
