import { NextRequest, NextResponse } from "next/server";
import { hasChineseChars, translateManyEnToZhTw } from "@/lib/translate";
import type { NewsArticle, NewsCategory } from "@/lib/types";

const FEEDS: Array<{ category: NewsCategory; url: string }> = [
  { category: "World", url: "https://feeds.bbci.co.uk/news/world/rss.xml" },
  { category: "Tech", url: "https://feeds.bbci.co.uk/news/technology/rss.xml" },
  {
    category: "Culture",
    url: "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml",
  },
];

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const BOILERPLATE_RE =
  /^(?:image source|image caption|media caption|getty images|reuters|bbc news|sign up|subscribe|follow bbc|listen to|watch:|read more:|related topics|more on this story|this video can not be played|copyright)/i;

const CULTURE_EXCLUDE_RE =
  /\b(?:licence fee|license fee|sexual assault|sexual predator|rape|convicted|sentenced|prison|jail|court|police|arrested|speeding|driving ban|inquest|weather presenter|newsreader|prime minister|pm says|parliament|levy|lawsuit|allegations|cs spray|victims|mp\b|mps\b|government|hospital|cancer|chemo|death aged)\b/i;

const CULTURE_BOOST_RE =
  /\b(?:pop culture|culture|cultural|film|films|movie|movies|cinema|director|series|netflix|disney|hollywood|album|albums|song|songs|track|music|musician|songwriter|singer|concert|concerts|tour|band|grammy|grammys|oscar|oscars|bafta|cannes|emmy|emmys|eurovision|theatre|theater|broadway|west end|musical|exhibition|museum|gallery|painting|art|arts|artist|artists|book|books|novel|author|literature|adaptation|festival|fashion|design|designer|anime|soundtrack|box office|blockbuster|megastar|pop star|drama|comedy|comedian|actor|actress|cast|starring|release|premiere|award|awards|streaming|spotify|podcast|vinyl|charts|tv|television|documentary|legend|icon|stage|opera|ballet)\b/gi;

// Lightweight in-memory cache so repeated opens don't re-hit BBC/Translate
let memCache: {
  date: string;
  fetchedAt: number;
  articles: NewsArticle[];
} | null = null;

