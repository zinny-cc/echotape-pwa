import fs from "node:fs";
import path from "node:path";

const NEWS_DIR = path.resolve("public/news");
const INDEX_PATH = path.join(NEWS_DIR, "index.json");
const DICT_PATH = path.resolve("public/dict-zh.json");
const MAX_STORED_ARTICLES = 45;

const FEEDS = [
  {
    category: "World",
    url: "https://feeds.bbci.co.uk/news/world/rss.xml",
  },
  {
    category: "Tech",
    url: "https://feeds.bbci.co.uk/news/technology/rss.xml",
  },
  {
    category: "Culture",
    url: "https://feeds.bbci.co.uk/news/entertainment_and_arts/rss.xml",
  },
];

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

function getArgInt(flag, fallback) {
  const found = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (!found) return fallback;
  const n = Number(found.split("=")[1]);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

function getTaipeiDateKey(date = new Date()) {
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

function decodeHtml(str) {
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

function cleanZh(str) {
  return str
    .replace(/([\u4e00-\u9fff，。！？、：；])\s+([\u4e00-\u9fff，。！？、：；])/g, "$1$2")
    .replace(/([\u4e00-\u9fff，。！？、：；])\s+([\u4e00-\u9fff，。！？、：；])/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

function parseRssItems(xml) {
  const items = [];
  const itemRe = /<item\b[^>]*>([\s\S]*?)<\/item>/gi;
  let m;
  while ((m = itemRe.exec(xml)) !== null) {
    const block = m[1];
    const title = decodeHtml((block.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || "");
    const link = decodeHtml((block.match(/<link>([\s\S]*?)<\/link>/i) || [])[1] || "").split("?")[0];
    const description = decodeHtml(
      (block.match(/<description>([\s\S]*?)<\/description>/i) || [])[1] || ""
    );
    const pubDate = decodeHtml((block.match(/<pubDate>([\s\S]*?)<\/pubDate>/i) || [])[1] || "");
    const thumbMatch =
      block.match(/<media:thumbnail[^>]*\burl="([^"]+)"/i) ||
      block.match(/<media:content[^>]*\burl="([^"]+)"/i);
    let imageUrl = thumbMatch ? decodeHtml(thumbMatch[1]) : undefined;
    // Upgrade small BBC RSS thumbnails (e.g. /240/) to crisp 640px editorial width
    if (imageUrl && /ichef\.bbci\.co\.uk\/ace\/standard\/\d+\//.test(imageUrl)) {
      imageUrl = imageUrl.replace(/\/ace\/standard\/\d+\//, "/ace/standard/640/");
    }

    if (!title || !link) continue;
    // Keep only genuine readable BBC News articles (skip live blogs, video/audio clips, iPlayer)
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

function extractTextFromNextData(obj, acc = []) {
  if (!obj || typeof obj !== "object") return acc;
  if (Array.isArray(obj)) {
    for (const item of obj) extractTextFromNextData(item, acc);
    return acc;
  }
  // BBC News Next.js article blocks use type: "paragraph" with model.text
  if (obj.type === "paragraph" && obj.model && typeof obj.model.text === "string") {
    const cleaned = decodeHtml(obj.model.text);
    if (cleaned.length >= 25) acc.push(cleaned);
    return acc;
  }
  for (const val of Object.values(obj)) {
    if (val && typeof val === "object") extractTextFromNextData(val, acc);
  }
  return acc;
}

const BOILERPLATE_RE =
  /^(?:image source|image caption|media caption|getty images|reuters|bbc news|sign up|subscribe|follow bbc|listen to|watch:|read more:|related topics|more on this story|this video can not be played|copyright)/i;

const CULTURE_EXCLUDE_RE =
  /\b(?:licence fee|license fee|sexual assault|sexual predator|rape|convicted|sentenced|prison|jail|court|police|arrested|speeding|driving ban|inquest|weather presenter|newsreader|prime minister|pm says|parliament|levy|lawsuit|allegations|cs spray|victims|mp\b|mps\b|government|hospital|cancer|chemo|death aged)\b/i;

const CULTURE_BOOST_RE =
  /\b(?:pop culture|culture|cultural|film|films|movie|movies|cinema|director|series|netflix|disney|hollywood|album|albums|song|songs|track|music|musician|songwriter|singer|concert|concerts|tour|band|grammy|grammys|oscar|oscars|bafta|cannes|emmy|emmys|eurovision|theatre|theater|broadway|west end|musical|exhibition|museum|gallery|painting|art|arts|artist|artists|book|books|novel|author|literature|adaptation|festival|fashion|design|designer|anime|soundtrack|box office|blockbuster|megastar|pop star|drama|comedy|comedian|actor|actress|cast|starring|release|premiere|award|awards|streaming|spotify|podcast|vinyl|charts|tv|television|documentary|legend|icon|stage|opera|ballet)\b/gi;

function rankCultureCandidates(items) {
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
  return [...pool].sort((a, b) => {
    const ta = a.pubDate ? new Date(a.pubDate).getTime() : 0;
    const tb = b.pubDate ? new Date(b.pubDate).getTime() : 0;
    return (Number.isNaN(tb) ? 0 : tb) - (Number.isNaN(ta) ? 0 : ta);
  });
}

function extractParagraphsFromHtml(html) {
  let paragraphs = [];

  // Strategy 1: BBC News __NEXT_DATA__ structured JSON (cleanest, zero nav/ads)
  const nextDataMatch = html.match(
    /<script\s+id="__NEXT_DATA__"\s+type="application\/json">([\s\S]*?)<\/script>/i
  );
  if (nextDataMatch) {
    try {
      const json = JSON.parse(nextDataMatch[1]);
      paragraphs = extractTextFromNextData(json);
    } catch {
      // Fall through to HTML parsing
    }
  }

  // Strategy 2: <article> <p> blocks fallback
  if (paragraphs.length < 4) {
    const articleHtml = (html.match(/<article\b[^>]*>([\s\S]*?)<\/article>/i) || [])[1] || html;
    const pRe = /<p\b[^>]*>([\s\S]*?)<\/p>/gi;
    const found = [];
    let m;
    while ((m = pRe.exec(articleHtml)) !== null) {
      const txt = decodeHtml(m[1].replace(/<[^>]+>/g, " "));
      if (txt.length >= 30 && !BOILERPLATE_RE.test(txt)) {
        found.push(txt);
      }
    }
    if (found.length > paragraphs.length) paragraphs = found;
  }

  // Deduplicate & filter boilerplate / photo credits / promos
  const seen = new Set();
  const clean = [];
  for (const p of paragraphs) {
    const t = p.trim();
    if (t.length < 25) continue;
    if (BOILERPLATE_RE.test(t)) continue;
    if (/BBC InDepth|BBC Verify|BBC Sport|newsletter|WhatsApp|YouTube channel/i.test(t)) continue;
    const key = t.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    clean.push(t);
  }

  // Keep a crisp, enjoyable reading length (up to 14 paragraphs, ~300-650 words)
  const selected = [];
  let words = 0;
  for (const p of clean) {
    const wc = p.split(/\s+/).length;
    if (selected.length >= 14 || (selected.length >= 6 && words + wc > 680)) break;
    selected.push(p);
    words += wc;
  }
  return selected;
}

function extractOgImage(html) {
  const m =
    html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i) ||
    html.match(/<meta[^>]+content="([^"]+)"[^>]+property="og:image"/i);
  return m ? decodeHtml(m[1]) : undefined;
}

function hasChineseChars(str) {
  return Boolean(str && /[\u4e00-\u9fff]/.test(str));
}

function isArticleMissingChinese(art) {
  if (!art) return true;
  if (!hasChineseChars(art.titleZh)) return true;
  const paras = Array.isArray(art.paragraphs) ? art.paragraphs : [];
  if (paras.length === 0) return false;
  const validZhCount = paras.filter(
    (p) => hasChineseChars(p.zh) && !String(p.zh).includes("對照上方英文")
  ).length;
  return validZhCount < Math.ceil(paras.length * 0.8);
}

async function fetchClients5Batch(texts) {
  if (texts.length === 0) return [];
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const params = new URLSearchParams();
      for (const t of texts) params.append("q", t);
      const res = await fetch(
        "https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=zh-TW",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
            "User-Agent": USER_AGENT,
          },
          body: params,
        }
      );
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length === texts.length) {
          const mapped = data.map((item) => {
            if (typeof item === "string") return cleanZh(item);
            if (Array.isArray(item) && typeof item[0] === "string") {
              return cleanZh(item[0]);
            }
            return "";
          });
          if (mapped.some((s) => hasChineseChars(s))) return mapped;
        }
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
  }
  return null;
}

async function fetchGooglePostBatch(texts) {
  if (texts.length === 0) return [];
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const joined = texts.map((t) => String(t).replace(/\n+/g, " ").trim()).join("\n\n");
      const res = await fetch(
        "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-TW&dt=t",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
            "User-Agent": USER_AGENT,
          },
          body: new URLSearchParams({ q: joined }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        const full = (data?.[0] || []).map((x) => x?.[0] ?? "").join("");
        const parts = full.split(/\n{2,}/).map(cleanZh);
        if (parts.length === texts.length && parts.some((s) => hasChineseChars(s))) {
          return parts;
        }
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 600 * (attempt + 1)));
  }
  return null;
}

