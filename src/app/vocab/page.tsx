"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpDown,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Folder,
  FolderPlus,
  GraduationCap,
  GripVertical,
  Layers,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Volume2,
  X,
} from "lucide-react";
import {
  createCollection,
  DEFAULT_COLLECTION_ID,
  deleteCollection,
  deleteSavedWord,
  getAllCollections,
  getAllSavedWords,
  moveWordToCollection,
  recordWordQuizResult,
  reorderCollections,
  saveWord,
  setWordMastered,
  setWordsMasteredBatch,
  toggleWordMastered,
  updateCollection,
} from "@/lib/db";
import type { CollectionTone, SavedWord, VocabCollection } from "@/lib/types";
import { hasAnyUrgentCat, loadPetState } from "@/lib/pets";
import { speakNaturalEnglish } from "@/lib/speech";
import { BottomNav } from "@/components/BottomNav";
import { AiPhraseAssistantModal } from "@/components/AiPhraseAssistantModal";
import { QuickAddWordModal } from "@/components/QuickAddWordModal";
import { VocabFlashcards } from "@/components/VocabFlashcards";
import { VocabQuiz } from "@/components/VocabQuiz";

type FilterTab = "all" | "learning" | "mastered";

const TONE_DOT: Record<CollectionTone, string> = {
  sage: "bg-sage",
  terracotta: "bg-terracotta",
  ochre: "bg-ochre",
  slate: "bg-slate-retro",
  plum: "bg-[#86647B]",
  rose: "bg-[#B8787D]",
  olive: "bg-[#7A8252]",
  espresso: "bg-[#8A654A]",
};

const TONE_PILL: Record<CollectionTone, string> = {
  sage: "bg-sage-soft text-sage-dark border-sage/30",
  terracotta: "bg-terracotta-soft text-terracotta-dark border-terracotta/30",
  ochre: "bg-ochre-soft text-[#8B6824] border-ochre/30",
  slate: "bg-slate-soft text-slate-retro border-slate-retro/30",
  plum: "bg-[#EFE7EC] text-[#634659] border-[#86647B]/30",
  rose: "bg-[#F4E7E8] text-[#8B5055] border-[#B8787D]/30",
  olive: "bg-[#ECEEE1] text-[#565D36] border-[#7A8252]/30",
  espresso: "bg-[#EFE8E1] text-[#664833] border-[#8A654A]/30",
};

const TONE_CARD: Record<
  CollectionTone,
  { card: string; bar: string; badge: string }
> = {
  sage: {
    card: "border-sage/35 bg-[#EEF3EE]",
    bar: "bg-sage",
    badge: "bg-sage/15 text-sage-dark border-sage/30",
  },
  terracotta: {
    card: "border-terracotta/35 bg-[#F6EAE5]",
    bar: "bg-terracotta",
    badge: "bg-terracotta/15 text-terracotta-dark border-terracotta/30",
  },
  ochre: {
    card: "border-ochre/40 bg-[#F7F1E2]",
    bar: "bg-ochre",
    badge: "bg-ochre/20 text-[#8B6824] border-ochre/35",
  },
  slate: {
    card: "border-slate-retro/35 bg-[#EAEFF3]",
    bar: "bg-slate-retro",
    badge: "bg-slate-retro/15 text-slate-retro border-slate-retro/30",
  },
  plum: {
    card: "border-[#86647B]/35 bg-[#F2EBF0]",
    bar: "bg-[#86647B]",
    badge: "bg-[#86647B]/15 text-[#634659] border-[#86647B]/30",
  },
  rose: {
    card: "border-[#B8787D]/35 bg-[#F6ECEC]",
    bar: "bg-[#B8787D]",
    badge: "bg-[#B8787D]/15 text-[#8B5055] border-[#B8787D]/30",
  },
  olive: {
    card: "border-[#7A8252]/35 bg-[#F0F2E6]",
    bar: "bg-[#7A8252]",
    badge: "bg-[#7A8252]/15 text-[#565D36] border-[#7A8252]/30",
  },
  espresso: {
    card: "border-[#8A654A]/35 bg-[#F2ECE6]",
    bar: "bg-[#8A654A]",
    badge: "bg-[#8A654A]/15 text-[#664833] border-[#8A654A]/30",
  },
};

const TONE_CHOICES: Array<{ id: CollectionTone; label: string }> = [
  { id: "sage", label: "鼠尾草綠" },
  { id: "terracotta", label: "陶土磚紅" },
  { id: "ochre", label: "復古赭黃" },
  { id: "slate", label: "霧感灰藍" },
  { id: "plum", label: "煙燻梅紫" },
  { id: "rose", label: "乾燥玫瑰" },
  { id: "olive", label: "復古橄欖" },
  { id: "espresso", label: "烘焙焦糖" },
];

const EMOJI_CHOICES = [
  "📚",
  "💬",
  "📰",
  "🎬",
  "💼",
  "✈️",
  "☕",
  "🎵",
  "🔥",
  "💡",
  "🌿",
  "🐱",
  "✨",
  "🎯",
  "🧠",
  "📌",
];

function getCollectionEmoji(col: VocabCollection): string {
  if (col.emoji) return col.emoji;
  if (col.id === DEFAULT_COLLECTION_ID) return "📚";
  if (col.name.includes("口語")) return "💬";
  if (col.name.includes("新聞") || col.name.includes("BBC")) return "📰";
  return "📌";
}

