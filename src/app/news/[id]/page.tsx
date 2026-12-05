"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  Coins,
  Cpu,
  ExternalLink,
  Eye,
  Globe2,
  Languages,
  Sparkles,
  Square,
  Volume2,
} from "lucide-react";
import {
  createCollection,
  deleteSavedWord,
  getAllCollections,
  getAllSavedWords,
  saveWord,
} from "@/lib/db";
import {
  ARTICLE_READ_REWARD_CC,
  DAILY_WORD_GOAL,
  recordArticleReadReward,
  recordDailyWordLearned,
} from "@/lib/pets";
import {
  speakNaturalEnglish,
  stopSpeaking,
  type AccentPreference,
} from "@/lib/speech";
import type {
  CollectionTone,
  NewsArticle,
  SavedWord,
  VocabCollection,
  WordAnnotation,
} from "@/lib/types";
import { WordSheet } from "@/components/WordSheet";

const READ_STORAGE_KEY = "meowtape_read_news_v1";
const LIVE_NEWS_CACHE_KEY = "meowtape_live_news_v2";

function findCachedLiveArticle(id: string): NewsArticle | null {
  try {
    const raw = window.localStorage.getItem(LIVE_NEWS_CACHE_KEY);
    if (!raw) return null;
    const arr = JSON.parse(raw) as NewsArticle[];
    return Array.isArray(arr) ? arr.find((a) => a.id === id) ?? null : null;
  } catch {
    return null;
  }
}

function markArticleRead(id: string) {
  try {
    const raw = window.localStorage.getItem(READ_STORAGE_KEY);
    const arr = raw ? (JSON.parse(raw) as string[]) : [];
    const set = new Set(Array.isArray(arr) ? arr : []);
    set.add(id);
    window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(Array.from(set)));
  } catch {}
}

function isArticleRead(id: string): boolean {
  try {
    const raw = window.localStorage.getItem(READ_STORAGE_KEY);
    const arr = raw ? (JSON.parse(raw) as string[]) : [];
    return Array.isArray(arr) && arr.includes(id);
  } catch {
    return false;
  }
}