async function translateSingleZh(text) {
  const trimmed = String(text || "").trim();
  if (!trimmed) return "";

  // Primary single fallback: MyMemory (ModernMT neural engine, <= 480 UTF-8 bytes)
  if (Buffer.byteLength(trimmed, "utf8") <= 480) {
    try {
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
          trimmed
        )}&langpair=en|zh-TW&de=meowtape%40users.noreply.github.com`,
        { headers: { "User-Agent": USER_AGENT } }
      );
      if (res.ok) {
        const data = await res.json();
        const t = (data?.responseData?.translatedText || "").trim();
        if (
          !data?.quotaFinished &&
          data?.responseStatus === 200 &&
          t &&
          !/MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID LANGUAGE/i.test(t) &&
          hasChineseChars(t)
        ) {
          return cleanZh(t);
        }
      }
    } catch {}
  }

  // Fallback: Google Translate single GET with User-Agent & backoff
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-TW&dt=t&q=${encodeURIComponent(trimmed)}`,
        { headers: { "User-Agent": USER_AGENT } }
      );
      if (res.ok) {
        const data = await res.json();
        const out = cleanZh((data?.[0] || []).map((x) => x?.[0] ?? "").join(""));
        if (hasChineseChars(out)) return out;
      }
    } catch {}
    await new Promise((r) => setTimeout(r, 500 * (attempt + 1)));
  }
  return "";
}

