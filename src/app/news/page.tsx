"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Cpu,
  Globe2,
  Newspaper,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { getAllSavedWords } from "@/lib/db";
import { hasAnyUrgentCat, loadPetState } from "@/lib/pets";
import type { NewsArticle, NewsArticleMeta, NewsCategory } from "@/lib/types";
import { BottomNav } from "@/components/BottomNav";

const READ_STORAGE_KEY = "meowtape_read_news_v1";
const LIVE_NEWS_CACHE_KEY = "meowtape_live_news_v2";
const LIVE_SYNC_DATE_KEY = "meowtape_live_news_synced_date_v1";

function hasValidZhArticle(a: NewsArticle): boolean {
  if (!a || !/[\u4e00-\u9fff]/.test(a.titleZh || "")) return false;
  if (!Array.isArray(a.paragraphs) || a.paragraphs.length === 0) return false;
  const zhCount = a.paragraphs.filter(
    (p) => /[\u4e00-\u9fff]/.test(p.zh || "") && !String(p.zh).includes("對照上方英文")
  ).length;
  return zhCount >= Math.ceil(a.paragraphs.length * 0.8);
}

function loadCachedLiveArticles(): NewsArticle[] {
  try {
    const raw = window.localStorage.getItem(LIVE_NEWS_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as NewsArticle[];
    if (!Array.isArray(parsed)) return [];
    // Auto-purge any broken untranslated articles that may have been cached earlier
    const valid = parsed.filter(hasValidZhArticle);
    if (valid.length !== parsed.length) {
      window.localStorage.setItem(LIVE_NEWS_CACHE_KEY, JSON.stringify(valid));
    }
    return valid;
  } catch {
    return [];
  }
}

function saveCachedLiveArticles(articles: NewsArticle[]) {
  try {
    const existing = loadCachedLiveArticles();
    const map = new Map<string, NewsArticle>();
    for (const a of existing) map.set(a.id, a);
    for (const a of articles) {
      if (hasValidZhArticle(a)) {
        map.set(a.id, a);
      }
    }
    // Keep at most 6 recent live-synced articles (2 days) so local cache doesn't pile up stale editions
    const merged = Array.from(map.values())
      .sort(
        (a, b) =>
          b.date.localeCompare(a.date) ||
          new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      )
      .slice(0, 6);
    window.localStorage.setItem(LIVE_NEWS_CACHE_KEY, JSON.stringify(merged));
  } catch {}
}

function mergeArticleMetas(
  staticList: NewsArticleMeta[],
  liveList: NewsArticle[]
): NewsArticleMeta[] {
  const map = new Map<string, NewsArticleMeta>();
  for (const a of staticList) map.set(a.id, a);
  for (const a of liveList) {
    if (!map.has(a.id)) {
      map.set(a.id, {
        id: a.id,
        category: a.category,
        date: a.date,
        publishedAt: a.publishedAt,
        titleEn: a.titleEn,
        titleZh: a.titleZh,
        summaryEn: a.summaryEn,
        summaryZh: a.summaryZh,
        imageUrl: a.imageUrl,
        sourceUrl: a.sourceUrl,
        readMinutes: a.readMinutes,
        wordCount: a.wordCount,
        paragraphCount: a.paragraphs.length,
      });
    }
  }
  return Array.from(map.values()).sort((a, b) => {
    // Primary sort: newest added edition date first; tie-breaker: publishedAt newest first
    const dateCmp = b.date.localeCompare(a.date);
    if (dateCmp !== 0) return dateCmp;
    return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
  });
}

function getTodayTaipei(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const y = parts.find((p) => p.type === "year")?.value ?? "";
  const m = parts.find((p) => p.type === "month")?.value ?? "";
  const d = parts.find((p) => p.type === "day")?.value ?? "";
  return `${y}-${m}-${d}`;
}

function formatDateLabel(dateStr: string, todayStr: string): string {
  if (dateStr === todayStr) return `TODAY · ${dateStr.slice(5)}`;
  return dateStr.slice(5);
}

export default function NewsstandPage() {
  const [articles, setArticles] = useState<NewsArticleMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingLive, setSyncingLive] = useState(false);
  const [filter, setFilter] = useState<"ALL" | NewsCategory>("ALL");
  const [readIds, setReadIds] = useState<Set<string>>(new Set());
  const [savedWordCount, setSavedWordCount] = useState(0);
  const [petAlert, setPetAlert] = useState(false);

  const todayStr = useMemo(() => getTodayTaipei(), []);

  const syncLiveToday = async (
    baseStatic: NewsArticleMeta[],
    force = false
  ) => {
    setSyncingLive(true);
    try {
      const res = await fetch(force ? "/api/news?force=1" : "/api/news");
      if (!res.ok) return;
      const json = (await res.json()) as { articles?: NewsArticle[] };
      if (Array.isArray(json.articles) && json.articles.length > 0) {
        saveCachedLiveArticles(json.articles);
        const allLive = loadCachedLiveArticles();
        setArticles(mergeArticleMetas(baseStatic, allLive));
      }
    } catch {
      // Offline — keep bundled static articles
    } finally {
      setSyncingLive(false);
    }
  };

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(READ_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) setReadIds(new Set(parsed));
      }
    } catch {}

    const cachedLive = loadCachedLiveArticles();

    fetch("/news/index.json", { cache: "no-store" })
      .then((res) => (res.ok ? (res.json() as Promise<NewsArticleMeta[]>) : []))
      .catch(() => [] as NewsArticleMeta[])
      .then((staticData) => {
        const safeStatic = Array.isArray(staticData) ? staticData : [];
        const combined = mergeArticleMetas(safeStatic, cachedLive);
        setArticles(combined);
        setLoading(false);

        // Only auto-sync live BBC fallback if today's static edition hasn't arrived yet
        // AND we haven't already auto-synced today (prevents piling up extra articles on repeat visits)
        const hasAllToday = (["World", "Tech", "Culture"] as const).every((cat) =>
          combined.some((a) => a.category === cat && a.date === todayStr)
        );
        let alreadySyncedToday = false;
        try {
          alreadySyncedToday =
            window.localStorage.getItem(LIVE_SYNC_DATE_KEY) === todayStr;
        } catch {}
        if (!hasAllToday && !alreadySyncedToday) {
          try {
            window.localStorage.setItem(LIVE_SYNC_DATE_KEY, todayStr);
          } catch {}
          void syncLiveToday(safeStatic, false);
        }
      });

    loadPetState()
      .then((s) => setPetAlert(hasAnyUrgentCat(s)))
      .catch(() => {});

    getAllSavedWords()
      .then((w) => setSavedWordCount(w.length))
      .catch(() => {});
  }, [todayStr]);

  const counts = useMemo(() => {
    return {
      ALL: articles.length,
      World: articles.filter((a) => a.category === "World").length,
      Tech: articles.filter((a) => a.category === "Tech").length,
      Culture: articles.filter((a) => a.category === "Culture").length,
    };
  }, [articles]);

  const filtered = useMemo(() => {
    const base =
      filter === "ALL"
        ? articles
        : articles.filter((a) => a.category === filter);
    return [...base].sort((a, b) => {
      const aRead = readIds.has(a.id) ? 1 : 0;
      const bRead = readIds.has(b.id) ? 1 : 0;
      if (aRead !== bRead) return aRead - bRead;
      const dateCmp = b.date.localeCompare(a.date);
      if (dateCmp !== 0) return dateCmp;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    });
  }, [articles, filter, readIds]);

  const unreadArticles = useMemo(
    () => filtered.filter((a) => !readIds.has(a.id)),
    [filtered, readIds]
  );
  const readArticles = useMemo(
    () => filtered.filter((a) => readIds.has(a.id)),
    [filtered, readIds]
  );

  const leadArticle = unreadArticles[0] ?? null;
  const restUnreadArticles = unreadArticles.slice(1);

  return (
    <main className="min-h-dvh px-4 pt-5 pb-28">
      {/* Editorial Broadsheet Masthead */}
      <header className="mb-4 border-b-2 border-ink/80 pb-3">
        <div className="mb-1 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-paper-border bg-paper-card px-2.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-ink-muted">
            <Newspaper className="h-3 w-3 text-terracotta" />
            BBC DAILY EDITION
          </span>
          <button
            type="button"
            disabled={syncingLive}
            onClick={() => void syncLiveToday(articles, true)}
            className="inline-flex items-center gap-1 rounded-full border border-paper-border bg-paper-card px-2.5 py-0.5 font-mono text-[10px] font-medium text-sage-dark hover:border-sage disabled:opacity-60"
            title="立即同步今日最新 BBC 國際、科技與藝文報導"
          >
            <RefreshCw className={`h-3 w-3 ${syncingLive ? "animate-spin" : ""}`} />
            {syncingLive ? "同步中..." : `${todayStr.slice(5)} 同步最新`}
          </button>
        </div>
        <h1 className="font-serif text-[26px] font-semibold leading-tight tracking-tight text-ink">
          閱讀報紙
        </h1>
        <p className="mt-0.5 text-xs text-ink-muted">
          每天精選 BBC 國際＋科技＋藝文報導 · 讀完一篇{" "}
          <span className="font-mono font-semibold text-[#8B6824]">+20 CC 幣</span>
        </p>
      </header>

      {/* Category Filter Strip */}
      <div className="mb-4 grid grid-cols-4 gap-1.5">
        {(
          [
            { id: "ALL", label: `全部 (${counts.ALL})` },
            { id: "World", label: `國際 (${counts.World})` },
            { id: "Tech", label: `科技 (${counts.Tech})` },
            { id: "Culture", label: `藝文 (${counts.Culture})` },
          ] as const
        ).map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-xl py-1.5 text-xs font-medium transition-colors ${
                active
                  ? "border border-ink bg-ink text-paper-card"
                  : "border border-paper-border bg-paper-card text-ink-muted hover:text-ink"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="retro-card rounded-3xl p-10 text-center font-mono text-xs text-ink-muted">
          正在展開今日 BBC 報紙...
        </div>
      ) : filtered.length === 0 ? (
        <div className="retro-card rounded-3xl p-8 text-center">
          <Newspaper className="mx-auto h-8 w-8 text-ink-subtle" />
          <p className="mt-3 font-serif text-base font-semibold text-ink">
            目前還沒有這類新聞
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            每天早上 08:00 會自動同步最新 BBC 國際與科技報導
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Lead Front-Page Story (newest unread article) */}
          {leadArticle && (
          <Link
            href={`/news/${leadArticle.id}`}
            className="retro-card group block overflow-hidden rounded-3xl transition-transform active:translate-y-[1px]"
          >
            <div className="flex items-center justify-between border-b border-paper-border/80 bg-paper-soft/75 px-4 py-2">
              <div className="flex items-center gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold ${
                    leadArticle.category === "World"
                      ? "border-terracotta/30 bg-terracotta-soft text-terracotta-dark"
                      : leadArticle.category === "Tech"
                      ? "border-slate-retro/30 bg-slate-soft text-slate-retro"
                      : "border-ochre/35 bg-ochre-soft text-[#8B6824]"
                  }`}
                >
                  {leadArticle.category === "World" ? (
                    <Globe2 className="h-3 w-3" />
                  ) : leadArticle.category === "Tech" ? (
                    <Cpu className="h-3 w-3" />
                  ) : (
                    <Sparkles className="h-3 w-3" />
                  )}
                  {leadArticle.category === "World"
                    ? "國際 WORLD"
                    : leadArticle.category === "Tech"
                    ? "科技 TECH"
                    : "藝文 CULTURE"}
                </span>
                <span className="font-mono text-[10px] font-medium text-ink-muted">
                  {formatDateLabel(leadArticle.date, todayStr)}
                </span>
              </div>

              {readIds.has(leadArticle.id) ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-sage-soft px-2 py-0.5 font-mono text-[10px] font-semibold text-sage-dark">
                  <CheckCircle2 className="h-3 w-3" />
                  已讀
                </span>
              ) : (
                <span className="font-mono text-[10px] text-ink-subtle">
                  頭條精選
                </span>
              )}
            </div>

            {leadArticle.imageUrl && (
              <div className="relative aspect-[16/9] w-full overflow-hidden bg-paper-soft">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={leadArticle.imageUrl}
                  alt={leadArticle.titleEn}
                  className="h-full w-full object-cover sepia-[0.1] transition-transform duration-500 group-hover:scale-[1.03]"
                />
                <div className="absolute bottom-2.5 left-3 flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-paper-card/90 px-2.5 py-0.5 font-mono text-[10px] font-medium text-ink backdrop-blur-sm">
                    <Clock className="h-3 w-3 text-sage-dark" />
                    約 {leadArticle.readMinutes} 分鐘 · {leadArticle.wordCount} 字
                  </span>
                </div>
              </div>
            )}

            <div className="p-4">
              <h2 className="font-serif text-[19px] font-semibold leading-snug text-ink">
                {leadArticle.titleEn}
              </h2>
              <p className="mt-1 text-sm font-medium leading-snug text-sage-dark">
                {leadArticle.titleZh}
              </p>
              <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-ink-muted">
                {leadArticle.summaryZh}
              </p>

              <div className="mt-3 flex items-center justify-between border-t border-paper-border/70 pt-2.5 text-xs font-semibold text-terracotta-dark">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-3.5 w-3.5" />
                  開啟雙語閱讀器
                </span>
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </div>
            </div>
          </Link>
          )}

          {/* Remaining Unread Articles (sorted by newest added time) */}
          {restUnreadArticles.length > 0 && (
            <section className="space-y-3" aria-label="未讀 BBC 報導">
              <div className="flex items-center justify-between px-1">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-ink-subtle">
                  UNREAD · 待閱讀
                </span>
                <span className="font-mono text-[10px] text-ink-subtle">
                  未讀 {unreadArticles.length} 篇
                </span>
              </div>

              {restUnreadArticles.map((art) => (
                <Link
                  key={art.id}
                  href={`/news/${art.id}`}
                  className="retro-card group flex gap-3 overflow-hidden rounded-2xl p-3.5 transition-all hover:border-paper-border-strong active:translate-y-[1px]"
                >
                  {art.imageUrl && (
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-paper-soft">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={art.imageUrl}
                        alt={art.titleEn}
                        className="h-full w-full object-cover sepia-[0.1] transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                  )}

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                            art.category === "World"
                              ? "bg-terracotta-soft text-terracotta-dark"
                              : art.category === "Tech"
                              ? "bg-slate-soft text-slate-retro"
                              : "bg-ochre-soft text-[#8B6824]"
                          }`}
                        >
                          {art.category === "World"
                            ? "國際"
                            : art.category === "Tech"
                            ? "科技"
                            : "藝文"}
                        </span>
                        <span className="font-mono text-[10px] text-ink-subtle">
                          {formatDateLabel(art.date, todayStr)}
                        </span>
                      </div>

                      <h3 className="line-clamp-2 font-serif text-sm font-semibold leading-snug text-ink">
                        {art.titleEn}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
                        {art.titleZh}
                      </p>
                    </div>

                    <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-ink-subtle">
                      <span>
                        {art.readMinutes} min · {art.wordCount} 字
                      </span>
                      <span className="text-terracotta-dark group-hover:underline">
                        閱讀 →
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </section>
          )}

          {/* Already Read Articles (moved neatly to the bottom, newest first) */}
          {readArticles.length > 0 && (
            <section className="space-y-3 pt-2" aria-label="已閱讀報導">
              <div className="flex items-center justify-between border-t border-paper-border/80 px-1 pt-3">
                <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-sage-dark">
                  <CheckCircle2 className="h-3 w-3" />
                  READ ARCHIVE · 已閱讀
                </span>
                <span className="font-mono text-[10px] text-ink-subtle">
                  {readArticles.length} 篇
                </span>
              </div>

              {readArticles.map((art) => (
                <Link
                  key={art.id}
                  href={`/news/${art.id}`}
                  className="retro-card group flex gap-3 overflow-hidden rounded-2xl p-3.5 opacity-75 transition-all hover:opacity-100 active:translate-y-[1px]"
                >
                  {art.imageUrl && (
                    <div className="h-24 w-24 shrink-0 overflow-hidden rounded-xl bg-paper-soft">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={art.imageUrl}
                        alt={art.titleEn}
                        className="h-full w-full object-cover sepia-[0.15] transition-transform duration-300 group-hover:scale-105"
                      />
                    </div>
                  )}

                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div>
                      <div className="mb-1 flex items-center justify-between gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[9px] font-semibold ${
                            art.category === "World"
                              ? "bg-terracotta-soft text-terracotta-dark"
                              : art.category === "Tech"
                              ? "bg-slate-soft text-slate-retro"
                              : "bg-ochre-soft text-[#8B6824]"
                          }`}
                        >
                          {art.category === "World"
                            ? "國際"
                            : art.category === "Tech"
                            ? "科技"
                            : "藝文"}
                        </span>
                        <span className="font-mono text-[10px] text-ink-subtle">
                          {formatDateLabel(art.date, todayStr)}
                        </span>
                      </div>

                      <h3 className="line-clamp-2 font-serif text-sm font-semibold leading-snug text-ink">
                        {art.titleEn}
                      </h3>
                      <p className="mt-0.5 line-clamp-1 text-xs text-ink-muted">
                        {art.titleZh}
                      </p>
                    </div>

                    <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-ink-subtle">
                      <span>
                        {art.readMinutes} min · {art.wordCount} 字
                      </span>
                      <span className="inline-flex items-center gap-0.5 font-semibold text-sage-dark">
                        <CheckCircle2 className="h-3 w-3" />
                        已讀
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </section>
          )}
        </div>
      )}

      <BottomNav savedCount={savedWordCount} petAlert={petAlert} />
    </main>
  );
}