function TappableText({
  text,
  onTapWord,
  className = "",
}: {
  text: string;
  onTapWord: (word: string, contextSentence: string) => void;
  className?: string;
}) {
  const tokens = text.split(/([A-Za-z][A-Za-z'’-]*)/g);
  return (
    <span className={className}>
      {tokens.map((tok, i) => {
        if (!/^[A-Za-z]/.test(tok)) {
          return <span key={i}>{tok}</span>;
        }
        return (
          <button
            key={i}
            type="button"
            onClick={() => onTapWord(tok, text)}
            className="inline rounded px-[1px] text-left transition-colors hover:bg-ochre-soft/80 active:bg-ochre-soft"
          >
            {tok}
          </button>
        );
      })}
    </span>
  );
}

export default function NewsReaderPage() {
  const params = useParams<{ id: string }>();
  const articleId = params?.id ?? "";

  const [article, setArticle] = useState<NewsArticle | null>(null);
  const [loading, setLoading] = useState(true);
  const [showBilingual, setShowBilingual] = useState(true);
  const [peekedIds, setPeekedIds] = useState<Set<string>>(new Set());
  const [accent, setAccent] = useState<AccentPreference>("uk");
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [markedRead, setMarkedRead] = useState(false);

  const [savedWordsMap, setSavedWordsMap] = useState<Map<string, SavedWord>>(
    new Map()
  );
  const [collections, setCollections] = useState<VocabCollection[]>([]);
  const [selectedWord, setSelectedWord] = useState<{
    word: string;
    contextSentence: string;
    curatedNote?: WordAnnotation;
  } | null>(null);
  const [coinToast, setCoinToast] = useState<{
    message: string;
    earned: number;
  } | null>(null);

  const coinToastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let active = true;
    setMarkedRead(isArticleRead(articleId));

    const loadArticle = async () => {
      try {
        const res = await fetch(`/news/${encodeURIComponent(articleId)}.json`);
        if (res.ok) {
          const data = (await res.json()) as NewsArticle;
          if (active) setArticle(data);
          return;
        }
      } catch {}

      // Fallback 1: check live-synced cache in localStorage
      const cached = findCachedLiveArticle(articleId);
      if (cached) {
        if (active) setArticle(cached);
        return;
      }

      // Fallback 2: check live /api/news response
      try {
        const liveRes = await fetch("/api/news");
        if (liveRes.ok) {
          const json = (await liveRes.json()) as { articles?: NewsArticle[] };
          const found = json.articles?.find((a) => a.id === articleId) ?? null;
          if (active) setArticle(found);
          return;
        }
      } catch {}

      if (active) setArticle(null);
    };

    loadArticle().finally(() => {
      if (active) setLoading(false);
    });

    Promise.all([getAllSavedWords(), getAllCollections()])
      .then(([words, cols]) => {
        if (!active) return;
        const map = new Map<string, SavedWord>();
        words.forEach((w) => map.set(w.id.toLowerCase(), w));
        setSavedWordsMap(map);
        setCollections(cols);
      })
      .catch(() => {});

    return () => {
      active = false;
      stopSpeaking();
      if (coinToastTimerRef.current) {
        window.clearTimeout(coinToastTimerRef.current);
      }
    };
  }, [articleId]);

  const handleSpeakParagraph = async (id: string, text: string) => {
    if (speakingId === id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    stopSpeaking();
    setSpeakingId(id);
    try {
      await speakNaturalEnglish(text, { accent, rate: 0.96 });
    } finally {
      setSpeakingId((cur) => (cur === id ? null : cur));
    }
  };

  const handleTogglePeek = (id: string) => {
    setPeekedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSaveWord = async (word: SavedWord) => {
    const key = word.id.toLowerCase();
    const isNewWord = !savedWordsMap.has(key);
    await saveWord(word);
    setSavedWordsMap((prev) => {
      const next = new Map(prev);
      next.set(key, word);
      return next;
    });

    if (isNewWord) {
      try {
        const res = await recordDailyWordLearned(word.id);
        if (res.earnedCoins > 0) {
          setCoinToast({
            earned: res.earnedCoins,
            message: `今日達成 ${res.dailyCount} 單字！獲得 +${res.earnedCoins} CC 幣`,
          });
        } else if (res.dailyCount <= DAILY_WORD_GOAL) {
          setCoinToast({
            earned: 0,
            message: `已收藏「${word.word}」· 今日單字任務 ${res.dailyCount}/${DAILY_WORD_GOAL}`,
          });
        }
        if (coinToastTimerRef.current) {
          window.clearTimeout(coinToastTimerRef.current);
        }
        coinToastTimerRef.current = window.setTimeout(
          () => setCoinToast(null),
          4000
        );
      } catch {}
    }
  };

  const handleRemoveWord = async (id: string) => {
    const key = id.toLowerCase();
    await deleteSavedWord(key);
    setSavedWordsMap((prev) => {
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  };

  const handleCreateCollection = async (name: string, tone: CollectionTone) => {
    const created = await createCollection(name, tone);
    setCollections((prev) => [...prev, created]);
    return created;
  };

  const handleFinishReading = async () => {
    markArticleRead(articleId);
    setMarkedRead(true);
    try {
      const reward = await recordArticleReadReward(articleId);
      if (reward.earnedCoins > 0) {
        setCoinToast({
          message: `完成本篇報導！獲得 +${reward.earnedCoins} CC 幣，快去 CC狗窩餵貓咪`,
          earned: reward.earnedCoins,
        });
        if (coinToastTimerRef.current) {
          window.clearTimeout(coinToastTimerRef.current);
        }
        coinToastTimerRef.current = window.setTimeout(
          () => setCoinToast(null),
          4500
        );
      }
    } catch {}
  };

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center font-mono text-xs text-ink-muted">
        正在載入 BBC 報導...
      </div>
    );
  }

  if (!article) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center px-6 text-center">
        <p className="font-serif text-lg font-semibold text-ink">找不到這篇 BBC 報導</p>
        <Link
          href="/news"
          className="retro-pill mt-4 rounded-full bg-sage px-4 py-2 text-xs font-semibold text-paper-card"
        >
          返回閱讀報紙
        </Link>
      </div>
    );
  }

  return (
    <div className="min-h-dvh pb-16">
      {/* Sticky Reader Toolbar */}
      <header className="sticky top-0 z-30 border-b border-paper-border/80 bg-paper/95 px-4 py-2.5 backdrop-blur-md">
        <div className="flex items-center justify-between gap-2">
          <Link
            href="/news"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-paper-border bg-paper-card text-ink hover:bg-paper-soft"
            aria-label="返回閱讀報紙"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>

          <div className="flex items-center gap-1.5">
            {/* Bilingual vs Pure English Toggle */}
            <button
              type="button"
              onClick={() => setShowBilingual((v) => !v)}
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${
                showBilingual
                  ? "border-sage bg-sage-soft text-sage-dark"
                  : "border-paper-border bg-paper-card text-ink-muted"
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              {showBilingual ? "中英對照" : "純英文"}
            </button>

            {/* UK / US Accent Toggle (defaults UK for BBC) */}
            <button
              type="button"
              onClick={() => setAccent((a) => (a === "uk" ? "us" : "uk"))}
              className="rounded-xl border border-paper-border bg-paper-card px-2.5 py-1.5 font-mono text-[11px] font-semibold text-ink hover:bg-paper-soft"
              title="切換朗讀口音"
            >
              {accent === "uk" ? "UK 英音" : "US 美音"}
            </button>
          </div>

          <Link
            href="/vocab"
            className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-paper-border bg-paper-card text-ink-muted hover:text-ink"
            aria-label="前往單字本"
          >
            <Bookmark className="h-4 w-4" />
            {savedWordsMap.size > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-terracotta px-1 font-mono text-[9px] font-bold text-paper-card">
                {savedWordsMap.size}
              </span>
            )}
          </Link>
        </div>
      </header>

      <article className="px-4 pt-4">
        {/* CC Coin Daily Word Reward Toast */}
        {coinToast && (
          <div
            role="status"
            className={`mb-3 flex items-center justify-between gap-2 rounded-2xl border px-3.5 py-2.5 text-xs font-medium ${
              coinToast.earned > 0
                ? "border-ochre/45 bg-ochre-soft text-[#8B6824]"
                : "border-sage/30 bg-sage-soft text-sage-dark"
            }`}
          >
            <div className="flex items-center gap-2">
              <Coins className="h-4 w-4 shrink-0" />
              <span>{coinToast.message}</span>
            </div>
            <Link
              href="/pets"
              className="shrink-0 font-mono text-[11px] font-bold underline"
            >
              CC狗窩 →
            </Link>
          </div>
        )}

        {/* Editorial Article Header */}
        <header className="mb-4 border-b border-paper-border pb-4">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                article.category === "World"
                  ? "border-terracotta/30 bg-terracotta-soft text-terracotta-dark"
                  : article.category === "Tech"
                  ? "border-slate-retro/30 bg-slate-soft text-slate-retro"
                  : "border-ochre/35 bg-ochre-soft text-[#8B6824]"
              }`}
            >
              {article.category === "World" ? (
                <Globe2 className="h-3 w-3" />
              ) : article.category === "Tech" ? (
                <Cpu className="h-3 w-3" />
              ) : (
                <Sparkles className="h-3 w-3" />
              )}
              BBC{" "}
              {article.category === "World"
                ? "國際 WORLD"
                : article.category === "Tech"
                ? "科技 TECH"
                : "藝文 CULTURE"}
            </span>
            <span className="font-mono text-[11px] text-ink-muted">
              {article.date}
            </span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-ink-subtle">
              <Clock className="h-3 w-3" />
              約 {article.readMinutes} 分鐘 · {article.wordCount} 字
            </span>
          </div>

          <h1 className="font-serif text-[22px] font-semibold leading-snug text-ink">
            <TappableText
              text={article.titleEn}
              onTapWord={(word, ctx) =>
                setSelectedWord({ word, contextSentence: ctx })
              }
            />
          </h1>

          {showBilingual && (
            <p className="mt-1.5 text-sm font-medium leading-relaxed text-sage-dark">
              {article.titleZh}
            </p>
          )}

          {article.imageUrl && (
            <div className="mt-3 overflow-hidden rounded-2xl border border-paper-border bg-paper-soft">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={article.imageUrl}
                alt={article.titleEn}
                className="aspect-[16/9] w-full object-cover sepia-[0.08]"
              />
            </div>
          )}

          <div className="mt-2.5 flex items-center justify-between text-[11px] text-ink-muted">
            <span>點擊文章中任意單字即可查中文解釋與收藏</span>
            <a
              href={article.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-1 font-mono font-medium text-sage-dark hover:underline"
            >
              BBC 原文
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
        </header>

        {/* Bilingual Interactive Paragraphs */}
        <div className="space-y-3.5">
          {article.paragraphs.map((p, idx) => {
            const isSpeaking = speakingId === p.id;
            const showZh = showBilingual || peekedIds.has(p.id);
            return (
              <section
                key={p.id}
                className={`retro-card rounded-2xl p-4 transition-colors ${
                  isSpeaking ? "border-sage bg-sage-soft/35" : ""
                }`}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="font-mono text-[10px] font-semibold text-ink-subtle">
                    PARA {String(idx + 1).padStart(2, "0")}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {!showBilingual && (
                      <button
                        type="button"
                        onClick={() => handleTogglePeek(p.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-paper-border bg-paper-soft px-2 py-1 text-[10px] font-medium text-ink-muted hover:text-ink"
                      >
                        <Eye className="h-3 w-3" />
                        {peekedIds.has(p.id) ? "隱藏中文" : "偷看翻譯"}
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleSpeakParagraph(p.id, p.en)}
                      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-mono text-[10px] font-semibold transition-colors ${
                        isSpeaking
                          ? "bg-terracotta text-paper-card"
                          : "bg-slate-soft text-slate-retro hover:bg-slate-retro hover:text-paper-card"
                      }`}
                      aria-label={isSpeaking ? "停止朗讀" : "朗讀本段英文"}
                    >
                      {isSpeaking ? (
                        <>
                          <Square className="h-2.5 w-2.5 fill-current" />
                          停止
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3 w-3" />
                          朗讀
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <p className="font-serif text-[16px] leading-[1.7] text-ink">
                  <TappableText
                    text={p.en}
                    onTapWord={(word, ctx) =>
                      setSelectedWord({ word, contextSentence: ctx })
                    }
                  />
                </p>

                {showZh && (
                  <p className="mt-2.5 border-l-2 border-sage/50 pl-3 text-xs leading-relaxed text-ink-muted">
                    {p.zh}
                  </p>
                )}
              </section>
            );
          })}
        </div>

        {/* Finish Reading Card */}
        <footer className="retro-card mt-6 rounded-3xl p-5 text-center">
          {markedRead ? (
            <>
              <CheckCircle2 className="mx-auto h-7 w-7 text-sage" />
              <h2 className="mt-2 font-serif text-base font-semibold text-ink">
                已完成本篇 BBC 英文閱讀！
              </h2>
              <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-ochre-soft px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#8B6824]">
                <Coins className="h-3.5 w-3.5 text-ochre" />
                完讀獎勵 +{ARTICLE_READ_REWARD_CC} CC 幣已入帳
              </p>
              <div className="mt-4 flex justify-center gap-2.5">
                <Link
                  href="/news"
                  className="retro-pill rounded-full bg-paper-soft px-4 py-2 text-xs font-semibold text-ink"
                >
                  看下一篇報紙
                </Link>
                <Link
                  href="/pets"
                  className="retro-pill rounded-full bg-sage px-4 py-2 text-xs font-semibold text-paper-card"
                >
                  去 CC狗窩 →
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="font-mono text-[10px] uppercase tracking-wider text-ink-subtle">
                END OF ARTICLE · BBC NEWS
              </p>
              <button
                type="button"
                onClick={handleFinishReading}
                className="retro-pill mt-3 inline-flex items-center gap-1.5 rounded-full bg-sage px-5 py-2.5 text-xs font-semibold text-paper-card hover:bg-sage-dark"
              >
                <Coins className="h-4 w-4 text-ochre-soft" />
                標記已讀並領取 +{ARTICLE_READ_REWARD_CC} CC 幣
              </button>
            </>
          )}
        </footer>
      </article>

      {/* Tap-to-Translate Bottom Sheet (reuses full offline+online dictionary & vocab collections!) */}
      <WordSheet
        selectedWord={selectedWord}
        lessonId={article.id}
        lessonTitle={`BBC · ${article.titleEn}`}
        existingSavedWord={
          selectedWord
            ? savedWordsMap.get(selectedWord.word.toLowerCase()) ?? null
            : null
        }
        collections={collections}
        onClose={() => setSelectedWord(null)}
        onSaveWord={handleSaveWord}
        onRemoveWord={handleRemoveWord}
        onCreateCollection={handleCreateCollection}
      />
    </div>
  );
}