const STARTER_SAMPLE_WORDS: Omit<SavedWord, "savedAt">[] = [
  {
    id: "cerulean",
    word: "cerulean",
    ipa: "/səˈruː.li.ən/",
    pos: "adj./n.",
    zh: "天青藍、蔚藍色",
    contextSentence: "It's not turquoise, it's not lapis, it's actually cerulean.",
    lessonId: "devil-wears-prada-cerulean-c1",
    lessonTitle: "The Devil Wears Prada — The Cerulean Sweater Monologue",
    collectionId: DEFAULT_COLLECTION_ID,
    mastered: false,
  },
  {
    id: "leverage",
    word: "leverage",
    ipa: "/ˈlev.ɚ.ɪdʒ/",
    pos: "n.",
    zh: "談判籌碼、影響力優勢",
    contextSentence:
      "You walked into this room assuming leverage belongs to whoever makes the loudest threat.",
    lessonId: "suits-harvey-negotiation-c1",
    lessonTitle: "Suits — Harvey Specter Holds All the Cards",
    collectionId: DEFAULT_COLLECTION_ID,
    mastered: false,
  },
  {
    id: "ambiguous",
    word: "ambiguous",
    ipa: "/æmˈbɪɡ.ju.əs/",
    pos: "adj.",
    zh: "模稜兩可的、語意含糊的",
    contextSentence:
      "If I tell a friend we're going out for dinner, it's ambiguous whether they're invited.",
    lessonId: "tom-scott-english-features-c1",
    lessonTitle: "Tom Scott — Fantastic Features Missing From English",
    collectionId: DEFAULT_COLLECTION_ID,
    mastered: false,
  },
  {
    id: "nuances",
    word: "nuances",
    ipa: "/ˈnuː.ɑːn.sɪz/",
    pos: "n.",
    zh: "細微差別、微妙層次",
    contextSentence:
      "Listening closely forces you to confront nuances that headlines rarely capture.",
    lessonId: "vox-global-perspectives-b2",
    lessonTitle: "Vox — Empathy Across Cultural & Political Divides",
    collectionId: DEFAULT_COLLECTION_ID,
    mastered: false,
  },
  {
    id: "relentless",
    word: "relentless",
    ipa: "/rɪˈlent.ləs/",
    pos: "adj.",
    zh: "毫不間斷的、步步緊逼的",
    contextSentence:
      "What makes it so notoriously difficult is the relentless harmonic shifts.",
    lessonId: "vox-jazz-giant-steps-c1",
    lessonTitle: "The Most Feared Song in Jazz, Explained",
    collectionId: DEFAULT_COLLECTION_ID,
    mastered: false,
  },
  {
    id: "candor",
    word: "candor",
    ipa: "/ˈkæn.dɚ/",
    pos: "n.",
    zh: "坦率直言、真誠不諱",
    contextSentence:
      "When elevated into dogma, secrecy corrodes the very scientific candor it claims to protect.",
    lessonId: "oppenheimer-strauss-c2",
    lessonTitle: "Oppenheimer — Strauss & Oppenheimer Confrontation",
    collectionId: DEFAULT_COLLECTION_ID,
    mastered: false,
  },
];