async function translateManyZh(texts) {
  const cleaned = texts.map((t) => String(t || "").trim());
  const out = new Array(cleaned.length).fill("");

  // Batch up to 8 paragraphs (~1800 chars) per request to avoid HTTP 429 on CI runners
  const chunks = [];
  let cur = [];
  let curChars = 0;
  for (let i = 0; i < cleaned.length; i++) {
    if (!cleaned[i]) continue;
    if (cur.length >= 8 || (cur.length > 0 && curChars + cleaned[i].length > 1800)) {
      chunks.push(cur);
      cur = [];
      curChars = 0;
    }
    cur.push(i);
    curChars += cleaned[i].length;
  }
  if (cur.length > 0) chunks.push(cur);

  for (const idxs of chunks) {
    const slice = idxs.map((i) => cleaned[i]);
    let translated = await fetchClients5Batch(slice);
    if (!translated) {
      translated = await fetchGooglePostBatch(slice);
    }
    if (translated) {
      for (let k = 0; k < idxs.length; k++) {
        if (hasChineseChars(translated[k])) {
          out[idxs[k]] = translated[k];
        }
      }
    }
    await new Promise((r) => setTimeout(r, 250));
  }

  // Repair any still-empty lines individually
  for (let i = 0; i < cleaned.length; i++) {
    if (cleaned[i] && !hasChineseChars(out[i])) {
      out[i] = await translateSingleZh(cleaned[i]);
      await new Promise((r) => setTimeout(r, 200));
    }
  }
  return out;
}

