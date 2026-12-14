"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookmarkCheck,
  BookmarkPlus,
  ExternalLink,
  FolderPlus,
  KeyRound,
  Loader2,
  Pencil,
  Plus,
  RotateCcw,
  Send,
  Sparkles,
  Volume2,
  X,
} from "lucide-react";
import { speakNaturalEnglish } from "@/lib/speech";
import { useSwipeToDismiss } from "@/lib/useSwipeToDismiss";
import type { CollectionTone, SavedWord, VocabCollection } from "@/lib/types";

interface AiPhraseAssistantModalProps {
  open: boolean;
  collections: VocabCollection[];
  defaultCollectionId: string;
  existingWords: SavedWord[];
  onClose: () => void;
  onSaveWord: (word: SavedWord) => Promise<void>;
  onCreateCollection: (
    name: string,
    tone: CollectionTone
  ) => Promise<VocabCollection>;
}

interface AiExtractedCard {
  word: string;
  ipa?: string;
  pos: string;
  zh: string;
  exampleEn: string;
  exampleZh: string;
}

interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  nuanceTag?: string;
  card?: AiExtractedCard | null;
  savedToColName?: string;
  error?: boolean;
}

const LAST_COLLECTION_KEY = "meowtape_last_collection_v1";
const GEMINI_KEY_STORAGE = "echotape_gemini_key";

const STARTER_PROMPTS = [
  "cut me some slack",
  "pull a fast one",
  "read the room",
  "barking up the wrong tree",
];