export default function VocabPage() {
  const [words, setWords] = useState<SavedWord[]>([]);
  const [collections, setCollections] = useState<VocabCollection[]>([]);
  // null = Card-Box Home Grid; "ALL" or collectionId = Opened Card Box word list
  const [openedBoxId, setOpenedBoxId] = useState<string | null>(null);
  const [creatingCol, setCreatingCol] = useState(false);
  const [newColName, setNewColName] = useState("");
  const [newColTone, setNewColTone] = useState<CollectionTone>("terracotta");
  const [newColEmoji, setNewColEmoji] = useState<string>("📌");
  const [editingStyle, setEditingStyle] = useState(false);
  const [editColName, setEditColName] = useState("");
  const [nameSavedNotice, setNameSavedNotice] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [draggingColId, setDraggingColId] = useState<string | null>(null);
  const reorderRowRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const collectionsRef = useRef<VocabCollection[]>([]);
  collectionsRef.current = collections;

  const [tab, setTab] = useState<FilterTab>("all");
  const [loading, setLoading] = useState(true);
  const [studyMode, setStudyMode] = useState<"list" | "flashcards" | "quiz">("list");
  const [quickAddOpen, setQuickAddOpen] = useState(false);
  const [aiAssistantOpen, setAiAssistantOpen] = useState(false);
  const [petAlert, setPetAlert] = useState(false);
  const [edgeSwipeDx, setEdgeSwipeDx] = useState(0);
  const pushedBoxHistoryRef = useRef(false);
  const edgeSwipeRef = useRef<{
    startX: number;
    startY: number;
    startTime: number;
    active: boolean;
    cancelled: boolean;
    lastDx: number;
  } | null>(null);

  const openVocabBox = (boxId: string) => {
    setOpenedBoxId(boxId);
    setEditingStyle(false);
    setConfirmDelete(false);
    if (typeof window !== "undefined") {
      try {
        window.history.pushState(
          { ...(window.history.state ?? {}), meowtapeVocabBox: boxId },
          ""
        );
        pushedBoxHistoryRef.current = true;
      } catch {}
    }
  };

  const closeVocabBox = () => {
    setEdgeSwipeDx(0);
    setEditingStyle(false);
    setConfirmDelete(false);
    if (typeof window !== "undefined" && pushedBoxHistoryRef.current) {
      pushedBoxHistoryRef.current = false;
      window.history.back();
      return;
    }
    setOpenedBoxId(null);
  };

  useEffect(() => {
    const onPopState = (e: PopStateEvent) => {
      const nextBox =
        typeof e.state?.meowtapeVocabBox === "string"
          ? e.state.meowtapeVocabBox
          : null;
      pushedBoxHistoryRef.current = Boolean(nextBox);
      setOpenedBoxId(nextBox);
      setEditingStyle(false);
      setConfirmDelete(false);
      setEdgeSwipeDx(0);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const handleEdgeTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    if (
      studyMode !== "list" ||
      openedBoxId === null ||
      quickAddOpen ||
      aiAssistantOpen ||
      e.touches.length !== 1
    ) {
      edgeSwipeRef.current = null;
      return;
    }
    const t = e.touches[0];
    // Left-edge zone (0–44px) for smooth iOS/Android swipe-back gesture
    if (t.clientX <= 44) {
      edgeSwipeRef.current = {
        startX: t.clientX,
        startY: t.clientY,
        startTime: performance.now(),
        active: false,
        cancelled: false,
        lastDx: 0,
      };
    } else {
      edgeSwipeRef.current = null;
    }
  };

  const handleEdgeTouchMove = (e: React.TouchEvent<HTMLElement>) => {
    const st = edgeSwipeRef.current;
    if (!st || st.cancelled || e.touches.length !== 1) return;
    const t = e.touches[0];
    const dx = t.clientX - st.startX;
    const dy = t.clientY - st.startY;

    if (!st.active) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx) * 0.9) {
        st.cancelled = true;
        setEdgeSwipeDx(0);
        return;
      }
      if (dx > 10 && dx > Math.abs(dy) * 1.35) {
        st.active = true;
      }
    }

    if (st.active) {
      const clamped = Math.max(0, Math.min(110, dx));
      st.lastDx = clamped;
      setEdgeSwipeDx(clamped);
    }
  };

  const handleEdgeTouchEnd = () => {
    const st = edgeSwipeRef.current;
    edgeSwipeRef.current = null;
    if (!st || !st.active || st.cancelled) {
      setEdgeSwipeDx(0);
      return;
    }
    const elapsed = Math.max(16, performance.now() - st.startTime);
    const velocity = st.lastDx / elapsed;
    if (st.lastDx >= 62 || (st.lastDx >= 36 && velocity > 0.32)) {
      closeVocabBox();
    } else {
      setEdgeSwipeDx(0);
    }
  };

  const refreshPetAlert = () => {
    loadPetState()
      .then((s) => setPetAlert(hasAnyUrgentCat(s)))
      .catch(() => {});
  };

  useEffect(() => {
    refreshPetAlert();
    Promise.all([getAllSavedWords(), getAllCollections()])
      .then(([wordList, colList]) => {
        setWords(wordList);
        setCollections(colList);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const collectionMap = useMemo(() => {
    const map = new Map<string, VocabCollection>();
    collections.forEach((c) => map.set(c.id, c));
    return map;
  }, [collections]);

  const wordsMatchingTab = useMemo(() => {
    return words.filter((item) => {
      if (tab === "learning" && item.mastered) return false;
      if (tab === "mastered" && !item.mastered) return false;
      return true;
    });
  }, [words, tab]);

  const activeScopeId = openedBoxId ?? "ALL";

  const wordsInSelectedCollection = useMemo(() => {
    if (activeScopeId === "ALL") return words;
    return words.filter((w) => (w.collectionId ?? "") === activeScopeId);
  }, [words, activeScopeId]);

  const filteredWords = useMemo(() => {
    return wordsInSelectedCollection.filter((item) => {
      if (tab === "learning" && item.mastered) return false;
      if (tab === "mastered" && !item.mastered) return false;
      return true;
    });
  }, [wordsInSelectedCollection, tab]);

  const activeCollection =
    activeScopeId === "ALL" ? null : collectionMap.get(activeScopeId) ?? null;

  const speakWord = (text: string) => {
    void speakNaturalEnglish(text, { rate: 1.0 });
  };

  const handleCreateCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newColName.trim();
    if (!trimmed) return;
    const created = await createCollection(trimmed, newColTone, newColEmoji);
    setCollections((prev) => [...prev, created]);
    setNewColName("");
    setNewColEmoji("📌");
    setCreatingCol(false);
  };

  const handleUpdateCollectionStyle = async (
    colId: string,
    patch: { name?: string; tone?: CollectionTone; emoji?: string }
  ) => {
    const updated = await updateCollection(colId, patch);
    if (!updated) return;
    setCollections((prev) => prev.map((c) => (c.id === colId ? updated : c)));
  };

  const handleRenameCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCollection) return;
    const trimmed = editColName.trim();
    if (!trimmed) return;
    await handleUpdateCollectionStyle(activeCollection.id, { name: trimmed });
    setNameSavedNotice(true);
    window.setTimeout(() => setNameSavedNotice(false), 1600);
  };

  const handleDeleteCollection = async (colId: string) => {
    await deleteCollection(colId);
    const [refreshedWords, refreshedCols] = await Promise.all([
      getAllSavedWords(),
      getAllCollections(),
    ]);
    setWords(refreshedWords);
    setCollections(refreshedCols);
    closeVocabBox();
  };

  const handleMoveCollection = (fromIdx: number, toIdx: number) => {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= collections.length ||
      toIdx >= collections.length
    ) {
      return;
    }
    const next = [...collections];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    setCollections(next);
    void reorderCollections(next.map((c) => c.id));
  };

  const handleReorderDragStart = (
    e: React.PointerEvent<HTMLDivElement>,
    colId: string
  ) => {
    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
    setDraggingColId(colId);
  };

  const handleReorderDragMove = (
    e: React.PointerEvent<HTMLDivElement>,
    colId: string
  ) => {
    if (draggingColId !== colId) return;
    const list = collectionsRef.current;
    const currentIndex = list.findIndex((c) => c.id === colId);
    if (currentIndex === -1) return;

    const pointerY = e.clientY;
    for (let i = 0; i < list.length; i++) {
      if (i === currentIndex) continue;
      const rowEl = reorderRowRefs.current.get(list[i].id);
      if (!rowEl) continue;
      const rect = rowEl.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (
        (i < currentIndex && pointerY < midY) ||
        (i > currentIndex && pointerY > midY)
      ) {
        const next = [...list];
        const [moved] = next.splice(currentIndex, 1);
        next.splice(i, 0, moved);
        setCollections(next);
        break;
      }
    }
  };

  const handleReorderDragEnd = (
    e: React.PointerEvent<HTMLDivElement>,
    colId: string
  ) => {
    if (draggingColId !== colId) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {}
    setDraggingColId(null);
    void reorderCollections(collectionsRef.current.map((c) => c.id));
  };

  const handleMoveWord = async (wordId: string, nextCollectionId: string) => {
    const updated = await moveWordToCollection(wordId, nextCollectionId);
    if (!updated) return;
    setWords((prev) => prev.map((w) => (w.id === wordId ? updated : w)));
  };

  const handleToggleMastered = async (id: string) => {
    const updated = await toggleWordMastered(id);
    if (!updated) return;
    setWords((prev) => prev.map((w) => (w.id === id ? updated : w)));
  };

  const handleSetWordMastered = async (id: string, mastered: boolean) => {
    const updated = await setWordMastered(id, mastered);
    if (!updated) return;
    setWords((prev) =>
      prev.map((w) => (w.id.toLowerCase() === id.toLowerCase() ? updated : w))
    );
  };

  const handleMarkMasteredBatch = async (ids: string[]) => {
    const refreshed = await setWordsMasteredBatch(ids, true);
    setWords(refreshed);
  };

  const handleRecordQuizResult = async (id: string, correct: boolean) => {
    const updated = await recordWordQuizResult(id, correct);
    if (!updated) return;
    setWords((prev) =>
      prev.map((w) => (w.id.toLowerCase() === id.toLowerCase() ? updated : w))
    );
  };

  const handleDelete = async (id: string) => {
    await deleteSavedWord(id);
    setWords((prev) => prev.filter((w) => w.id !== id));
  };

  const handleQuickSaveWord = async (word: SavedWord) => {
    await saveWord(word);
    const refreshed = await getAllSavedWords();
    setWords(refreshed);
  };

  const handleQuickCreateCollection = async (
    name: string,
    tone: CollectionTone
  ): Promise<VocabCollection> => {
    const created = await createCollection(name, tone, "📌");
    setCollections((prev) => [...prev, created]);
    return created;
  };

  const handleSeedStarterWords = async () => {
    const now = Date.now();
    const targetColId =
      activeScopeId === "ALL" ? collections[0]?.id ?? "" : activeScopeId;
    for (let i = 0; i < STARTER_SAMPLE_WORDS.length; i++) {
      await saveWord({
        ...STARTER_SAMPLE_WORDS[i],
        collectionId: targetColId,
        savedAt: now + i,
      });
    }
    const refreshed = await getAllSavedWords();
    setWords(refreshed);
    setStudyMode("flashcards");
  };

  return (
    <main
      className="min-h-dvh px-4 pt-5 pb-28"
      onTouchStart={handleEdgeTouchStart}
      onTouchMove={handleEdgeTouchMove}
      onTouchEnd={handleEdgeTouchEnd}
      onTouchCancel={() => {
        edgeSwipeRef.current = null;
        setEdgeSwipeDx(0);
      }}
    >
      {/* Tactile Left-Edge Swipe-Back Indicator */}
      {edgeSwipeDx > 6 && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed top-1/2 left-0 z-40 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-r-2xl border border-l-0 border-paper-border-strong bg-paper-card/95 text-ink shadow-md"
          style={{
            transform: `translate3d(${Math.min(18, edgeSwipeDx * 0.25) - 6}px, -50%, 0)`,
            opacity: Math.min(1, edgeSwipeDx / 56),
          }}
        >
          <ArrowLeft className="h-4 w-4 text-sage-dark" />
        </div>
      )}
      {studyMode === "list" && (
        openedBoxId === null ? (
          <header className="mb-4 flex items-start justify-between gap-2">
            <div>
              <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-paper-border bg-paper-card px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
                <BookmarkCheck className="h-3 w-3 text-sage" />
                VOCAB DECK
              </div>
              <h1 className="font-serif text-2xl font-semibold text-ink">單字本</h1>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAiAssistantOpen(true)}
                className="retro-pill inline-flex items-center gap-1 rounded-2xl border-ochre/40 bg-ochre-soft px-2.5 py-1.5 text-xs font-semibold text-[#8B6824] transition-colors hover:bg-ochre hover:text-paper-card"
                title="開啟獨立 AI 片語助手視窗"
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI 助手
              </button>
              <button
                type="button"
                onClick={() => setQuickAddOpen(true)}
                className="retro-pill inline-flex items-center gap-1 rounded-2xl bg-terracotta px-2.5 py-1.5 text-xs font-semibold text-paper-card transition-colors hover:bg-terracotta-dark"
              >
                <Plus className="h-3.5 w-3.5" />
                新增
              </button>
              <span className="rounded-2xl border border-paper-border bg-paper-card px-2 py-1.5 font-mono text-xs font-semibold text-sage-dark">
                {words.length} 字
              </span>
            </div>
          </header>
        ) : (
          <header className="mb-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={closeVocabBox}
                  className="retro-pill inline-flex shrink-0 items-center gap-1 rounded-full bg-paper-card px-3 py-1.5 text-xs font-medium text-ink"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  單字盒
                </button>
                <div className="flex min-w-0 items-center gap-1.5">
                  {activeCollection && (
                    <span className="text-lg leading-none" aria-hidden="true">
                      {getCollectionEmoji(activeCollection)}
                    </span>
                  )}
                  <h1 className="break-words font-serif text-lg font-semibold leading-snug text-ink sm:text-xl">
                    {activeCollection ? activeCollection.name : "全部單字"}
                  </h1>
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {activeCollection ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmDelete(false);
                        setEditingStyle((v) => {
                          const next = !v;
                          if (next) {
                            setEditColName(activeCollection.name);
                            setNameSavedNotice(false);
                          }
                          return next;
                        });
                      }}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                        editingStyle
                          ? "border-ink bg-ink text-paper-card"
                          : "border-paper-border bg-paper-card text-ink-muted hover:text-ink"
                      }`}
                      aria-label="編輯單字盒"
                      title="編輯單字盒名稱、色系與圖示"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingStyle(false);
                        setConfirmDelete((v) => !v);
                      }}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors ${
                        confirmDelete
                          ? "border-terracotta bg-terracotta text-paper-card"
                          : "border-terracotta/25 bg-terracotta-soft/60 text-terracotta-dark hover:bg-terracotta-soft"
                      }`}
                      aria-label="刪除單字盒"
                      title="刪除單字盒（裡面的單字會保留在「全部」裡）"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <span className="rounded-2xl border border-paper-border bg-paper-card px-2.5 py-1 font-mono text-xs font-semibold text-sage-dark">
                    {wordsInSelectedCollection.length} 字
                  </span>
                )}
              </div>
            </div>

            {confirmDelete && activeCollection && (
              <div className="retro-card flex items-center justify-between gap-2 rounded-2xl border-terracotta/35 bg-terracotta-soft/45 px-3.5 py-2.5">
                <p className="text-xs leading-snug text-ink">
                  確定刪除「{activeCollection.name}」？裡面的單字仍會保留在「全部」裡。
                </p>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-xl border border-paper-border bg-paper-card px-2.5 py-1 text-[11px] font-medium text-ink-muted"
                  >
                    取消
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDeleteCollection(activeCollection.id)}
                    className="rounded-xl bg-terracotta px-2.5 py-1 text-[11px] font-semibold text-paper-card"
                  >
                    確認刪除
                  </button>
                </div>
              </div>
            )}

            {editingStyle && activeCollection && (
              <div className="retro-card space-y-3 rounded-2xl p-3.5">
                <form onSubmit={handleRenameCollection} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-[11px] font-medium text-ink-muted">
                      單字盒名稱
                    </p>
                    {nameSavedNotice && (
                      <span className="font-mono text-[10px] font-semibold text-sage-dark">
                        ✓ 已更新名稱
                      </span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={editColName}
                      onChange={(e) => setEditColName(e.target.value)}
                      placeholder="輸入新的單字盒名稱"
                      className="min-w-0 flex-1 rounded-xl border border-paper-border bg-paper px-3 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-sage focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={
                        !editColName.trim() ||
                        editColName.trim() === activeCollection.name
                      }
                      className="retro-pill shrink-0 rounded-xl bg-sage px-3 py-1.5 text-xs font-semibold text-paper-card disabled:opacity-45"
                    >
                      儲存
                    </button>
                  </div>
                </form>

                <div>
                  <p className="mb-1.5 text-[11px] font-medium text-ink-muted">
                    選擇 Emoji 圖示
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {EMOJI_CHOICES.map((em) => {
                      const active = getCollectionEmoji(activeCollection) === em;
                      return (
                        <button
                          key={em}
                          type="button"
                          onClick={() =>
                            void handleUpdateCollectionStyle(activeCollection.id, {
                              emoji: em,
                            })
                          }
                          className={`flex h-8 w-8 items-center justify-center rounded-xl border text-base transition-all ${
                            active
                              ? "border-ink bg-paper-soft scale-105 shadow-sm"
                              : "border-paper-border bg-paper hover:border-paper-border-strong"
                          }`}
                        >
                          {em}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="mb-1.5 text-[11px] font-medium text-ink-muted">
                    標籤色
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {TONE_CHOICES.map((tc) => (
                      <button
                        key={tc.id}
                        type="button"
                        onClick={() =>
                          void handleUpdateCollectionStyle(activeCollection.id, {
                            tone: tc.id,
                          })
                        }
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] transition-all ${
                          activeCollection.tone === tc.id
                            ? "border-ink bg-paper-soft font-semibold text-ink"
                            : "border-paper-border bg-paper text-ink-muted"
                        }`}
                      >
                        <span className={`h-2.5 w-2.5 rounded-full ${TONE_DOT[tc.id]}`} />
                        {tc.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </header>
        )
      )}

      {studyMode === "flashcards" ? (
        <VocabFlashcards
          words={wordsInSelectedCollection}
          scopeLabel={activeCollection ? activeCollection.name : "全部單字"}
          onExit={() => setStudyMode("list")}
          onOpenQuiz={() => setStudyMode("quiz")}
          onSetWordMastered={handleSetWordMastered}
          onPetStateChange={refreshPetAlert}
        />
      ) : studyMode === "quiz" ? (
        <VocabQuiz
          words={words}
          collections={collections}
          initialCollectionId={activeScopeId}
          onExit={() => setStudyMode("list")}
          onMarkMasteredBatch={handleMarkMasteredBatch}
          onSetWordMastered={handleSetWordMastered}
          onRecordQuizResult={handleRecordQuizResult}
          onPetStateChange={refreshPetAlert}
        />
      ) : (
        <>
          {/* Learning & Quiz Action Buttons */}
          {wordsInSelectedCollection.length > 0 && (
            <section
              className="mb-4 grid grid-cols-2 gap-2.5"
              aria-label="學習與測驗入口"
            >
              <button
                type="button"
                onClick={() => setStudyMode("flashcards")}
                className="retro-pill flex items-center justify-center gap-2 rounded-2xl bg-sage py-3 text-sm font-semibold text-paper-card transition-colors hover:bg-sage-dark"
              >
                <Layers className="h-4 w-4" />
                學習
              </button>

              <button
                type="button"
                onClick={() => setStudyMode("quiz")}
                className="retro-pill flex items-center justify-center gap-2 rounded-2xl bg-terracotta py-3 text-sm font-semibold text-paper-card transition-colors hover:bg-terracotta-dark"
              >
                <GraduationCap className="h-4 w-4" />
                測驗
              </button>
            </section>
          )}

          {/* Quick Add Word bar inside an opened card-box */}
          {openedBoxId !== null && (
            <div className="mb-3.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setQuickAddOpen(true)}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-dashed border-sage/55 bg-sage-soft/35 py-2.5 text-xs font-semibold text-sage-dark transition-colors hover:border-sage hover:bg-sage-soft/60"
              >
                <Plus className="h-3.5 w-3.5" />
                新增單字
              </button>
              <button
                type="button"
                onClick={() => setAiAssistantOpen(true)}
                className="flex items-center justify-center gap-1.5 rounded-2xl border border-dashed border-ochre/60 bg-ochre-soft/45 py-2.5 text-xs font-semibold text-[#8B6824] transition-colors hover:border-ochre hover:bg-ochre-soft/80"
              >
                <Sparkles className="h-3.5 w-3.5" />
                AI 片語助手
              </button>
            </div>
          )}

          {/* Mastery Filter */}
          <div className="mb-4">
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: "all", label: `全部 (${wordsInSelectedCollection.length})` },
                  {
                    id: "learning",
                    label: `複習中 (${
                      wordsInSelectedCollection.filter((w) => !w.mastered).length
                    })`,
                  },
                  {
                    id: "mastered",
                    label: `已熟記 (${
                      wordsInSelectedCollection.filter((w) => w.mastered).length
                    })`,
                  },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`rounded-xl py-1.5 text-xs font-medium transition-colors ${
                    tab === item.id
                      ? "border border-ink bg-ink text-paper-card"
                      : "border border-paper-border bg-paper-card text-ink-muted hover:text-ink"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-xs text-ink-muted">讀取單字盒中...</div>
          ) : openedBoxId === null ? (
            /* ==================== LEVEL 1: CARD-BOX FOLDER GRID ==================== */
            <section className="space-y-3" aria-label="單字盒分類">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                  WORD BOXES · 單字盒 ({collections.length + 1})
                </span>
                <div className="flex items-center gap-1.5">
                  {collections.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        setCreatingCol(false);
                        setReordering((v) => !v);
                      }}
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                        reordering
                          ? "border-sage bg-sage text-paper-card"
                          : "border-paper-border bg-paper-card text-ink-muted hover:text-ink"
                      }`}
                    >
                      {reordering ? (
                        <>
                          <Check className="h-3 w-3" />
                          完成排序
                        </>
                      ) : (
                        <>
                          <ArrowUpDown className="h-3 w-3" />
                          排序
                        </>
                      )}
                    </button>
                  )}
                  {!reordering && (
                    <button
                      type="button"
                      onClick={() => setCreatingCol((v) => !v)}
                      className="inline-flex items-center gap-1 rounded-full border border-paper-border bg-paper-card px-2.5 py-1 text-[11px] font-medium text-terracotta-dark hover:border-terracotta/40"
                    >
                      {creatingCol ? (
                        <>
                          <X className="h-3 w-3" />
                          取消
                        </>
                      ) : (
                        <>
                          <FolderPlus className="h-3 w-3" />
                          新建單字盒
                        </>
                      )}
                    </button>
                  )}
                </div>
              </div>

              {/* Inline Create Collection Form */}
              {creatingCol && (
                <form
                  onSubmit={handleCreateCollection}
                  className="retro-card space-y-2.5 rounded-2xl p-3.5"
                >
                  <div className="flex gap-2">
                    <input
                      type="text"
                      autoFocus
                      value={newColName}
                      onChange={(e) => setNewColName(e.target.value)}
                      placeholder="單字盒名稱（如：商務會議、旅遊口語、BBC新聞）"
                      className="min-w-0 flex-1 rounded-xl border border-paper-border bg-paper px-3 py-2 text-xs text-ink placeholder:text-ink-subtle focus:border-sage focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={!newColName.trim()}
                      className="retro-pill inline-flex shrink-0 items-center gap-1 rounded-xl bg-sage px-3.5 py-2 text-xs font-semibold text-paper-card disabled:opacity-45"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      建立
                    </button>
                  </div>
                  <div>
                    <p className="mb-1.5 text-[11px] text-ink-muted">圖示 Emoji：</p>
                    <div className="flex flex-wrap gap-1.5">
                      {EMOJI_CHOICES.map((em) => (
                        <button
                          key={em}
                          type="button"
                          onClick={() => setNewColEmoji(em)}
                          className={`flex h-8 w-8 items-center justify-center rounded-xl border text-base transition-all ${
                            newColEmoji === em
                              ? "border-ink bg-paper-soft scale-105 shadow-sm"
                              : "border-paper-border bg-paper hover:border-paper-border-strong"
                          }`}
                        >
                          {em}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <p className="mb-1.5 text-[11px] text-ink-muted">標籤色：</p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {TONE_CHOICES.map((tc) => (
                        <button
                          key={tc.id}
                          type="button"
                          onClick={() => setNewColTone(tc.id)}
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] transition-all ${
                            newColTone === tc.id
                              ? "border-ink bg-paper-soft font-semibold text-ink"
                              : "border-paper-border bg-paper text-ink-muted"
                          }`}
                        >
                          <span className={`h-2 w-2 rounded-full ${TONE_DOT[tc.id]}`} />
                          {tc.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </form>
              )}

              {reordering ? (
                /* ==================== REORDER MODE (DRAG OR TAP UP/DOWN) ==================== */
                <div className="space-y-2">
                  <p className="rounded-xl border border-sage/30 bg-sage-soft/50 px-3 py-2 text-[11px] text-sage-dark">
                    按住左側 <strong>≡</strong> 上下拖曳，或直接點右側 <strong>↑ / ↓</strong> 調整順序（測驗與選單會同步更新）
                  </p>
                  {collections.map((col, idx) => {
                    const boxWords = wordsMatchingTab.filter(
                      (w) => (w.collectionId ?? "") === col.id
                    );
                    const style = TONE_CARD[col.tone] ?? TONE_CARD.sage;
                    const isDragging = draggingColId === col.id;
                    return (
                      <div
                        key={col.id}
                        ref={(el) => {
                          if (el) reorderRowRefs.current.set(col.id, el);
                          else reorderRowRefs.current.delete(col.id);
                        }}
                        className={`flex items-center justify-between gap-2.5 rounded-2xl border px-3 py-2.5 transition-all ${
                          style.card
                        } ${
                          isDragging
                            ? "scale-[1.02] border-ink shadow-lg ring-2 ring-ink/15"
                            : ""
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-center gap-2.5">
                          <div
                            onPointerDown={(e) => handleReorderDragStart(e, col.id)}
                            onPointerMove={(e) => handleReorderDragMove(e, col.id)}
                            onPointerUp={(e) => handleReorderDragEnd(e, col.id)}
                            onPointerCancel={(e) => handleReorderDragEnd(e, col.id)}
                            className="flex h-9 w-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-xl text-ink-muted hover:bg-paper-card/70 hover:text-ink active:cursor-grabbing"
                            aria-label={`拖曳調整 ${col.name} 順序`}
                            title="按住上下拖曳"
                          >
                            <GripVertical className="h-4 w-4" />
                          </div>
                          <span
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-paper-card/80 bg-paper-card/90 text-base leading-none"
                            aria-hidden="true"
                          >
                            {getCollectionEmoji(col)}
                          </span>
                          <div className="min-w-0">
                            <p className="break-words font-serif text-sm font-semibold leading-snug text-ink">
                              {col.name}
                            </p>
                            <p className="font-mono text-[10px] text-ink-muted">
                              {boxWords.length} 字
                            </p>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => handleMoveCollection(idx, idx - 1)}
                            className="flex h-8 w-8 items-center justify-center rounded-xl border border-paper-border bg-paper-card text-ink transition-colors hover:border-ink disabled:opacity-30"
                            aria-label={`將 ${col.name} 往上移`}
                          >
                            <ChevronUp className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === collections.length - 1}
                            onClick={() => handleMoveCollection(idx, idx + 1)}
                            className="flex h-8 w-8 items-center justify-center rounded-xl border border-paper-border bg-paper-card text-ink transition-colors hover:border-ink disabled:opacity-30"
                            aria-label={`將 ${col.name} 往下移`}
                          >
                            <ChevronDown className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* 2-Column Retro Index Card-Box Grid (ALL + Each Collection) */
                <div className="grid grid-cols-2 gap-3">
                {/* "全部" Card Box */}
                <button
                  type="button"
                  onClick={() => openVocabBox("ALL")}
                  className="retro-card group flex min-h-[126px] flex-col justify-between rounded-3xl p-4 text-left transition-all hover:border-ink active:translate-y-[1px]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-paper-border bg-ink text-paper-card">
                      <Folder className="h-4 w-4" />
                    </span>
                    <span className="rounded-full border border-paper-border bg-paper-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-ink">
                      {wordsMatchingTab.length} 字
                    </span>
                  </div>
                  <div className="mt-3">
                    <div className="flex items-center justify-between gap-1">
                      <h2 className="font-serif text-base font-semibold text-ink">
                        全部
                      </h2>
                      <ArrowRight className="h-3.5 w-3.5 text-ink-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                    </div>
                    <p className="mt-1 line-clamp-1 font-serif text-[11px] text-ink-muted">
                      {wordsMatchingTab.length > 0
                        ? wordsMatchingTab
                            .slice(0, 3)
                            .map((w) => w.word)
                            .join(" · ")
                        : "目前沒有符合的單字"}
                    </p>
                  </div>
                </button>

                {/* Individual Collection Card Boxes */}
                {collections.map((col) => {
                  const boxWords = wordsMatchingTab.filter(
                    (w) => (w.collectionId ?? "") === col.id
                  );
                  const style = TONE_CARD[col.tone] ?? TONE_CARD.sage;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => openVocabBox(col.id)}
                      className={`group relative flex min-h-[126px] flex-col justify-between overflow-hidden rounded-3xl border p-4 pt-5 text-left shadow-[0_2px_0_0_rgba(47,44,39,0.06)] transition-all hover:brightness-[0.98] active:translate-y-[1px] ${style.card}`}
                    >
                      {/* Colored Archival Folder Top Spine */}
                      <span
                        aria-hidden="true"
                        className={`absolute inset-x-0 top-0 h-1.5 ${style.bar}`}
                      />
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="flex h-9 w-9 items-center justify-center rounded-xl border border-paper-card/80 bg-paper-card/90 text-lg leading-none shadow-sm"
                          aria-hidden="true"
                        >
                          {getCollectionEmoji(col)}
                        </span>
                        <span
                          className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold ${style.badge}`}
                        >
                          {boxWords.length} 字
                        </span>
                      </div>
                      <div className="mt-3">
                        <div className="flex items-start justify-between gap-1.5">
                          <h2 className="break-words font-serif text-[15px] font-semibold leading-snug text-ink">
                            {col.name}
                          </h2>
                          <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-ink-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                        </div>
                        <p className="mt-1 line-clamp-1 font-serif text-[11px] text-ink-muted">
                          {boxWords.length > 0
                            ? boxWords
                                .slice(0, 3)
                                .map((w) => w.word)
                                .join(" · ")
                            : "目前沒有單字"}
                        </p>
                      </div>
                    </button>
                  );
                })}
                </div>
              )}

              {words.length === 0 && (
                <div className="retro-card mt-2 rounded-3xl p-6 text-center">
                  <p className="font-serif text-sm font-semibold text-ink">
                    還沒有收藏任何單字
                  </p>
                  <div className="mt-3 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={handleSeedStarterWords}
                      className="retro-pill inline-flex items-center justify-center gap-1.5 rounded-2xl bg-terracotta px-4 py-2.5 text-xs font-semibold text-paper-card"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      匯入 6 個示範單字並開始學習
                    </button>
                    <Link
                      href="/"
                      className="retro-pill inline-flex items-center justify-center rounded-2xl bg-paper-soft px-4 py-2.5 text-xs font-semibold text-ink"
                    >
                      去探索磁帶收藏單字 →
                    </Link>
                  </div>
                </div>
              )}
            </section>
          ) : filteredWords.length === 0 ? (
            <div className="retro-card rounded-3xl p-7 text-center">
              <BookmarkCheck className="mx-auto h-8 w-8 text-sage/70" />
              <h2 className="mt-3 font-serif text-base font-semibold text-ink">
                {activeCollection
                  ? `「${activeCollection.name}」目前還是空的`
                  : words.length === 0
                  ? "還沒有收藏任何單字"
                  : "找不到符合條件的單字"}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                在跟讀影片或報紙點擊單字時，可以直接選擇放入這個單字盒；或把其他單字盒的字移動進來。
              </p>
              {words.length === 0 && (
                <div className="mt-4 flex flex-col gap-2">
                  <button
                    type="button"
                    onClick={handleSeedStarterWords}
                    className="retro-pill inline-flex items-center justify-center gap-1.5 rounded-2xl bg-terracotta px-4 py-2.5 text-xs font-semibold text-paper-card"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    匯入 6 個精選示範單字並立即測驗
                  </button>
                  <Link
                    href="/"
                    className="retro-pill inline-flex items-center justify-center rounded-2xl bg-paper-soft px-4 py-2.5 text-xs font-semibold text-ink"
                  >
                    去探索磁帶收藏單字 →
                  </Link>
                </div>
              )}
            </div>
          ) : (
            <ul className="space-y-3">
              {filteredWords.map((item) => {
                const colId = item.collectionId ?? "";
                const col = colId ? collectionMap.get(colId) : undefined;
                return (
                  <li
                    key={item.id}
                    className={`retro-card rounded-2xl p-4 transition-opacity ${
                      item.mastered ? "opacity-75" : ""
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-baseline gap-2">
                          <h3 className="font-serif text-lg font-semibold text-ink">
                            {item.word}
                          </h3>
                          {item.ipa && (
                            <span className="font-mono text-xs text-ink-subtle">
                              {item.ipa}
                            </span>
                          )}
                          <span className="rounded-md bg-paper-soft px-1.5 py-0.5 font-mono text-[10px] text-ink-muted">
                            {item.pos}
                          </span>
                        </div>
                        {item.zh.includes("｜") ? (
                          <ul className="mt-1.5 space-y-0.5">
                            {item.zh
                              .split("｜")
                              .map((seg) => seg.trim())
                              .filter(Boolean)
                              .map((seg, si) => (
                                <li
                                  key={si}
                                  className={
                                    si === 0
                                      ? "text-sm font-medium text-ink"
                                      : "text-xs text-ink-muted"
                                  }
                                >
                                  {seg}
                                </li>
                              ))}
                          </ul>
                        ) : (
                          <p className="mt-1 text-sm text-ink">{item.zh}</p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => speakWord(item.word)}
                          className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-soft text-slate-retro transition-colors hover:bg-slate-retro hover:text-paper-card"
                          aria-label={`朗讀 ${item.word}`}
                        >
                          <Volume2 className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleMastered(item.id)}
                          className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                            item.mastered
                              ? "border-sage bg-sage text-paper-card"
                              : "border-paper-border bg-paper text-ink-muted hover:text-sage-dark"
                          }`}
                          aria-label={item.mastered ? "取消熟記" : "標記已熟記"}
                        >
                          <Check className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(item.id)}
                          className="flex h-8 w-8 items-center justify-center rounded-xl text-ink-subtle transition-colors hover:bg-terracotta-soft hover:text-terracotta"
                          aria-label="刪除單字"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Move Collection Selector Row */}
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <label className="inline-flex items-center gap-1.5">
                        <Folder className="h-3 w-3 text-ink-subtle" />
                        <select
                          aria-label={`切換 ${item.word} 所屬單字盒`}
                          value={col ? col.id : ""}
                          onChange={(e) => handleMoveWord(item.id, e.target.value)}
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium focus:outline-none ${
                            col ? TONE_PILL[col.tone] : "border-paper-border bg-paper-soft text-ink-muted"
                          }`}
                        >
                          {!col && <option value="">未分類（全部）</option>}
                          {collections.map((c) => (
                            <option key={c.id} value={c.id}>
                              {getCollectionEmoji(c)} {c.name}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {item.example &&
                      item.example.trim().toLowerCase() !==
                        item.contextSentence?.trim().toLowerCase() && (
                        <div className="mt-2.5 rounded-xl border border-paper-border/70 bg-paper/75 px-3 py-2">
                          <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                            例句
                          </p>
                          <p className="mt-0.5 text-xs italic leading-relaxed text-ink-muted">
                            “{item.example}”
                          </p>
                        </div>
                      )}

                    {item.contextSentence && (
                      <div className="mt-2.5 rounded-xl border border-paper-border/70 bg-paper px-3 py-2">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                          原句語境
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-ink-muted">
                          “{item.contextSentence}”
                        </p>
                        {item.lessonId && (
                          <Link
                            href={
                              item.lessonId.startsWith("bbc-")
                                ? `/news/${item.lessonId}`
                                : `/lesson/${item.lessonId}`
                            }
                            className="mt-1 inline-block text-[11px] font-medium text-sage-dark hover:underline"
                          >
                            {item.lessonId.startsWith("bbc-") ? "回到報紙" : "回到磁帶"}：
                            {item.lessonTitle || item.lessonId} →
                          </Link>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      <QuickAddWordModal
        open={quickAddOpen}
        collections={collections}
        defaultCollectionId={activeCollection ? activeCollection.id : collections[0]?.id ?? ""}
        existingWords={words}
        onClose={() => setQuickAddOpen(false)}
        onSaveWord={handleQuickSaveWord}
        onCreateCollection={handleQuickCreateCollection}
      />

      <AiPhraseAssistantModal
        open={aiAssistantOpen}
        collections={collections}
        defaultCollectionId={activeCollection ? activeCollection.id : collections[0]?.id ?? ""}
        existingWords={words}
        onClose={() => setAiAssistantOpen(false)}
        onSaveWord={handleQuickSaveWord}
        onCreateCollection={handleQuickCreateCollection}
      />

      <BottomNav savedCount={words.length} petAlert={petAlert} />
    </main>
  );
}
