"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookmarkPlus,
  Check,
  FolderPlus,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { speakNaturalEnglish } from "@/lib/speech";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import type { CollectionTone, SavedWord, VocabCollection } from "@/lib/types";

interface QuickAddWordModalProps {
  open: boolean;
  collections: VocabCollection[];
  defaultCollectionId: string;
  existingWords: SavedWord[];
  onClose: () => void;
  onSaveWord: (word: SavedWord) => Promise<void>;
  onCreateCollection: (name: string, tone: CollectionTone) => Promise<VocabCollection>;
}

interface DictLookupResponse {
  word?: string;
  ipa?: string;
  pos?: string;
  zh?: string;
  example?: string;
  online?: boolean;
}

const LAST_COLLECTION_KEY = "meowtape_last_collection_v1";

const POS_OPTIONS = ["word", "n.", "v.", "adj.", "adv.", "phrase"] as const;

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

function getEmoji(col: VocabCollection): string {
  if (col.emoji) return col.emoji;
  if (col.id === "default") return "📚";
  if (col.name.includes("口語")) return "💬";
  if (col.name.includes("新聞") || col.name.includes("BBC")) return "📰";
  return "📌";
}

export function QuickAddWordModal({
  open,
  collections,
  defaultCollectionId,
  existingWords,
  onClose,
  onSaveWord,
  onCreateCollection,
}: QuickAddWordModalProps) {
  const [wordInput, setWordInput] = useState("");
  const [ipa, setIpa] = useState("");
  const [pos, setPos] = useState("word");
  const [zhInput, setZhInput] = useState("");
  const [example, setExample] = useState("");
  const [contextNote, setContextNote] = useState("");
  const [pickedColId, setPickedColId] = useState<string>(defaultCollectionId);

  const [lookingUp, setLookingUp] = useState(false);
  const [lookupDoneFor, setLookupDoneFor] = useState("");
  const [lookupHint, setLookupHint] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState<string | null>(null);
  const [addedCount, setAddedCount] = useState(0);

  const [creatingCol, setCreatingCol] = useState(false);
  const [newColName, setNewColName] = useState("");

  const wordInputRef = useRef<HTMLInputElement | null>(null);
  const swipe = useSwipeToDismiss(open, onClose);

  useEffect(() => {
    if (!open) return;
    let fallbackId = collections[0]?.id ?? "";
    try {
      const last = window.localStorage.getItem(LAST_COLLECTION_KEY);
      if (last && collections.some((c) => c.id === last)) {
        fallbackId = last;
      }
    } catch {}
    const validDefault =
      defaultCollectionId &&
      collections.some((c) => c.id === defaultCollectionId)
        ? defaultCollectionId
        : fallbackId;
    setPickedColId(validDefault);
    setWordInput("");
    setIpa("");
    setPos("word");
    setZhInput("");
    setExample("");
    setContextNote("");
    setLookupDoneFor("");
    setLookupHint(null);
    setSavedToast(null);
    setAddedCount(0);
    setCreatingCol(false);
    setNewColName("");
    window.setTimeout(() => wordInputRef.current?.focus(), 60);
  }, [open, defaultCollectionId, collections]);

  if (!open) return null;

  const trimmedWord = wordInput.trim();
  const normalizedWord = trimmedWord.toLowerCase();
  const existingMatch = normalizedWord
    ? existingWords.find((w) => w.id.toLowerCase() === normalizedWord)
    : undefined;

  const runLookup = async (rawTerm: string): Promise<DictLookupResponse | null> => {
    const clean = rawTerm.trim();
    if (!clean) return null;
    setLookingUp(true);
    setLookupHint(null);
    try {
      const params = new URLSearchParams({ word: clean });
      if (contextNote.trim()) {
        params.set("context", contextNote.trim().slice(0, 260));
      }
      const res = await fetch(`/api/dictionary?${params.toString()}`);
      if (!res.ok) throw new Error("lookup failed");
      const data = (await res.json()) as DictLookupResponse;
      setLookupDoneFor(clean.toLowerCase());
      if (data.ipa) setIpa(data.ipa);
      if (data.pos) setPos(data.pos);
      if (data.zh && data.zh.trim()) {
        setZhInput(data.zh.trim());
      } else {
        setLookupHint("字典暫無釋義，你可以直接手動輸入中文解釋後收錄。");
      }
      if (data.example) setExample(data.example);
      return data;
    } catch {
      setLookupHint("目前離線或查無結果，可以直接手動填中文解釋收錄。");
      return null;
    } finally {
      setLookingUp(false);
    }
  };

  const handleLookupClick = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!trimmedWord) return;
    await runLookup(trimmedWord);
  };

  const handleSave = async () => {
    if (!trimmedWord || saving) return;
    setSaving(true);
    setSavedToast(null);
    try {
      let finalIpa = ipa.trim();
      let finalPos = pos;
      let finalZh = zhInput.trim();
      let finalExample = example.trim();

      // 1-tap magic: if the user typed a word and clicked Save directly without looking up first,
      // auto-lookup IPA + POS + zh-TW + example seamlessly before saving!
      if (!finalZh && lookupDoneFor !== normalizedWord) {
        const fetched = await runLookup(trimmedWord);
        if (fetched) {
          finalIpa = fetched.ipa?.trim() || finalIpa;
          finalPos = fetched.pos || finalPos;
          finalZh = fetched.zh?.trim() || finalZh;
          finalExample = fetched.example?.trim() || finalExample;
        }
      }

      if (!finalZh) {
        finalZh = "隨手收錄（待補解釋）";
      }

      const payload: SavedWord = {
        id: normalizedWord,
        word: trimmedWord,
        ipa: finalIpa || undefined,
        pos: finalPos || (trimmedWord.includes(" ") ? "phrase" : "word"),
        zh: finalZh,
        example: finalExample || undefined,
        contextSentence: contextNote.trim() || undefined,
        lessonId: "",
        lessonTitle: "隨手收錄",
        collectionId: pickedColId,
        savedAt: existingMatch ? existingMatch.savedAt : Date.now(),
        mastered: existingMatch ? existingMatch.mastered : false,
      };

      await onSaveWord(payload);

      const colName =
        collections.find((c) => c.id === pickedColId)?.name ?? "全部單字";
      setSavedToast(`已收錄「${payload.word}」到「${colName}」`);
      setAddedCount((c) => c + 1);

      // Reset form cleanly for fast back-to-back word capture while watching TV!
      setWordInput("");
      setIpa("");
      setPos("word");
      setZhInput("");
      setExample("");
      setContextNote("");
      setLookupDoneFor("");
      setLookupHint(null);
      window.setTimeout(() => wordInputRef.current?.focus(), 50);
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCol = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newColName.trim();
    if (!cleaned) return;
    const tone = NEW_TONES[collections.length % NEW_TONES.length];
    const created = await onCreateCollection(cleaned, tone);
    setPickedColId(created.id);
    try {
      window.localStorage.setItem(LAST_COLLECTION_KEY, created.id);
    } catch {}
    setNewColName("");
    setCreatingCol(false);
  };

  const selectedColName =
    collections.find((c) => c.id === pickedColId)?.name ?? "全部單字";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/30 backdrop-blur-[1.5px]"
      style={swipe.backdropStyle}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="隨手新增單字"
    >
      <div
        className="flex max-h-[88dvh] w-full max-w-md flex-col rounded-t-3xl border-x border-t border-paper-border bg-paper-card px-5 pt-3.5 pb-safe shadow-2xl"
        style={swipe.sheetStyle}
        onClick={(e) => e.stopPropagation()}
        {...swipe.sheetTouchProps}
      >
        {/* Swipe-down Handle & Header */}
        <div
          data-sheet-handle="true"
          className="-mx-5 -mt-3.5 shrink-0 cursor-grab touch-none px-5 pt-3 active:cursor-grabbing"
          {...swipe.handlePointerProps}
        >
          <div className="mx-auto mb-2.5 h-1.5 w-11 rounded-full bg-paper-border-strong/75" />

          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-widest text-sage-dark">
                <Sparkles className="h-3 w-3" />
                QUICK CAPTURE · 隨手記單字
              </p>
              <h2 className="mt-0.5 font-serif text-xl font-semibold text-ink">
                新增單字到卡片盒
              </h2>
            </div>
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

        {/* Scrollable Form Body */}
        <div
          ref={swipe.scrollRef}
          className="mt-3 flex-1 space-y-3 overflow-y-auto overscroll-contain pr-0.5"
        >
          {savedToast && (
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-sage/35 bg-sage-soft/75 px-3 py-2 text-xs font-medium text-sage-dark">
              <span className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 shrink-0" />
                {savedToast}
              </span>
              <span className="font-mono text-[10px] opacity-80">
                本次 +{addedCount}
              </span>
            </div>
          )}

          {/* Step 1: English Word + Auto Lookup */}
          <form onSubmit={handleLookupClick} className="space-y-1.5">
            <label
              htmlFor="quick-add-word-input"
              className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle"
            >
              英文單字或片語
            </label>
            <div className="flex gap-2">
              <input
                id="quick-add-word-input"
                ref={wordInputRef}
                type="text"
                value={wordInput}
                onChange={(e) => {
                  setWordInput(e.target.value);
                  setSavedToast(null);
                  if (e.target.value.trim().toLowerCase() !== lookupDoneFor) {
                    setLookupHint(null);
                  }
                }}
                placeholder="輸入英文（如：repercussion、call it a day）"
                className="min-w-0 flex-1 rounded-2xl border border-paper-border bg-paper px-3.5 py-2.5 font-serif text-base text-ink placeholder:font-sans placeholder:text-xs placeholder:text-ink-subtle focus:border-sage focus:outline-none"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
              />
              <button
                type="submit"
                disabled={!trimmedWord || lookingUp}
                className="retro-pill inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-slate-soft px-3.5 py-2.5 text-xs font-semibold text-slate-retro transition-colors hover:bg-slate-retro hover:text-paper-card disabled:opacity-45"
              >
                {lookingUp ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                查字典
              </button>
            </div>

            {existingMatch && (
              <p className="font-mono text-[11px] text-[#8B6824]">
                ★ 單字本已有「{existingMatch.word}」，收錄將會更新它的解釋與所屬卡片盒。
              </p>
            )}
          </form>

          {/* Auto-filled Phonetics + Quick Pronunciation + POS Selector */}
          {(ipa || lookupDoneFor || trimmedWord) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-paper-border/80 bg-paper px-3 py-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {POS_OPTIONS.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPos(p)}
                    className={`rounded-lg px-2 py-0.5 font-mono text-[10px] font-semibold transition-colors ${
                      pos === p
                        ? "bg-ochre-soft text-[#8B6824] ring-1 ring-ochre/40"
                        : "text-ink-subtle hover:text-ink"
                    }`}
                  >
                    {p === "word" ? "自動" : p}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                {ipa && (
                  <span className="font-mono text-[11px] text-ink-subtle">
                    {ipa}
                  </span>
                )}
                {trimmedWord && (
                  <button
                    type="button"
                    onClick={() => void speakNaturalEnglish(trimmedWord, { rate: 0.96 })}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-soft text-slate-retro"
                    aria-label={`試聽 ${trimmedWord}`}
                  >
                    <Volume2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Step 2: Chinese Meaning (auto-filled or custom editable) */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor="quick-add-zh-input"
                className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle"
              >
                中文解釋（查字典自動填入，也可手改）
              </label>
            </div>
            <textarea
              id="quick-add-zh-input"
              rows={2}
              value={zhInput}
              onChange={(e) => setZhInput(e.target.value)}
              placeholder="點「查字典」自動帶出完整釋義，或直接點下方收錄由系統自動查詢"
              className="w-full resize-none rounded-2xl border border-paper-border bg-paper px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-xs placeholder:text-ink-subtle focus:border-sage focus:outline-none"
            />
            {lookupHint && (
              <p className="text-[11px] text-terracotta-dark">{lookupHint}</p>
            )}
            {example && (
              <p className="rounded-xl border border-paper-border/70 bg-paper/70 px-3 py-1.5 text-[11px] italic text-ink-muted">
                字典例句：“{example}”
              </p>
            )}
          </div>

          {/* Step 3: Optional TV/Life Context Note */}
          <div className="space-y-1.5">
            <label
              htmlFor="quick-add-context-input"
              className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle"
            >
              看到的句子或筆記（選填）
            </label>
            <input
              id="quick-add-context-input"
              type="text"
              value={contextNote}
              onChange={(e) => setContextNote(e.target.value)}
              placeholder="例：看影集聽到的原句或印象筆記（可留空）"
              className="w-full rounded-2xl border border-paper-border bg-paper px-3.5 py-2 text-xs text-ink placeholder:text-ink-subtle focus:border-sage focus:outline-none"
            />
          </div>

          {/* Step 4: Target Card-Box Picker */}
          <div className="rounded-2xl border border-paper-border bg-paper px-3 py-2.5">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                放入卡片盒
              </span>
              <button
                type="button"
                onClick={() => setCreatingCol((v) => !v)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-terracotta-dark hover:underline"
              >
                <FolderPlus className="h-3 w-3" />
                {creatingCol ? "取消" : "+ 新建卡片盒"}
              </button>
            </div>

            {creatingCol && (
              <form onSubmit={handleCreateCol} className="mb-2 flex gap-1.5">
                <input
                  type="text"
                  autoFocus
                  value={newColName}
                  onChange={(e) => setNewColName(e.target.value)}
                  placeholder="輸入名稱（如：追劇生字、日常筆記）"
                  className="min-w-0 flex-1 rounded-xl border border-paper-border bg-paper-card px-3 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-sage focus:outline-none"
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

            <div className="flex flex-wrap gap-1.5">
              {collections.length === 0 ? (
                <span className="rounded-full border border-ink bg-ink px-3 py-1 text-xs font-medium text-paper-card">
                  全部單字
                </span>
              ) : (
                collections.map((col) => {
                  const active = pickedColId === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => {
                        setPickedColId(col.id);
                        try {
                          window.localStorage.setItem(LAST_COLLECTION_KEY, col.id);
                        } catch {}
                      }}
                      className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                        active
                          ? "border border-ink bg-ink text-paper-card"
                          : "border border-paper-border bg-paper-card text-ink-muted hover:text-ink"
                      }`}
                    >
                      <span aria-hidden="true">{getEmoji(col)}</span>
                      <span>{col.name}</span>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>

        {/* Sticky Bottom Actions */}
        <div className="shrink-0 pt-3 pb-2">
          <div className="flex gap-2">
            <button
              type="button"
              disabled={!trimmedWord || saving}
              onClick={() => void handleSave()}
              className="retro-pill flex flex-1 items-center justify-center gap-2 rounded-2xl bg-sage py-3 text-sm font-semibold text-paper-card transition-colors hover:bg-sage-dark disabled:opacity-45"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  自動查詢並收錄中...
                </>
              ) : (
                <>
                  <BookmarkPlus className="h-4 w-4" />
                  收錄至「{selectedColName}」
                </>
              )}
            </button>
            {addedCount > 0 && (
              <button
                type="button"
                onClick={onClose}
                className="retro-pill shrink-0 rounded-2xl bg-paper-soft px-4 py-3 text-xs font-semibold text-ink"
              >
                完成
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