function getTaipeiDateKey(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Taipei",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

function decodeHtml(str: string): string {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;|&apos;/g, "'")
    .replace(/&#x2019;|&#8217;|&rsquo;/g, "’")
    .replace(/&#x2018;|&#8216;|&lsquo;/g, "‘")
    .replace(/&#x201C;|&#8220;|&ldquo;/g, "“")
    .replace(/&#x201D;|&#8221;|&rdquo;/g, "”")
    .replace(/&#x2014;|&#8212;|&mdash;/g, "—")
    .replace(/&#x2013;|&#8211;|&ndash;/g, "–")
    .replace(/&nbsp;/g, " ")
    .replace(/\u200B/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

interface RssCandidate {
  slug: string;
  title: string;
  link: string;
  description: string;
  pubDate: string;
  imageUrl?: string;
}

function parseRssItems(xml: string): RssCandidate[] {
  const items: RssCandidate[] = [];
  const itemRe = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let m: RegExpExecArray | null;
  while ((m = itemRe.exec(xml)) !== null) {
    const block = m[1];
    const title = decodeHtml(
      (block.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || ""
    );
    const link = decodeHtml(
      (block.match(/<link>([\s\S]*?)<\/link>/i) || [])[1] || ""
    ).split("?")[0];
    const description = decodeHtml(
      (block.match(/<description>([\s\S]*?)<\/description>/i) || [])[1] || ""
    );
    const pubDate = decodeHtml(
      (block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1] || ""
    );
    const thumbMatch =
      block.match(/<media:thumbnail[^>]*\burl="([^"]+)"/i) ||
      block.match(/<media:content[^>]*\burl="([^"]+)"/i);
    let imageUrl = thumbMatch ? decodeHtml(thumbMatch[1]) : undefined;
    if (imageUrl && /ichef\.bbci\.co\.uk\/ace\/standard\/\d+\//.test(imageUrl)) {
      imageUrl = imageUrl.replace(/\/ace\/standard\/\d+\//, "/ace/standard/640/");
    }
    if (!title || !link) continue;
    if (!/bbc\.(?:co\.uk|com)\/news\/articles\/[a-z0-9]+/i.test(link)) continue;
    if (/\/live\/|\/videos\/|\/av\//i.test(link)) continue;
    const slugMatch = link.match(/\/articles\/([a-z0-9]+)/i);
    if (!slugMatch) continue;
    items.push({
      slug: slugMatch[1].toLowerCase(),
      title,
      link,
      description,
      pubDate,
      imageUrl,
    });
  }
  return items;
}

function rankCultureCandidates(items: RssCandidate[]): RssCandidate[] {
  const clean = items.filter((item) => {
    const hay = `${item.title} ${item.description}`;
    return !CULTURE_EXCLUDE_RE.test(hay);
  });

  const boosted = clean.filter((item) => {
    const hay = `${item.title} ${item.description}`;
    return (hay.match(CULTURE_BOOST_RE) || []).length > 0;
  });

  const pool = boosted.length > 0 ? boosted : clean;
  // Sort by newest publication date first so fresh daily Culture stories always win
  // (instead of an older story with repeated keywords blocking new ones!)
  return [...pool].sort((a, b) => {
    const ta = a.pubDate ? new Date(a.pubDate).getTime() : 0;
    const tb = b.pubDate ? new Date(b.pubDate).getTime() : 0;
    return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
  });
}

function extractTextFromNextData(obj: unknown, acc: string[] = []): string[] {
  if (!obj || typeof obj !== "object") return acc;
  if (Array.isArray(obj)) {
    for (const item of obj) extractTextFromNextData(item, acc);
    return acc;
  }
  const rec = obj as Record<string, unknown>;
  if (
    rec.type === "paragraph" &&
    rec.model &&
    typeof (rec.model as Record<string, unknown>).text === "string"
  ) {
    const cleaned = decodeHtml((rec.model as Record<string, string>).text);
    if (cleaned.length >= 25) acc.push(cleaned);
    return acc;
  }
  for (const val of Object.values(rec)) {
    if (val && typeof val === "object") extractTextFromNextData(val, acc);
  }
  return acc;
}

function extractParagraphsFromHtml(html: string): string[] {
  let paragraphs: string[] = [];
  const nextDataMatch = html.match(
    /<script\s+id="__NEXT_DATA__"\s+type="application\/json">([\s\S]*?)<\/script>/i
  );
  if (nextDataMatch) {
    try {
      paragraphs = extractTextFromNextData(JSON.parse(nextDataMatch[1]));
    } catch {}
  }

  if (paragraphs.length < 4) {
    const articleHtml =
      (html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i) || [])[1] || html;
    const pRe = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
    const found: string[] = [];
    let m: RegExpExecArray | null;
    while ((m = pRe.exec(articleHtml)) !== null) {
      const txt = decodeHtml(m[1].replace(/<[^>]+>/g, " "));
      if (txt.length >= 30 && !BOILERPLATE_RE.test(txt)) found.push(txt);
    }
    if (found.length > paragraphs.length) paragraphs = found;
  }

  const seen = new Set<string>();
  const clean: string[] = [];
  for (const p of paragraphs) {
    const t = p.trim();
    if (t.length < 25 || BOILERPLATE_RE.test(t)) continue;
    if (/BBC InDepth|BBC Verify|BBC Sport|newsletter|WhatsApp|YouTube channel/i.test(t)) {
      continue;
    }
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push(t);
  }

  const selected: string[] = [];
  let words = 0;
  for (const p of clean) {
    const wc = p.split(/\s+/).length;
    if (selected.length >= 14 || (selected.length >= 6 && words + wc > 680)) break;
    selected.push(p);
    words += wc;
  }
  return selected;
}

async function translateBatchZh(texts: string[]): Promise<string[]> {
  return translateManyEnToZhTw(texts, 4);
}

async function fetchLatestForFeed(feed: {
  category: NewsCategory;
  url: string;
}): Promise<NewsArticle | null> {
  try {
    const res = await fetch(feed.url, { headers: { "User-Agent": USER_AGENT } });
    if (!res.ok) return null;
    const xml = await res.text();
    let candidates = parseRssItems(xml);
    if (feed.category === "Culture") {
      const ranked = rankCultureCandidates(candidates);
      if (ranked.length > 0) candidates = ranked;
    }

    for (const item of candidates.slice(0, 6)) {
      const artRes = await fetch(item.link, {
        headers: { "User-Agent": USER_AGENT, "Accept-Language": "en-GB,en;q=0.9" },
      });
      if (!artRes.ok) continue;
      const html = await artRes.text();
      const paragraphsEn = extractParagraphsFromHtml(html);
      if (paragraphsEn.length < 4) continue;

      const pub = item.pubDate ? new Date(item.pubDate) : new Date();
      const validDate = Number.isNaN(pub.getTime()) ? new Date() : pub;
      const summaryEn = item.description || paragraphsEn[0];

      const [titleZh, summaryZh, ...paragraphsZh] = await translateBatchZh([
        item.title,
        summaryEn,
        ...paragraphsEn,
      ]);

      const wordCount = paragraphsEn
        .join(" ")
        .trim()
        .split(/\s+/)
        .filter(Boolean).length;

      const validParaZhCount = paragraphsZh.filter((z) => hasChineseChars(z)).length;
      if (
        !hasChineseChars(titleZh) ||
        validParaZhCount < Math.ceil(paragraphsEn.length * 0.8)
      ) {
        // Refuse to return untranslated English-only articles
        return null;
      }

      return {
        id: `bbc-${feed.category.toLowerCase()}-${item.slug}`,
        category: feed.category,
        // Stamp today's Taipei edition date so /news doesn't infinitely re-trigger sync
        date: getTaipeiDateKey(new Date()),
        publishedAt: validDate.toISOString(),
        titleEn: item.title,
        titleZh,
        summaryEn,
        summaryZh: hasChineseChars(summaryZh) ? summaryZh : summaryEn,
        imageUrl: item.imageUrl,
        sourceUrl: item.link,
        readMinutes: Math.max(2, Math.round(wordCount / 160)),
        wordCount,
        paragraphs: paragraphsEn.map((en, idx) => ({
          id: `p-${idx + 1}`,
          en,
          zh: hasChineseChars(paragraphsZh[idx])
            ? paragraphsZh[idx]
            : "（對照上方英文段落閱讀）",
        })),
      };
    }
  } catch {}
  return null;
}

export async function GET(request: NextRequest) {
  const force = request.nextUrl.searchParams.get("force") === "1";
  const today = getTaipeiDateKey();

  if (
    !force &&
    memCache &&
    memCache.date === today &&
    Date.now() - memCache.fetchedAt < 3 * 60 * 60 * 1000 &&
    memCache.articles.length > 0
  ) {
    return NextResponse.json(
      { date: today, articles: memCache.articles, cached: true },
      {
        headers: {
          "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=7200",
        },
      }
    );
  }

  const fetched = await Promise.all(FEEDS.map((f) => fetchLatestForFeed(f)));
  const articles = fetched.filter((a): a is NewsArticle => a !== null);

  if (articles.length > 0) {
    memCache = { date: today, fetchedAt: Date.now(), articles };
  }

  return NextResponse.json(
    { date: today, articles, cached: false },
    {
      headers: {
        "Cache-Control": force
          ? "no-store"
          : "public, s-maxage=3600, stale-while-revalidate=7200",
      },
    }
  );
}
