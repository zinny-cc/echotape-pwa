"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookmarkPlus,
  Check,
  ExternalLink,
  FolderPlus,
  KeyRound,
  Loader2,
  MessageSquare,
  Plus,
  Search,
  Send,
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
  meanings?: Array<{
    example?: string;
    senses?: Array<{ example?: string }>;
  }>;
  online?: boolean;
}

interface AiExtractedCard {
  word: string;
  ipa?: string;
  pos: string;
  zh: string;
  exampleEn: string;
  exampleZh: string;
}

interface AiExplainResult {
  nuanceTag: string;
  explanationZh: string;
  card: AiExtractedCard;
}

interface AiChatMessage {
  role: "user" | "assistant";
  text: string;
}

const LAST_COLLECTION_KEY = "meowtape_last_collection_v1";
const GEMINI_KEY_STORAGE = "echotape_gemini_key";

const POS_OPTIONS = [
  "word",
  "phrase",
  "phr. v.",
  "idiom",
  "n.",
  "v.",
  "adj.",
  "adv.",
] as const;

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

  // AI Phrase Tutor state
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<AiExplainResult | null>(null);
  const [aiChat, setAiChat] = useState<AiChatMessage[]>([]);
  const [followUpInput, setFollowUpInput] = useState("");
  const [followUpLoading, setFollowUpLoading] = useState(false);
  const [showKeyPrompt, setShowKeyPrompt] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState("");
  const [hasLocalKey, setHasLocalKey] = useState(false);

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
      const savedKey = window.localStorage.getItem(GEMINI_KEY_STORAGE) ?? "";
      setApiKeyDraft(savedKey);
      setHasLocalKey(Boolean(savedKey.trim()));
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
    setAiLoading(false);
    setAiError(null);
    setAiResult(null);
    setAiChat([]);
    setFollowUpInput("");
    setFollowUpLoading(false);
    setShowKeyPrompt(false);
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

  const getStoredApiKey = (): string => {
    try {
      return (window.localStorage.getItem(GEMINI_KEY_STORAGE) ?? "").trim();
    } catch {
      return "";
    }
  };

  const runLookup = async (rawTerm: string): Promise<DictLookupResponse | null> => {
    const clean = rawTerm.trim();
    if (!clean) return null;
    setLookingUp(true);
    setLookupHint(null);
    setAiError(null);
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
        setLookupHint("字典查不到這個片語，試試右邊的「✨ AI 片語解析」！");
      }
      const dictExample =
        data.example?.trim() ||
        data.meanings?.find((m) => m.example?.trim())?.example?.trim() ||
        data.meanings
          ?.flatMap((m) => m.senses ?? [])
          .find((s) => s.example?.trim())
          ?.example?.trim() ||
        "";
      if (dictExample) setExample(dictExample);
      return data;
    } catch {
      setLookupHint("目前離線或查無結果，可改用「✨ AI 片語解析」或直接手填釋義。");
      return null;
    } finally {
      setLookingUp(false);
    }
  };

  const runAiExplain = async (overrideKey?: string) => {
    const clean = wordInput.trim();
    if (!clean || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    setLookupHint(null);
    setSavedToast(null);

    const apiKey = (overrideKey ?? getStoredApiKey()).trim();

    try {
      const res = await fetch("/api/ai-explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          term: clean,
          context: contextNote.trim(),
          apiKey,
        }),
      });
      const data = (await res.json()) as Partial<AiExplainResult> & {
        needsApiKey?: boolean;
        invalidKey?: boolean;
        error?: string;
      };

      if (data.needsApiKey) {
        setShowKeyPrompt(true);
        setAiError(null);
        return;
      }

      if (!res.ok || data.error || !data.card) {
        setAiError(data.error || "AI 解析失敗，請稍後再試。");
        if (data.invalidKey) setShowKeyPrompt(true);
        return;
      }

      const result: AiExplainResult = {
        nuanceTag: data.nuanceTag || "影集口語",
        explanationZh: data.explanationZh || "",
        card: data.card,
      };
      setAiResult(result);
      setAiChat([]);
      setFollowUpInput("");
      setShowKeyPrompt(false);
      setLookupDoneFor(clean.toLowerCase());

      // Auto-populate structured card fields (POS, IPA, zh, example)
      if (result.card.pos) setPos(result.card.pos);
      if (result.card.ipa) setIpa(result.card.ipa);
      if (result.card.zh) setZhInput(result.card.zh);
      if (result.card.exampleEn) {
        setExample(
          result.card.exampleZh
            ? `${result.card.exampleEn}（${result.card.exampleZh}）`
            : result.card.exampleEn
        );
      }
    } catch {
      setAiError("網路連線異常，無法聯絡 AI 老師，請稍後再試。");
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveApiKeyAndRun = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = apiKeyDraft.trim();
    if (!cleaned) return;
    try {
      window.localStorage.setItem(GEMINI_KEY_STORAGE, cleaned);
    } catch {}
    setHasLocalKey(true);
    setShowKeyPrompt(false);
    if (wordInput.trim()) {
      await runAiExplain(cleaned);
    }
  };

  const handleSendFollowUp = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = followUpInput.trim();
    if (!q || followUpLoading || !trimmedWord) return;

    const historyForApi: AiChatMessage[] = [
      ...(aiResult
        ? [{ role: "assistant" as const, text: aiResult.explanationZh }]
        : []),
      ...aiChat,
    ];

    setAiChat((prev) => [...prev, { role: "user", text: q }]);
    setFollowUpInput("");
    setFollowUpLoading(true);
    setAiError(null);

    try {
      const res = await fetch("/api/ai-explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          term: trimmedWord,
          context: contextNote.trim(),
          followUp: q,
          history: historyForApi,
          apiKey: getStoredApiKey(),
        }),
      });
      const data = (await res.json()) as {
        replyZh?: string;
        error?: string;
        needsApiKey?: boolean;
        invalidKey?: boolean;
      };
      if (data.needsApiKey) {
        setShowKeyPrompt(true);
        return;
      }
      if (!res.ok || data.error) {
        setAiError(data.error || "AI 追問失敗，請稍後再試。");
        if (data.invalidKey) setShowKeyPrompt(true);
        return;
      }
      if (data.replyZh) {
        setAiChat((prev) => [...prev, { role: "assistant", text: data.replyZh! }]);
      }
    } catch {
      setAiError("網路連線異常，請稍後再試。");
    } finally {
      setFollowUpLoading(false);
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
          const fetchedEx =
            fetched.example?.trim() ||
            fetched.meanings?.find((m) => m.example?.trim())?.example?.trim() ||
            fetched.meanings
              ?.flatMap((m) => m.senses ?? [])
              .find((s) => s.example?.trim())
              ?.example?.trim() ||
            "";
          finalIpa = fetched.ipa?.trim() || finalIpa;
          finalPos = fetched.pos || finalPos;
          finalZh = fetched.zh?.trim() || finalZh;
          finalExample = finalExample || fetchedEx;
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
        lessonTitle: aiResult ? "AI 片語筆記" : "隨手收錄",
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
      setAiResult(null);
      setAiChat([]);
      setAiError(null);
      setFollowUpInput("");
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

  const canonicalDiffers =
    aiResult &&
    aiResult.card.word &&
    aiResult.card.word.trim().toLowerCase() !== trimmedWord.toLowerCase();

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
        className="flex max-h-[90dvh] w-full max-w-md flex-col rounded-t-3xl border-x border-t border-paper-border bg-paper-card px-5 pt-3.5 pb-safe shadow-2xl"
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
                QUICK CAPTURE · AI 片語解析
              </p>
              <h2 className="mt-0.5 font-serif text-xl font-semibold text-ink">
                新增單字或影集片語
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

          {/* Step 1: English Word/Phrase + Optional TV Line + Lookup / AI Explain */}
          <form onSubmit={handleLookupClick} className="space-y-2">
            <div>
              <label
                htmlFor="quick-add-word-input"
                className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle"
              >
                英文單字或影集片語
              </label>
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
                    setAiError(null);
                  }
                }}
                placeholder="例：cut me some slack、pull a fast one、repercussion"
                className="w-full rounded-2xl border border-paper-border bg-paper px-3.5 py-2.5 font-serif text-base text-ink placeholder:font-sans placeholder:text-xs placeholder:text-ink-subtle focus:border-sage focus:outline-none"
                autoComplete="off"
                autoCorrect="off"
                spellCheck={false}
              />
            </div>

            <input
              id="quick-add-context-input"
              type="text"
              value={contextNote}
              onChange={(e) => setContextNote(e.target.value)}
              placeholder="選填：貼上劇中完整台詞或情境，AI 解析會更精準"
              className="w-full rounded-xl border border-paper-border/80 bg-paper px-3 py-2 text-xs text-ink placeholder:text-ink-subtle focus:border-sage focus:outline-none"
            />

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={!trimmedWord || aiLoading}
                onClick={() => void runAiExplain()}
                className="retro-pill inline-flex items-center justify-center gap-1.5 rounded-2xl border-terracotta/35 bg-terracotta-soft px-3 py-2.5 text-xs font-semibold text-terracotta-dark transition-colors hover:bg-terracotta hover:text-paper-card disabled:opacity-45"
              >
                {aiLoading ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {aiLoading ? "AI 解析中..." : "AI 片語解析"}
              </button>

              <button
                type="submit"
                disabled={!trimmedWord || lookingUp}
                className="retro-pill inline-flex items-center justify-center gap-1.5 rounded-2xl bg-slate-soft px-3 py-2.5 text-xs font-semibold text-slate-retro transition-colors hover:bg-slate-retro hover:text-paper-card disabled:opacity-45"
              >
                {lookingUp ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Search className="h-3.5 w-3.5" />
                )}
                一般查字典
              </button>
            </div>

            {existingMatch && (
              <p className="font-mono text-[11px] text-[#8B6824]">
                ★ 單字本已有「{existingMatch.word}」，收錄將會更新它的解釋與所屬卡片盒。
              </p>
            )}
          </form>

          {/* Inline Gemini API Key Setup Card (shown only if no key is configured or user taps key icon) */}
          {showKeyPrompt && (
            <form
              onSubmit={handleSaveApiKeyAndRun}
              className="space-y-2 rounded-2xl border border-ochre/40 bg-ochre-soft/65 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A5B1D]">
                  <KeyRound className="h-3.5 w-3.5 text-ochre" />
                  貼上 Gemini API Key 開啟 AI 片語老師
                </span>
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-0.5 font-mono text-[10px] font-semibold text-terracotta-dark underline"
                >
                  免費申請
                  <ExternalLink className="h-2.5 w-2.5" />
                </a>
              </div>
              <p className="text-[11px] leading-relaxed text-[#7A5B1D]/90">
                金鑰只會保存在你的本機瀏覽器中（與首頁 AI 發音評分共用）。
              </p>
              <div className="flex gap-1.5">
                <input
                  type="password"
                  value={apiKeyDraft}
                  onChange={(e) => setApiKeyDraft(e.target.value)}
                  placeholder="貼上 AIzaSy... 開頭的金鑰"
                  className="min-w-0 flex-1 rounded-xl border border-paper-border bg-paper-card px-3 py-1.5 font-mono text-xs text-ink focus:border-sage focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!apiKeyDraft.trim()}
                  className="retro-pill shrink-0 rounded-xl bg-sage px-3 py-1.5 text-xs font-semibold text-paper-card disabled:opacity-45"
                >
                  儲存並解析
                </button>
              </div>
            </form>
          )}

          {aiError && (
            <div className="flex items-start justify-between gap-2 rounded-2xl border border-terracotta/35 bg-terracotta-soft/75 px-3.5 py-2.5 text-xs text-terracotta-dark">
              <span className="leading-relaxed">{aiError}</span>
              <button
                type="button"
                onClick={() => setShowKeyPrompt((v) => !v)}
                className="shrink-0 rounded-lg border border-terracotta/30 bg-paper-card/85 px-2 py-0.5 font-mono text-[10px] font-semibold text-terracotta-dark hover:bg-paper-card"
              >
                更換 Key
              </button>
            </div>
          )}

          {/* Inline AI Phrase Tutor Window */}
          {aiResult && (
            <div className="space-y-2.5 rounded-2xl border border-ochre/35 bg-[#FBF7EE] p-3.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-terracotta" />
                  <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-ink">
                    AI 影集口語老師
                  </span>
                  <span className="truncate rounded-full border border-ochre/35 bg-ochre-soft px-2 py-0.5 text-[10px] font-semibold text-[#8B6824]">
                    {aiResult.nuanceTag}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setShowKeyPrompt((v) => !v)}
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border text-[10px] ${
                    hasLocalKey
                      ? "border-sage/30 bg-sage-soft/70 text-sage-dark"
                      : "border-paper-border bg-paper-card text-ink-subtle"
                  }`}
                  title="更改本機 Gemini API Key"
                  aria-label="更改本機 Gemini API Key"
                >
                  <KeyRound className="h-3 w-3" />
                </button>
              </div>

              <p className="text-xs leading-relaxed text-ink">
                {aiResult.explanationZh}
              </p>

              {aiResult.card.exampleEn && (
                <div className="rounded-xl border border-paper-border/80 bg-paper-card px-3 py-2">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-serif text-xs italic leading-relaxed text-ink">
                      “{aiResult.card.exampleEn}”
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        void speakNaturalEnglish(aiResult.card.exampleEn, {
                          rate: 0.94,
                        })
                      }
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-slate-soft text-slate-retro"
                      aria-label="朗讀 AI 例句"
                    >
                      <Volume2 className="h-3 w-3" />
                    </button>
                  </div>
                  {aiResult.card.exampleZh && (
                    <p className="mt-1 text-[11px] text-ink-muted">
                      {aiResult.card.exampleZh}
                    </p>
                  )}
                </div>
              )}

              {/* Auto-extracted badge + optional canonical phrase chip */}
              <div className="flex flex-wrap items-center justify-between gap-1.5 border-t border-ochre/20 pt-2">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-sage-dark">
                  <Check className="h-3 w-3" />
                  已自動擷取詞性、意思與例句至下方卡片
                </span>
                {canonicalDiffers && (
                  <button
                    type="button"
                    onClick={() => setWordInput(aiResult.card.word)}
                    className="rounded-full border border-sage/35 bg-sage-soft px-2 py-0.5 text-[10px] font-semibold text-sage-dark hover:bg-sage hover:text-paper-card"
                  >
                    改用原型「{aiResult.card.word}」
                  </button>
                )}
              </div>

              {/* Follow-up Chat Thread */}
              {aiChat.length > 0 && (
                <div className="space-y-1.5 border-t border-ochre/20 pt-2">
                  {aiChat.map((msg, i) => (
                    <div
                      key={i}
                      className={`rounded-xl px-2.5 py-1.5 text-[11px] leading-relaxed ${
                        msg.role === "user"
                          ? "ml-6 bg-paper-soft font-medium text-ink"
                          : "mr-3 border border-paper-border/70 bg-paper-card text-ink"
                      }`}
                    >
                      {msg.text}
                    </div>
                  ))}
                </div>
              )}

              {/* Follow-up Input */}
              <form onSubmit={handleSendFollowUp} className="flex gap-1.5 pt-0.5">
                <div className="relative min-w-0 flex-1">
                  <MessageSquare className="pointer-events-none absolute top-1/2 left-2.5 h-3 w-3 -translate-y-1/2 text-ink-subtle" />
                  <input
                    type="text"
                    value={followUpInput}
                    onChange={(e) => setFollowUpInput(e.target.value)}
                    placeholder="繼續追問（例：對主管說禮貌嗎？有類似片語嗎？）"
                    className="w-full rounded-xl border border-paper-border bg-paper-card py-1.5 pr-2.5 pl-7 text-[11px] text-ink placeholder:text-ink-subtle focus:border-sage focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!followUpInput.trim() || followUpLoading}
                  className="retro-pill flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-ink text-paper-card disabled:opacity-40"
                  aria-label="送出追問"
                >
                  {followUpLoading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                </button>
              </form>
            </div>
          )}

          {/* Auto-filled Phonetics + Quick Pronunciation + POS Selector */}
          {(ipa || lookupDoneFor || trimmedWord) && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-paper-border/80 bg-paper px-3 py-2">
              <div className="flex flex-wrap items-center gap-1">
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

          {/* Step 2: Chinese Meaning (auto-filled by AI or dictionary, editable) */}
          <div className="space-y-1.5">
            <label
              htmlFor="quick-add-zh-input"
              className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle"
            >
              單字卡中文意思（AI／字典自動填入，也可手改）
            </label>
            <textarea
              id="quick-add-zh-input"
              rows={2}
              value={zhInput}
              onChange={(e) => setZhInput(e.target.value)}
              placeholder="點上方「AI 片語解析」或「一般查字典」自動填入，也可手動修改"
              className="w-full resize-none rounded-2xl border border-paper-border bg-paper px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-xs placeholder:text-ink-subtle focus:border-sage focus:outline-none"
            />
            {lookupHint && (
              <p className="text-[11px] text-terracotta-dark">{lookupHint}</p>
            )}
          </div>

          {/* Step 3: Always-Visible Editable Example Sentence */}
          <div className="space-y-1.5">
            <label
              htmlFor="quick-add-example-input"
              className="block font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle"
            >
              例句（字典／AI 自動帶入，也可自己輸入）
            </label>
            <textarea
              id="quick-add-example-input"
              rows={2}
              value={example}
              onChange={(e) => setExample(e.target.value)}
              placeholder="查字典或 AI 解析會自動帶入例句，也可以直接輸入自己的例句（選填）"
              className="w-full resize-none rounded-2xl border border-paper-border bg-paper px-3.5 py-2 text-xs leading-relaxed text-ink placeholder:text-ink-subtle focus:border-sage focus:outline-none"
            />
          </div>

          {/* Step 4: Compact Dropdown Card-Box Picker */}
          <div className="rounded-2xl border border-paper-border bg-paper px-3 py-2">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <label
                  htmlFor="quick-add-collection-select"
                  className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle"
                >
                  放入卡片盒
                </label>
                {collections.length === 0 ? (
                  <span className="truncate text-xs font-semibold text-ink">
                    全部單字
                  </span>
                ) : (
                  <select
                    id="quick-add-collection-select"
                    value={pickedColId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setPickedColId(nextId);
                      try {
                        window.localStorage.setItem(LAST_COLLECTION_KEY, nextId);
                      } catch {}
                    }}
                    className="min-w-0 flex-1 truncate rounded-xl border border-paper-border bg-paper-card px-2.5 py-1.5 text-xs font-semibold text-ink focus:border-sage focus:outline-none"
                  >
                    {collections.map((col) => (
                      <option key={col.id} value={col.id}>
                        {getEmoji(col)} {col.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <button
                type="button"
                onClick={() => setCreatingCol((v) => !v)}
                className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-terracotta-dark hover:underline"
              >
                <FolderPlus className="h-3 w-3" />
                {creatingCol ? "取消" : "+ 新建"}
              </button>
            </div>

            {creatingCol && (
              <form onSubmit={handleCreateCol} className="mt-2 flex gap-1.5">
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