async function main() {
  const perCategory = getArgInt("--per-category", 1);
  const dictOnly = process.argv.includes("--dict-only");
  const repairOnly = process.argv.includes("--repair-only");
  const categoryArg = process.argv.find((a) => a.startsWith("--category="));
  const onlyCategory = categoryArg ? categoryArg.split("=")[1]?.trim().toLowerCase() : "";
  const editionDateStr = getTaipeiDateKey(new Date());
  fs.mkdirSync(NEWS_DIR, { recursive: true });

  let existingIndex = [];
  if (fs.existsSync(INDEX_PATH)) {
    try {
      existingIndex = JSON.parse(fs.readFileSync(INDEX_PATH, "utf8"));
    } catch {
      existingIndex = [];
    }
  }

  // Step 0: Auto-repair any existing stored articles that lost Chinese translations
  let repairedCount = 0;
  for (let idx = 0; idx < existingIndex.length; idx++) {
    const meta = existingIndex[idx];
    const artPath = path.join(NEWS_DIR, `${meta.id}.json`);
    if (!fs.existsSync(artPath)) continue;
    try {
      const full = JSON.parse(fs.readFileSync(artPath, "utf8"));
      if (!isArticleMissingChinese(full)) continue;
      console.log(`Repairing missing Chinese translations for ${meta.id}...`);
      const parasEn = (full.paragraphs || []).map((p) => p.en);
      const [titleZh, summaryZh, ...paragraphsZh] = await translateManyZh([
        full.titleEn,
        full.summaryEn || parasEn[0] || "",
        ...parasEn,
      ]);
      const repaired = {
        ...full,
        titleZh: hasChineseChars(titleZh) ? titleZh : full.titleZh,
        summaryZh: hasChineseChars(summaryZh) ? summaryZh : full.summaryZh,
        paragraphs: (full.paragraphs || []).map((p, pi) => ({
          ...p,
          zh: hasChineseChars(paragraphsZh[pi]) ? paragraphsZh[pi] : p.zh,
        })),
      };
      if (!isArticleMissingChinese(repaired)) {
        fs.writeFileSync(artPath, JSON.stringify(repaired, null, 2));
        existingIndex[idx] = {
          ...meta,
          titleZh: repaired.titleZh,
          summaryZh: repaired.summaryZh,
        };
        repairedCount++;
        console.log(`Repaired [${meta.category}] ${meta.id}: ${repaired.titleZh}`);
      } else {
        console.warn(`Still unable to repair ${meta.id} (translation API unavailable).`);
      }
    } catch (err) {
      console.warn(`Error repairing ${meta.id}:`, err.message);
    }
  }

  const existingIds = new Set(existingIndex.map((a) => a.id));
  const added = [];

  const targetFeeds =
    dictOnly || repairOnly
      ? []
      : onlyCategory
      ? FEEDS.filter((f) => f.category.toLowerCase() === onlyCategory)
      : FEEDS;

  for (const feed of targetFeeds) {
    // When running normal daily sync (--per-category=1), guarantee at most 1 edition per category per Taipei day
    if (
      perCategory === 1 &&
      existingIndex.some(
        (a) => a.category === feed.category && a.date === editionDateStr
      )
    ) {
      console.log(
        `Skipping BBC ${feed.category}: already have ${editionDateStr} edition.`
      );
      continue;
    }

    console.log(`Fetching BBC ${feed.category} RSS...`);
    let rssXml = "";
    try {
      const res = await fetch(feed.url, { headers: { "User-Agent": USER_AGENT } });
      if (!res.ok) {
        console.warn(`RSS HTTP ${res.status} for ${feed.category}`);
        continue;
      }
      rssXml = await res.text();
    } catch (err) {
      console.warn(`Failed to fetch RSS for ${feed.category}:`, err.message);
      continue;
    }

    let candidates = parseRssItems(rssXml);
    if (feed.category === "Culture") {
      const ranked = rankCultureCandidates(candidates);
      if (ranked.length > 0) candidates = ranked;
    }
    let pickedForCategory = 0;

    for (const item of candidates) {
      if (pickedForCategory >= perCategory) break;
      const id = `bbc-${feed.category.toLowerCase()}-${item.slug}`;
      if (existingIds.has(id) || added.some((a) => a.sourceUrl === item.link)) {
        continue;
      }

      try {
        const artRes = await fetch(item.link, {
          headers: {
            "User-Agent": USER_AGENT,
            "Accept-Language": "en-GB,en;q=0.9",
          },
        });
        if (!artRes.ok) continue;
        const html = await artRes.text();
        const paragraphsEn = extractParagraphsFromHtml(html);
        if (paragraphsEn.length < 4) {
          console.log(`Skip short/non-article ${item.slug} (${paragraphsEn.length} paras)`);
          continue;
        }

        const publishedDate = item.pubDate ? new Date(item.pubDate) : new Date();
        const validDate = Number.isNaN(publishedDate.getTime())
          ? new Date()
          : publishedDate;
        const imageUrl = item.imageUrl || extractOgImage(html);
        const summaryEn = item.description || paragraphsEn[0];

        const [titleZh, summaryZh, ...paragraphsZh] = await translateManyZh([
          item.title,
          summaryEn,
          ...paragraphsEn,
        ]);

        const paragraphs = paragraphsEn.map((en, idx) => ({
          id: `p-${idx + 1}`,
          en,
          zh: hasChineseChars(paragraphsZh[idx])
            ? paragraphsZh[idx]
            : "（對照上方英文段落閱讀）",
        }));

        const wordCount = paragraphsEn
          .join(" ")
          .trim()
          .split(/\s+/)
          .filter(Boolean).length;
        const readMinutes = Math.max(2, Math.round(wordCount / 160));

        const fullArticle = {
          id,
          category: feed.category,
          // Always stamp today's Taipei edition date so daily issues stay 1 per category per day
          date: editionDateStr,
          publishedAt: validDate.toISOString(),
          titleEn: item.title,
          titleZh: hasChineseChars(titleZh) ? titleZh : item.title,
          summaryEn,
          summaryZh: hasChineseChars(summaryZh) ? summaryZh : summaryEn,
          imageUrl,
          sourceUrl: item.link,
          readMinutes,
          wordCount,
          paragraphs,
        };

        // Never commit an untranslated English-only article into public/news/
        if (isArticleMissingChinese(fullArticle)) {
          console.warn(
            `Skip [${feed.category}] ${id}: Chinese translation failed; refusing to commit untranslated article.`
          );
          break;
        }

        fs.writeFileSync(
          path.join(NEWS_DIR, `${id}.json`),
          JSON.stringify(fullArticle, null, 2)
        );

        const { paragraphs: _omit, ...meta } = fullArticle;
        added.push({ ...meta, paragraphCount: paragraphs.length });
        existingIds.add(id);
        pickedForCategory++;
        console.log(
          `Saved [${feed.category}] ${id} (${paragraphs.length} paras, ${wordCount} words)`
        );
      } catch (err) {
        console.warn(`Error processing ${item.link}:`, err.message);
      }
    }
  }

  // Merge, sort by newest added date first then publishedAt, keep latest MAX_STORED_ARTICLES
  const merged = [...added, ...existingIndex]
    .sort((a, b) => {
      const dateCmp = String(b.date || "").localeCompare(String(a.date || ""));
      if (dateCmp !== 0) return dateCmp;
      return new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime();
    })
    .slice(0, MAX_STORED_ARTICLES);

  fs.writeFileSync(INDEX_PATH, JSON.stringify(merged, null, 2));

  // Prune old article files no longer in index.json
  const keepFiles = new Set(["index.json", ...merged.map((a) => `${a.id}.json`)]);
  for (const file of fs.readdirSync(NEWS_DIR)) {
    if (file.endsWith(".json") && !keepFiles.has(file)) {
      fs.unlinkSync(path.join(NEWS_DIR, file));
    }
  }

  // Enrich offline dictionary (public/dict-zh.json) with any unseen words from current BBC articles
  if (fs.existsSync(DICT_PATH)) {
    const dict = JSON.parse(fs.readFileSync(DICT_PATH, "utf8"));
    const unseen = new Set();
    for (const meta of merged) {
      const artPath = path.join(NEWS_DIR, `${meta.id}.json`);
      if (!fs.existsSync(artPath)) continue;
      const art = JSON.parse(fs.readFileSync(artPath, "utf8"));
      const fullText = [art.titleEn, ...(art.paragraphs || []).map((p) => p.en)].join(" ");
      for (const m of fullText.matchAll(/\b[A-Za-z][A-Za-z'-]{1,24}\b/g)) {
        const w = m[0].replace(/^['-]+|['-]+$/g, "").toLowerCase();
        if (w.length >= 2 && !dict[w]) unseen.add(w);
      }
    }
    const missingWords = Array.from(unseen).sort();
    if (missingWords.length > 0) {
      console.log(`Enriching public/dict-zh.json with ${missingWords.length} BBC news words...`);
      const CHUNK = 35;
      let addedDict = 0;
      let networkDead = false;
      for (let i = 0; i < missingWords.length && !networkDead; i += CHUNK) {
        const slice = missingWords.slice(i, i + CHUNK);
        try {
          const res = await fetch(
            `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-TW&dt=t&q=${encodeURIComponent(
              slice.join("\n")
            )}`
          );
          if (res.ok) {
            const data = await res.json();
            const lines = (data[0] || [])
              .map((x) => x[0])
              .join("")
              .split("\n")
              .map(cleanZh);
            if (lines.length === slice.length) {
              for (let k = 0; k < slice.length; k++) {
                if (lines[k] && lines[k].toLowerCase() !== slice[k]) {
                  dict[slice[k]] = lines[k];
                  addedDict++;
                }
              }
              continue;
            }
          }
        } catch {
          networkDead = true;
          console.warn("Network unavailable for dictionary enrichment; skipping.");
          break;
        }
        for (const w of slice) {
          const zh = await translateSingleZh(w);
          if (zh && zh.toLowerCase() !== w) {
            dict[w] = zh;
            addedDict++;
          }
        }
      }
      if (addedDict > 0) {
        fs.writeFileSync(DICT_PATH, JSON.stringify(dict));
        console.log(`Added ${addedDict} new words to public/dict-zh.json (total: ${Object.keys(dict).length}).`);
      }
    }
  }

  console.log(
    `BBC Sync complete! Added ${added.length} new article(s), repaired ${repairedCount} article(s); total stored: ${merged.length}.`
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