const NEW_TONES: CollectionTone[] = [
  "terracotta",
  "ochre",
  "sage",
  "slate",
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

export function AiPhraseAssistantModal({
  open,
  collections,
  defaultCollectionId,
  existingWords,
  onClose,
  onSaveWord,
  onCreateCollection,
}: AiPhraseAssistantModalProps) {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);

  // Target collection for 1-tap saving embedded cards
  const [targetColId, setTargetColId] = useState<string>(defaultCollectionId);
  const [creatingCol, setCreatingCol] = useState(false);
  const [newColName, setNewColName] = useState("");

  // Optional inline editing for an extracted card inside a specific AI bubble
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [savingMsgId, setSavingMsgId] = useState<string | null>(null);

  // Gemini API Key inline config
  const [showKeyCard, setShowKeyCard] = useState(false);
  const [apiKeyDraft, setApiKeyDraft] = useState("");
  const [hasLocalKey, setHasLocalKey] = useState(false);
  const [pendingPrompt, setPendingPrompt] = useState<string | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const chatEndRef = useRef<HTMLDivElement | null>(null);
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
    setTargetColId(validDefault);
    setCreatingCol(false);
    setNewColName("");
    window.setTimeout(() => inputRef.current?.focus(), 80);
  }, [open, defaultCollectionId, collections]);

  useEffect(() => {
    if (!open) return;
    chatEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, sending, open]);

  if (!open) return null;

  const getStoredApiKey = (): string => {
    try {
      return (window.localStorage.getItem(GEMINI_KEY_STORAGE) ?? "").trim();
    } catch {
      return "";
    }
  };

  const handleSelectTargetCol = (colId: string) => {
    setTargetColId(colId);
    try {
      window.localStorage.setItem(LAST_COLLECTION_KEY, colId);
    } catch {}
  };

  const handleCreateCol = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newColName.trim();
    if (!cleaned) return;
    const tone = NEW_TONES[collections.length % NEW_TONES.length];
    const created = await onCreateCollection(cleaned, tone);
    handleSelectTargetCol(created.id);
    setNewColName("");
    setCreatingCol(false);
  };

  const sendMessage = async (rawText: string, overrideKey?: string) => {
    const text = rawText.trim();
    if (!text || sending) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text,
    };

    const historyForApi = messages
      .filter((m) => !m.error)
      .slice(-8)
      .map((m) => ({ role: m.role, text: m.text }));

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setSending(true);
    setPendingPrompt(null);

    try {
      const res = await fetch("/api/ai-explain", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "chat",
          message: text,
          history: historyForApi,
          apiKey: (overrideKey ?? getStoredApiKey()).trim(),
        }),
      });
      const data = (await res.json()) as {
        replyZh?: string;
        nuanceTag?: string;
        card?: AiExtractedCard | null;
        needsApiKey?: boolean;
        invalidKey?: boolean;
        error?: string;
      };

      if (data.needsApiKey) {
        setShowKeyCard(true);
        setPendingPrompt(text);
        // Remove the unsent user bubble so retrying won't duplicate it
        setMessages((prev) => prev.filter((m) => m.id !== userMsg.id));
        setInput(text);
        return;
      }

      if (!res.ok || data.error) {
        if (data.invalidKey) setShowKeyCard(true);
        setMessages((prev) => [
          ...prev,
          {
            id: `e-${Date.now()}`,
            role: "assistant",
            text: data.error || "AI 暫時無法回應，請稍後再試。",
            error: true,
          },
        ]);
        return;
      }

      const aiMsg: AssistantMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        text: data.replyZh || "我幫你整理好了重點！",
        nuanceTag: data.nuanceTag || undefined,
        card: data.card ?? null,
      };
      setMessages((prev) => [...prev, aiMsg]);
      setShowKeyCard(false);
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          text: "網路連線異常，暫時無法聯絡 AI 助手。",
          error: true,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleSaveApiKey = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = apiKeyDraft.trim();
    if (!cleaned) return;
    try {
      window.localStorage.setItem(GEMINI_KEY_STORAGE, cleaned);
    } catch {}
    setHasLocalKey(true);
    setShowKeyCard(false);
    const toSend = pendingPrompt || input.trim();
    if (toSend) {
      await sendMessage(toSend, cleaned);
    }
  };

  const updateCardField = (
    msgId: string,
    field: keyof AiExtractedCard,
    val: string
  ) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.id === msgId && m.card
          ? {
              ...m,
              savedToColName: undefined,
              card: { ...m.card, [field]: val },
            }
          : m
      )
    );
  };

  const handleSaveCard = async (msg: AssistantMessage) => {
    if (!msg.card || savingMsgId) return;
    const cleanWord = msg.card.word.trim();
    if (!cleanWord) return;

    setSavingMsgId(msg.id);
    try {
      const existing = existingWords.find(
        (w) => w.id.toLowerCase() === cleanWord.toLowerCase()
      );
      const formattedExample = msg.card.exampleEn
        ? msg.card.exampleZh
          ? `${msg.card.exampleEn}（${msg.card.exampleZh}）`
          : msg.card.exampleEn
        : undefined;

      const payload: SavedWord = {
        id: cleanWord.toLowerCase(),
        word: cleanWord,
        ipa: msg.card.ipa?.trim() || undefined,
        pos: msg.card.pos || (cleanWord.includes(" ") ? "phrase" : "word"),
        zh: msg.card.zh.trim() || "AI 片語收藏",
        example: formattedExample,
        contextSentence: msg.text.slice(0, 180) || undefined,
        lessonId: "",
        lessonTitle: "AI 片語助手",
        collectionId: targetColId,
        savedAt: existing ? existing.savedAt : Date.now(),
        mastered: existing ? existing.mastered : false,
      };

      await onSaveWord(payload);
      const colName =
        collections.find((c) => c.id === targetColId)?.name ?? "全部單字";
      setMessages((prev) =>
        prev.map((m) =>
          m.id === msg.id ? { ...m, savedToColName: colName } : m
        )
      );
      setEditingMsgId(null);
    } finally {
      setSavingMsgId(null);
    }
  };

  const targetColName =
    collections.find((c) => c.id === targetColId)?.name ?? "全部單字";

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/35 backdrop-blur-[2px] sm:items-center sm:p-4"
      style={swipe.backdropStyle}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="AI 片語助手"
    >
      <div
        className="flex h-[88dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-paper-border bg-paper-card shadow-2xl sm:h-[80dvh] sm:rounded-3xl"
        style={swipe.sheetStyle}
        onClick={(e) => e.stopPropagation()}
        {...swipe.sheetTouchProps}
      >
        {/* Top Handle + Header */}
        <div
          data-sheet-handle="true"
          className="shrink-0 cursor-grab touch-none border-b border-paper-border bg-paper-card px-5 pt-2.5 pb-3 active:cursor-grabbing"
          {...swipe.handlePointerProps}
        >
          <div className="mx-auto mb-2.5 h-1.5 w-11 rounded-full bg-paper-border-strong/75 sm:hidden" />

          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="inline-flex items-center gap-1 whitespace-nowrap font-mono text-[10px] font-semibold uppercase tracking-widest text-terracotta">
                <Sparkles className="h-3 w-3 shrink-0" />
                AI PHRASE STUDIO
              </p>
              <h2 className="mt-0.5 font-serif text-lg font-semibold text-ink">
                AI 片語助手
              </h2>
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setMessages([]);
                    setEditingMsgId(null);
                  }}
                  className="inline-flex h-8 shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-paper-border bg-paper-soft px-2.5 text-[11px] font-medium text-ink-muted hover:text-ink"
                  title="開新對話"
                >
                  <RotateCcw className="h-3 w-3 shrink-0" />
                  新對話
                </button>
              )}
              <button
                type="button"
                onClick={() => setShowKeyCard((v) => !v)}
                className={`flex h-8 w-8 items-center justify-center rounded-xl border transition-colors ${
                  hasLocalKey
                    ? "border-sage/35 bg-sage-soft text-sage-dark"
                    : "border-paper-border bg-paper-soft text-ink-muted hover:text-ink"
                }`}
                title="設定 Gemini API Key"
                aria-label="設定 Gemini API Key"
              >
                <KeyRound className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-xl bg-paper-soft text-ink-muted hover:text-ink"
                aria-label="關閉視窗"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Compact Default Save-Target Bar */}
          <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-paper-border/80 bg-paper px-2.5 py-1.5">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="shrink-0 font-mono text-[10px] font-semibold text-ink-subtle">
                收錄至：
              </span>
              {collections.length > 0 ? (
                <select
                  value={targetColId}
                  onChange={(e) => handleSelectTargetCol(e.target.value)}
                  aria-label="選擇收錄的單字集合"
                  className="min-w-0 max-w-[165px] truncate rounded-lg border border-paper-border bg-paper-card px-2 py-0.5 text-xs font-semibold text-ink focus:border-sage focus:outline-none"
                >
                  {collections.map((c) => (
                    <option key={c.id} value={c.id}>
                      {getEmoji(c)} {c.name}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-xs font-semibold text-ink">全部單字</span>
              )}
            </div>
            <button
              type="button"
              onClick={() => setCreatingCol((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-terracotta-dark hover:underline"
            >
              <FolderPlus className="h-3 w-3" />
              {creatingCol ? "取消" : "+ 新集合"}
            </button>
          </div>

          {creatingCol && (
            <form onSubmit={handleCreateCol} className="mt-2 flex gap-1.5">
              <input
                type="text"
                autoFocus
                value={newColName}
                onChange={(e) => setNewColName(e.target.value)}
                placeholder="輸入新卡片盒名稱（如：追劇片語）"
                className="min-w-0 flex-1 rounded-xl border border-paper-border bg-paper px-3 py-1.5 text-xs text-ink placeholder:text-ink-subtle focus:border-sage focus:outline-none"
              />
              <button
                type="submit"
                disabled={!newColName.trim()}
                className="retro-pill inline-flex items-center gap-0.5 rounded-xl bg-terracotta px-3 py-1.5 text-xs font-semibold text-paper-card disabled:opacity-45"
              >
                <Plus className="h-3 w-3" />
                建立
              </button>
            </form>
          )}
        </div>

        {/* Scrollable Chat Stream */}
        <div
          ref={swipe.scrollRef}
          className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-paper/55 px-4 py-4"
        >
          {/* Optional Inline API Key Card */}
          {showKeyCard && (
            <form
              onSubmit={handleSaveApiKey}
              className="space-y-2 rounded-2xl border border-ochre/40 bg-ochre-soft/70 p-3.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#7A5B1D]">
                  <KeyRound className="h-3.5 w-3.5 text-ochre" />
                  貼上 Gemini API Key 開啟 AI 助手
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
                僅保存在本機瀏覽器（與首頁 AI 發音評分共用）。
              </p>
              <div className="flex gap-1.5">
                <input
                  type="password"
                  value={apiKeyDraft}
                  onChange={(e) => setApiKeyDraft(e.target.value)}
                  placeholder="AIzaSy..."
                  className="min-w-0 flex-1 rounded-xl border border-paper-border bg-paper-card px-3 py-1.5 font-mono text-xs text-ink focus:border-sage focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!apiKeyDraft.trim()}
                  className="retro-pill shrink-0 rounded-xl bg-sage px-3 py-1.5 text-xs font-semibold text-paper-card disabled:opacity-45"
                >
                  儲存
                </button>
              </div>
            </form>
          )}

          {/* Welcome Empty State */}
          {messages.length === 0 && (
            <div className="space-y-3.5 pt-2">
              <div className="retro-card rounded-3xl p-4">
                <div className="flex items-center gap-2">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-2xl border border-ochre/35 bg-ochre-soft text-[#8B6824]">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="font-serif text-sm font-semibold text-ink">
                      看到字典查不到的影集片語？直接問我！
                    </p>
                    <p className="text-[11px] text-ink-muted">
                      我會解釋語氣與情境，並自動幫你擷取詞性、意思、例句一鍵建卡。
                    </p>
                  </div>
                </div>

                <div className="mt-3.5">
                  <p className="mb-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                    點一個試試看
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {STARTER_PROMPTS.map((phrase) => (
                      <button
                        key={phrase}
                        type="button"
                        disabled={sending}
                        onClick={() => void sendMessage(phrase)}
                        className="rounded-full border border-paper-border bg-paper px-3 py-1.5 font-serif text-xs font-medium text-ink transition-colors hover:border-terracotta/50 hover:bg-terracotta-soft/50"
                      >
                        “{phrase}”
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Messages */}
          {messages.map((msg) => {
            if (msg.role === "user") {
              return (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[84%] rounded-2xl rounded-br-md bg-ink px-3.5 py-2.5 text-xs leading-relaxed text-paper-card shadow-sm">
                    {msg.text}
                  </div>
                </div>
              );
            }

            const isEditing = editingMsgId === msg.id;
            const isSaving = savingMsgId === msg.id;

            return (
              <div key={msg.id} className="flex justify-start">
                <div
                  className={`w-full max-w-[94%] space-y-2.5 rounded-2xl rounded-bl-md border p-3.5 shadow-sm ${
                    msg.error
                      ? "border-terracotta/35 bg-terracotta-soft/70 text-terracotta-dark"
                      : "border-paper-border bg-paper-card text-ink"
                  }`}
                >
                  {msg.nuanceTag && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-ochre/35 bg-ochre-soft px-2.5 py-0.5 text-[10px] font-semibold text-[#8B6824]">
                      <Sparkles className="h-2.5 w-2.5" />
                      {msg.nuanceTag}
                    </span>
                  )}

                  <p className="whitespace-pre-line text-xs leading-relaxed">
                    {msg.text}
                  </p>

                  {msg.error && (
                    <button
                      type="button"
                      onClick={() => setShowKeyCard(true)}
                      className="rounded-lg border border-terracotta/30 bg-paper-card px-2.5 py-1 font-mono text-[10px] font-semibold text-terracotta-dark"
                    >
                      檢查 / 更換 Gemini API Key
                    </button>
                  )}

                  {/* Embedded Extracted Vocab Card */}
                  {msg.card && (
                    <div className="space-y-2 rounded-2xl border border-sage/35 bg-[#F4F7F3] p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          {isEditing ? (
                            <input
                              type="text"
                              value={msg.card.word}
                              onChange={(e) =>
                                updateCardField(msg.id, "word", e.target.value)
                              }
                              className="w-full rounded-lg border border-paper-border bg-paper-card px-2 py-1 font-serif text-sm font-semibold text-ink focus:border-sage focus:outline-none"
                            />
                          ) : (
                            <div className="flex flex-wrap items-baseline gap-1.5">
                              <span className="font-serif text-base font-semibold text-ink">
                                {msg.card.word}
                              </span>
                              <span className="rounded bg-ochre-soft px-1.5 py-0.5 font-mono text-[9px] font-semibold text-[#8B6824]">
                                {msg.card.pos}
                              </span>
                              {msg.card.ipa && (
                                <span className="font-mono text-[10px] text-ink-subtle">
                                  {msg.card.ipa}
                                </span>
                              )}
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              void speakNaturalEnglish(msg.card!.word, {
                                rate: 0.94,
                              })
                            }
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-soft text-slate-retro"
                            aria-label={`朗讀 ${msg.card.word}`}
                          >
                            <Volume2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setEditingMsgId(isEditing ? null : msg.id)
                            }
                            className={`flex h-7 items-center gap-0.5 rounded-lg border px-1.5 text-[10px] font-medium ${
                              isEditing
                                ? "border-ink bg-ink text-paper-card"
                                : "border-paper-border bg-paper-card text-ink-muted hover:text-ink"
                            }`}
                          >
                            <Pencil className="h-2.5 w-2.5" />
                            {isEditing ? "完成" : "微調"}
                          </button>
                        </div>
                      </div>

                      {/* Meaning */}
                      {isEditing ? (
                        <input
                          type="text"
                          value={msg.card.zh}
                          onChange={(e) =>
                            updateCardField(msg.id, "zh", e.target.value)
                          }
                          className="w-full rounded-lg border border-paper-border bg-paper-card px-2 py-1 text-xs text-ink focus:border-sage focus:outline-none"
                        />
                      ) : (
                        <p className="text-xs font-semibold text-sage-dark">
                          {msg.card.zh}
                        </p>
                      )}

                      {/* Example */}
                      {msg.card.exampleEn && (
                        <div className="rounded-xl border border-paper-border/70 bg-paper-card/90 px-2.5 py-2">
                          {isEditing ? (
                            <textarea
                              rows={2}
                              value={msg.card.exampleEn}
                              onChange={(e) =>
                                updateCardField(
                                  msg.id,
                                  "exampleEn",
                                  e.target.value
                                )
                              }
                              className="w-full resize-none rounded border border-paper-border bg-paper px-2 py-1 text-[11px] text-ink focus:border-sage focus:outline-none"
                            />
                          ) : (
                            <div className="flex items-start justify-between gap-2">
                              <p className="font-serif text-[11px] italic leading-relaxed text-ink">
                                “{msg.card.exampleEn}”
                              </p>
                              <button
                                type="button"
                                onClick={() =>
                                  void speakNaturalEnglish(
                                    msg.card!.exampleEn,
                                    { rate: 0.92 }
                                  )
                                }
                                className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-soft text-slate-retro"
                                aria-label="朗讀例句"
                              >
                                <Volume2 className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                          {msg.card.exampleZh && !isEditing && (
                            <p className="mt-0.5 text-[10px] text-ink-muted">
                              {msg.card.exampleZh}
                            </p>
                          )}
                        </div>
                      )}

                      {/* 1-Tap Save to Chosen Card Box */}
                      <button
                        type="button"
                        disabled={isSaving}
                        onClick={() => void handleSaveCard(msg)}
                        className={`retro-pill flex w-full items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition-colors ${
                          msg.savedToColName
                            ? "border-sage/40 bg-sage-soft text-sage-dark"
                            : "bg-sage text-paper-card hover:bg-sage-dark"
                        }`}
                      >
                        {isSaving ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : msg.savedToColName ? (
                          <>
                            <BookmarkCheck className="h-3.5 w-3.5" />
                            已存入「{msg.savedToColName}」（點此可更新）
                          </>
                        ) : (
                          <>
                            <BookmarkPlus className="h-3.5 w-3.5" />
                            一鍵存入「{targetColName}」
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}

          {sending && (
            <div className="flex justify-start">
              <div className="inline-flex items-center gap-2 rounded-2xl border border-paper-border bg-paper-card px-3.5 py-2.5 text-xs text-ink-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-terracotta" />
                AI 正在解析片語與擷取重點…
              </div>
            </div>
          )}

          <div ref={chatEndRef} />
        </div>

        {/* Sticky Bottom Chat Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="shrink-0 border-t border-paper-border bg-paper-card px-4 py-3 pb-safe"
        >
          <div className="flex items-center gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="輸入影集片語、台詞，或繼續追問…"
              className="min-w-0 flex-1 rounded-2xl border border-paper-border bg-paper px-3.5 py-2.5 text-xs text-ink placeholder:text-ink-subtle focus:border-sage focus:outline-none"
              autoComplete="off"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="retro-pill flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-terracotta text-paper-card transition-colors hover:bg-terracotta-dark disabled:opacity-45"
              aria-label="傳送給 AI 片語助手"
            >
              {sending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
