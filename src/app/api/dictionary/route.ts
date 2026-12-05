import { NextRequest, NextResponse } from "next/server";
import {
  detectPhraseAroundWord,
  inferContextPos,
  lookupCuratedPhrase,
  type DetectedPhraseMatch,
} from "@/lib/phrases";
import { translateEnToZhTw } from "@/lib/translate";

export interface SenseItem {
  zh: string;
  en: string;
  example?: string;
}

export interface PosMeaningGroup {
  pos: string;
  zhTerms: string[];
  senses?: SenseItem[];
  enDefinitions?: string[];
  example?: string;
}

const POS_ZH: Record<string, string> = {
  noun: "n.",
  verb: "v.",
  adjective: "adj.",
  adverb: "adv.",
  pronoun: "pron.",
  preposition: "prep.",
  conjunction: "conj.",
  interjection: "interj.",
  exclamation: "interj.",
  article: "art.",
  auxiliary: "aux.",
  "phrasal verb": "phr. v.",
  phrase: "phrase",
};

function normalizePos(raw: string): string {
  const s = (raw || "").trim().toLowerCase();
  if (!s) return "word";
  if (POS_ZH[s]) return POS_ZH[s];
  if (
    s === "n." ||
    s === "v." ||
    s === "adj." ||
    s === "adv." ||
    s === "prep." ||
    s === "conj." ||
    s === "pron." ||
    s === "interj."
  ) {
    return s;
  }
  if (s.startsWith("ph.")) return "phrase";
  if (s.startsWith("vt") || s.startsWith("vi") || s.startsWith("v.") || s.startsWith("v[")) return "v.";
  if (s.startsWith("n.") || s.startsWith("n[")) return "n.";
  if (s.startsWith("adj")) return "adj.";
  if (s.startsWith("adv")) return "adv.";
  if (s.startsWith("v")) return "v.";
  if (s.startsWith("n")) return "n.";
  return s;
}

function stripHtmlTags(s: string): string {
  return s
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function sanitizeZhTerms(terms: string[], primary: string): string[] {
  const cleaned = terms
    .map((t) => t.trim())
    .filter(Boolean)
    .filter((t) => {
      // Drop ambiguous 1-char fragments like "私" or "充" when we have a clearer translation
      if (t.length === 1 && primary.length >= 2) {
        return false;
      }
      return true;
    });
  return cleaned;
}

interface GoogleMdGroup {
  pos: string;
  senses: Array<{ en: string; example?: string }>;
}

interface GoogleRichResult {
  primary: string;
  bdGroups: Array<{ pos: string; terms: string[] }>;
  mdGroups: GoogleMdGroup[];
  extraExamples: string[];
}

/**
 * Deterministic Google Translate + Oxford Dictionary (`dt=t&dt=bd&dt=md&dt=ex`) query.
 * Never returns mismatched/random headwords.
 */
async function fetchGoogleRich(
  query: string,
  includeDetails: boolean,
  signal: AbortSignal
): Promise<GoogleRichResult | null> {
  try {
    const dtParams = includeDetails ? "&dt=t&dt=bd&dt=md&dt=ex" : "&dt=t";
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-TW${dtParams}&q=${encodeURIComponent(
      query
    )}`;
    const res = await fetch(url, { signal, next: { revalidate: 86400 } });
    if (!res.ok) return null;
    const json = (await res.json()) as unknown[];

    const primary = Array.isArray(json[0])
      ? (json[0] as Array<[string]>)
          .map((seg) => seg?.[0] ?? "")
          .join("")
          .trim()
      : "";

    const bdGroups: Array<{ pos: string; terms: string[] }> = [];
    if (Array.isArray(json[1])) {
      for (const group of json[1] as Array<[string, string[]]>) {
        const shortPos = normalizePos(String(group?.[0] ?? ""));
        const terms = Array.isArray(group?.[1])
          ? group[1].filter(Boolean).slice(0, 6)
          : [];
        if (terms.length > 0) {
          bdGroups.push({ pos: shortPos, terms });
        }
      }
    }

    const mdGroups: GoogleMdGroup[] = [];
    if (Array.isArray(json[12])) {
      for (const grp of json[12] as Array<[string, Array<[string, string?, string?]>]>) {
        const shortPos = normalizePos(String(grp?.[0] ?? ""));
        const rawItems = Array.isArray(grp?.[1]) ? grp[1] : [];
        const senses: Array<{ en: string; example?: string }> = [];
        for (const item of rawItems.slice(0, 4)) {
          const en = typeof item?.[0] === "string" ? stripHtmlTags(item[0]) : "";
          const ex = typeof item?.[2] === "string" ? stripHtmlTags(item[2]) : "";
          if (
            en &&
            !/^(?:simple past|past participle|present participle|plural|third-person)\b/i.test(en) &&
            !WIKTIONARY_VARIANT_RE.test(en)
          ) {
            senses.push({ en, example: ex || undefined });
          }
        }
        if (senses.length > 0) {
          mdGroups.push({ pos: shortPos, senses });
        }
      }
    }

    const extraExamples: string[] = [];
    if (Array.isArray(json[13]) && Array.isArray((json[13] as unknown[])[0])) {
      for (const exRow of ((json[13] as unknown[])[0] as Array<[string]>).slice(0, 5)) {
        if (typeof exRow?.[0] === "string") {
          const cleanEx = stripHtmlTags(exRow[0]);
          if (cleanEx) extraExamples.push(cleanEx);
        }
      }
    }

    return { primary, bdGroups, mdGroups, extraExamples };
  } catch {
    return null;
  }
}

interface FreeDictTranslation {
  language?: { code?: string; name?: string };
  word?: string;
}

interface FreeDictEntry {
  partOfSpeech?: string;
  pronunciations?: Array<{ type?: string; text?: string }>;
  senses?: Array<{
    definition?: string;
    examples?: string[];
    translations?: FreeDictTranslation[];
  }>;
}

interface RawSenseCandidate {
  en: string;
  example?: string;
  zhHints?: string[];
}

// Pure Simplified-Chinese-only Unicode radical blocks (讠, 钅, 纟, 贝, 车, 马, 门, 鸟, 鱼)
const SIMPLIFIED_ONLY_RE =
  /[\u8ba0-\u8c36\u9485-\u9576\u7ea0-\u7f35\u8d1d-\u8d63\u8f66-\u8f99\u9a6c-\u9aa7\u95e8-\u961a\u9e1f-\u9e74\u9c7c-\u9cc6]/;

/**
 * Extract clean Traditional Chinese (`zh-TW`) terms from a Wiktionary sense's translations.
 * Wiktionary formats Mandarin pairs as "繁體 /簡體" (e.g. "聽證會 /听证会") or shared "法案".
 */
function extractWiktionaryZhTw(translations?: FreeDictTranslation[]): string[] {
  if (!Array.isArray(translations) || translations.length === 0) return [];
  const out: string[] = [];
  for (const t of translations) {
    const code = (t.language?.code ?? "").toLowerCase();
    if (code !== "cmn" && code !== "zh" && code !== "zh-tw" && code !== "zh-hant") {
      continue;
    }
    const raw = (t.word ?? "").trim();
    if (!raw) continue;
    // Take Traditional side before "/" when paired as "繁體 /簡體"
    const trad = (raw.includes("/") ? raw.split("/")[0] : raw)
      .replace(/[（(][^）)]*[）)]/g, "")
      .trim();
    // Skip 1-char ambiguous fragments (e.g. "聼", "衝", "組"), non-CJK, or Simplified-only terms
    if (trad.length < 2 || trad.length > 10) continue;
    if (!/[\u4e00-\u9fff]/.test(trad)) continue;
    if (SIMPLIFIED_ONLY_RE.test(trad)) continue;
    if (!out.includes(trad)) {
      out.push(trad);
    }
    if (out.length >= 2) break;
  }
  return out;
}

// Matches Wiktionary inflection pointers so we can resolve missing verb/noun lemmas
// (e.g. "present participle and gerund of soar" -> lemma "soar", "past participle of break" -> "break")
const WIKTIONARY_INFLECTION_RE =
  /^(?:simple past(?: and past participle)?|past participle|present participle(?: and gerund)?|third-person singular[^.]*?|plural)\s+of\s+([a-zA-Z][a-zA-Z'-]{1,30})\b/i;

// Matches spelling-variant pointers (e.g. "American standard spelling of wilful.", "US spelling of cancelled.", "Alternative form of ...")
const WIKTIONARY_VARIANT_RE =
  /^(?:(?:(?:American|US|U\.S\.|British|UK|U\.K\.|Canadian|Australian|Commonwealth|North American|Oxford|standard|nonstandard|alternative|archaic|dated|rare|chiefly\s+[a-zA-Z]+)\s+)*?(?:spelling|form|variant)\s+of)\s+([a-zA-Z][a-zA-Z'-]{1,30})\b/i;

function cleanExampleText(raw: string): string {
  return stripHtmlTags(raw)
    .replace(/\s*https?:\/\/\S+/gi, "")
    .replace(/\s+\./g, ".")
    .trim();
}

/**
 * Open Wiktionary-backed FreeDictionaryAPI (with `?translations=true`) for IPA +
 * comprehensive multi-POS senses + curated Traditional Chinese sense terms
 * (catches major secondary senses like `hearing` = 聽證會/公聽會, `cabinet` = 內閣, `bill` = 法案/帳單,
 * and figurative senses like `bruising` adj. "Wearisome, arduous.").
 */
async function fetchFreeDictionary(word: string, signal: AbortSignal) {
  if (word.includes(" ")) return null;
  try {
    const res = await fetch(
      `https://freedictionaryapi.com/api/v1/entries/en/${encodeURIComponent(
        word
      )}?translations=true`,
      {
        signal,
        headers: { "User-Agent": "MeowTapeApp/1.0" },
        next: { revalidate: 86400 },
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as { entries?: FreeDictEntry[] };
    const entries = json.entries ?? [];
    if (entries.length === 0) return null;

    let ipa = "";
    const meaningsByPos = new Map<string, RawSenseCandidate[]>();
    const inflections: Array<{ pos: string; lemma: string; isVariant?: boolean }> = [];

    for (const entry of entries) {
      if (!ipa) {
        ipa = entry.pronunciations?.find((p) => p.text)?.text ?? "";
      }
      const shortPos = normalizePos(entry.partOfSpeech || "");
      const existing = meaningsByPos.get(shortPos) ?? [];
      const withZh: RawSenseCandidate[] = [];
      const withoutZh: RawSenseCandidate[] = [];

      for (const s of (entry.senses || []).slice(0, 15)) {
        const def = s.definition?.trim();
        if (!def) continue;
        // Capture inflection lemma (e.g. soaring v. -> soar) or US/UK spelling variant (willful -> wilful)
        const inflMatch = def.match(WIKTIONARY_INFLECTION_RE);
        const variantMatch = !inflMatch ? def.match(WIKTIONARY_VARIANT_RE) : null;
        if (inflMatch || variantMatch) {
          const lemma = ((inflMatch || variantMatch)![1] ?? "").toLowerCase().trim();
          if (
            lemma &&
            lemma !== word.toLowerCase() &&
            !inflections.some((x) => x.pos === shortPos && x.lemma === lemma)
          ) {
            inflections.push({ pos: shortPos, lemma, isVariant: Boolean(variantMatch) });
          }
          continue;
        }
        if (/^(simple past|past participle|present participle|plural of|third-person)/i.test(def)) {
          continue;
        }
        // Skip obsolete/archaic/dialect clutter
        if (/^\((archaic|obsolete|dated|dialect|informal,\s*dated)\b/i.test(def)) {
          continue;
        }
        const zhHints = extractWiktionaryZhTw(s.translations);
        const cleanedEx = s.examples?.[0] ? cleanExampleText(s.examples[0]) : "";
        const candidate: RawSenseCandidate = {
          en: def,
          example: cleanedEx || undefined,
          zhHints: zhHints.length > 0 ? zhHints : undefined,
        };
        if (zhHints.length > 0) {
          withZh.push(candidate);
        } else {
          withoutZh.push(candidate);
        }
      }

      // Prioritize senses with curated Chinese translations (major distinct meanings) first!
      const merged = [...existing, ...withZh, ...withoutZh].slice(0, 8);
      if (merged.length > 0) {
        meaningsByPos.set(shortPos, merged);
      }
    }

    return { ipa, meaningsByPos, inflections };
  } catch {
    return null;
  }
}

/**
 * Batch-translate English sense definitions into Traditional Chinese (`zh-TW`)
 * in a single fast call (~120ms), strictly preserving 1-to-1 line alignment.
 */
async function batchTranslateEnToZhTw(
  lines: string[],
  signal: AbortSignal
): Promise<string[]> {
  if (lines.length === 0) return [];
  const safeLines = lines.map((l) => l.replace(/\r?\n+/g, " ").trim());
  const joined = safeLines.join("\n");

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-TW&dt=t&q=${encodeURIComponent(
      joined
    )}`;
    const res = await fetch(url, { signal, next: { revalidate: 86400 } });
    if (!res.ok) return safeLines.map(() => "");
    const json = (await res.json()) as unknown[];
    if (!Array.isArray(json[0])) return safeLines.map(() => "");
    const translated = (json[0] as Array<[string]>)
      .map((seg) => seg?.[0] ?? "")
      .join("");
    const out = translated.split("\n").map((s) => s.trim());
    if (out.length === safeLines.length) {
      return out;
    }
    return safeLines.map(() => "");
  } catch {
    return safeLines.map(() => "");
  }
}

function isValidHeadwordMatch(returnedHw: string, query: string): boolean {
  const hw = returnedHw.toLowerCase().trim();
  const q = query.toLowerCase().trim();
  if (!hw || !q) return false;
  if (hw === q) return true;
  // Allow valid English inflection -> lemma match (e.g. "smuggled" -> "smuggle", "grilling" -> "grill")
  if (q.startsWith(hw.slice(0, Math.max(3, hw.length - 1))) && Math.abs(q.length - hw.length) <= 4) {
    return true;
  }
  return false;
}

/**
 * Fetch authentic Taiwan Traditional Chinese (繁體中文) multi-POS meanings from
 * Yahoo Taiwan Dictionary (`tw.dictionary.search.yahoo.com`), verifying the
 * returned headword strictly matches the queried word or its lemma.
 */
async function fetchYahooTwDict(
  query: string,
  signal: AbortSignal,
  depth = 0
): Promise<Array<{ pos: string; terms: string[] }> | null> {
  try {
    const url = `https://tw.dictionary.search.yahoo.com/search?p=${encodeURIComponent(
      query
    )}`;
    const res = await fetch(url, {
      signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "zh-TW,zh;q=0.9,en;q=0.8",
      },
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const html = await res.text();

    // Verify headword matches our query (prevents any redirect/fuzzy mismatch)
    const hwMatch = html.match(/class="fz-24 fw-500 c-black lh-24"[^>]*>([\s\S]*?)<\/span>/);
    const returnedHw = hwMatch ? stripHtmlTags(hwMatch[1]) : "";
    if (!isValidHeadwordMatch(returnedHw, query)) {
      return null;
    }

    const pairRe =
      /class="pos_button[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<div class="fz-16 fl-l dictionaryExplanation"[^>]*>([\s\S]*?)<\/div>/g;
    const groups: Array<{ pos: string; terms: string[] }> = [];
    let variantRedirect = "";
    let m: RegExpExecArray | null;
    while ((m = pairRe.exec(html)) !== null) {
      const pos = normalizePos(stripHtmlTags(m[1]));
      const rawExp = stripHtmlTags(m[2]);
      // Skip Yahoo cross-reference stub rows like `pp ▶break`
      if (!rawExp || pos === "pp" || pos === "pt" || rawExp.startsWith("▶")) continue;

      // Detect US->UK spelling cross-references (e.g. `willful` -> `wilful`, `skeptical` -> `sceptical`, `color` -> `colour`)
      const bareAscii = rawExp.replace(/^[=▶\s]+/, "").trim();
      if (/^[a-zA-Z][a-zA-Z'-]{1,30}$/.test(bareAscii)) {
        if (!variantRedirect && bareAscii.toLowerCase() !== query.toLowerCase()) {
          variantRedirect = bareAscii.toLowerCase();
        }
        continue;
      }

      const terms = rawExp
        .split(/[;；,，]+/)
        .map((t) => t.trim())
        // Keep only actual Chinese explanations (never leak raw ASCII cross-references into zhTerms)
        .filter((t) => /[\u4e00-\u9fff]/.test(t));
      if (terms.length === 0) continue;
      const existing = groups.find((g) => g.pos === pos);
      if (existing) {
        for (const t of terms) {
          if (!existing.terms.includes(t)) existing.terms.push(t);
        }
      } else {
        groups.push({ pos, terms });
      }
    }

    // Follow Yahoo's US->UK spelling variant redirect once (e.g. willful -> wilful, skeptical -> sceptical)
    if (groups.length === 0 && variantRedirect && depth === 0) {
      return fetchYahooTwDict(variantRedirect, signal, 1);
    }

    return groups.length > 0 ? groups : null;
  } catch {
    return null;
  }
}

/**
 * Lightweight stemmer for sense deduplication ("perceiving" <-> "perceive", "sounds" <-> "sound").
 */
function lightStem(token: string): string {
  let t = token;
  if (t.length > 5 && t.endsWith("ing")) t = t.slice(0, -3);
  else if (t.length > 4 && t.endsWith("ed")) t = t.slice(0, -2);
  else if (t.length > 4 && t.endsWith("es")) t = t.slice(0, -2);
  else if (t.length > 3 && t.endsWith("s")) t = t.slice(0, -1);
  if (t.length > 4 && t.endsWith("e")) t = t.slice(0, -1);
  return t;
}

/**
 * Check if a candidate English definition is near-duplicate of an already collected sense.
 */
function isNearDuplicateSense(existingEn: string[], candidate: string): boolean {
  const STOP = new Set([
    "that",
    "this",
    "which",
    "from",
    "with",
    "into",
    "about",
    "being",
    "having",
    "used",
    "sense",
    "faculty",
    "ability",
    "act",
    "action",
    "process",
    "state",
    "something",
    "someone",
  ]);
  const norm = (s: string) =>
    s
      .replace(/^\([^)]*\)\s*/g, "")
      .toLowerCase()
      .replace(/[^a-z\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  const toStems = (s: string) =>
    new Set(
      s
        .split(" ")
        .filter((t) => t.length > 3 && !STOP.has(t))
        .map(lightStem)
        .filter((t) => t.length >= 3)
    );

  const cNorm = norm(candidate);
  const cTokens = toStems(cNorm);

  for (const e of existingEn) {
    const eNorm = norm(e);
    if (eNorm === cNorm) return true;
    // Ultra-short tautological gloss like "That bruises." when "causing a bruise or bruises." exists
    if (cNorm.split(" ").length <= 3 && cTokens.size > 0) {
      const allCovered = Array.from(cTokens).every((t) => eNorm.includes(t.slice(0, 4)));
      if (allCovered) return true;
    }
    if (cTokens.size >= 2) {
      const eTokens = toStems(eNorm);
      if (eTokens.size === 0) continue;
      let overlap = 0;
      cTokens.forEach((t) => {
        if (eTokens.has(t)) overlap++;
      });
      if (overlap / Math.min(cTokens.size, eTokens.size) >= 0.65) {
        return true;
      }
    }
  }
  return false;
}

export async function GET(request: NextRequest) {
  const rawWord = request.nextUrl.searchParams.get("word") ?? "";
  const context = (request.nextUrl.searchParams.get("context") ?? "").trim();

  // Preserve spaces so multi-word phrases like "rein them in" or "behind closed doors" work
  const query = rawWord
    .replace(/[’‘]/g, "'")
    .replace(/[^a-zA-Z\s'-]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/^['-]+|['-]+$/g, "")
    .trim()
    .toLowerCase();

  if (!query) {
    return NextResponse.json({ error: "Missing word parameter" }, { status: 400 });
  }

  const isPhraseQuery = query.includes(" ");
  const curatedPhrase = isPhraseQuery ? lookupCuratedPhrase(query) : null;
  const detectedPhrase: DetectedPhraseMatch | null =
    !isPhraseQuery && context ? detectPhraseAroundWord(context, query) : null;
  const contextPosHint = !isPhraseQuery && context ? inferContextPos(context, query) : null;

  const lookupQuery = curatedPhrase ? curatedPhrase.phrase : query;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);

  try {
    const [yahooGroups, googleResult, freeDictResult, contextZh] = await Promise.all([
      fetchYahooTwDict(lookupQuery, controller.signal),
      fetchGoogleRich(lookupQuery, true, controller.signal),
      !isPhraseQuery
        ? fetchFreeDictionary(query, controller.signal)
        : Promise.resolve(null),
      context && context.length <= 260
        ? translateEnToZhTw(context, controller.signal)
        : Promise.resolve(""),
    ]);

    // Build per-POS sense collections combining Yahoo TW (authoritative zh-TW figurative meanings)
    // + Oxford (Google `dt=md`) + Wiktionary (`freedictionaryapi.com?translations=true`)
    const rawPosSenses = new Map<
      string,
      {
        zhTerms: string[];
        rawSenses: RawSenseCandidate[];
      }
    >();

    const getBucket = (pos: string) => {
      let b = rawPosSenses.get(pos);
      if (!b) {
        b = { zhTerms: [], rawSenses: [] };
        rawPosSenses.set(pos, b);
      }
      return b;
    };

    // 0. Native Taiwan Traditional Chinese meanings from Yahoo Dictionary (e.g. bruising adj. "激烈的、令人受到傷害的")
    if (yahooGroups) {
      for (const g of yahooGroups) {
        const bucket = getBucket(g.pos);
        for (const t of g.terms) {
          if (!bucket.zhTerms.includes(t)) bucket.zhTerms.push(t);
        }
      }
    }

    // 1. Oxford senses from Google `dt=md` (clean, high-frequency learner senses first!)
    if (googleResult) {
      for (const g of googleResult.mdGroups) {
        const bucket = getBucket(g.pos);
        for (const s of g.senses) {
          if (bucket.rawSenses.length < 5) {
            bucket.rawSenses.push(s);
          }
        }
      }
    }

    // 2. Supplement with Wiktionary senses & curated zh-TW translations (`freedictionaryapi.com`)
    if (freeDictResult) {
      for (const [posKey, senses] of freeDictResult.meaningsByPos.entries()) {
        const bucket = getBucket(posKey);
        for (const s of senses) {
          // Always harvest curated Wiktionary zh-TW terms (e.g. "聽證會", "公聽會", "內閣", "法案")
          if (s.zhHints) {
            for (const hint of s.zhHints) {
              if (!bucket.zhTerms.includes(hint)) {
                bucket.zhTerms.push(hint);
              }
            }
          }
          if (bucket.rawSenses.length >= 5) continue;
          const existingEn = bucket.rawSenses.map((x) => x.en);
          if (!isNearDuplicateSense(existingEn, s.en)) {
            bucket.rawSenses.push(s);
          }
        }
      }
    }

    // 2.5. Resolve missing inflected POS or US/UK spelling variant from its base lemma!
    // e.g. "was soaring" -> `soaring` [v.] present participle of `soar`
    // e.g. "willful" -> `willful` [adj.] American standard spelling of `wilful`
    let resolvedIpa = freeDictResult?.ipa || "";
    if (!isPhraseQuery && freeDictResult && freeDictResult.inflections.length > 0) {
      const needsResolution = (inf: { pos: string; lemma: string; isVariant?: boolean }) =>
        !rawPosSenses.has(inf.pos) ||
        (inf.isVariant && (rawPosSenses.get(inf.pos)?.rawSenses.length ?? 0) === 0);

      const missingInflection =
        freeDictResult.inflections.find(
          (inf) => inf.pos === contextPosHint && needsResolution(inf)
        ) ??
        freeDictResult.inflections.find(needsResolution);

      if (missingInflection) {
        const [lemmaYahoo, lemmaGoogle, lemmaFreeDict] = await Promise.all([
          fetchYahooTwDict(missingInflection.lemma, controller.signal),
          fetchGoogleRich(missingInflection.lemma, true, controller.signal),
          fetchFreeDictionary(missingInflection.lemma, controller.signal),
        ]);
        const targetPos = missingInflection.pos;
        const bucket = getBucket(targetPos);

        // Same-word spelling variants (willful <-> wilful) share exact pronunciation!
        if (missingInflection.isVariant && !resolvedIpa && lemmaFreeDict?.ipa) {
          resolvedIpa = lemmaFreeDict.ipa;
        }

        if (lemmaYahoo) {
          for (const g of lemmaYahoo) {
            if (g.pos !== targetPos) continue;
            for (const t of g.terms) {
              if (!bucket.zhTerms.includes(t)) bucket.zhTerms.push(t);
            }
          }
        }
        if (lemmaGoogle) {
          for (const g of lemmaGoogle.mdGroups) {
            if (g.pos !== targetPos) continue;
            for (const s of g.senses) {
              if (bucket.rawSenses.length < 5) {
                bucket.rawSenses.push(s);
              }
            }
          }
        }
        if (lemmaFreeDict) {
          const lemmaSenses = lemmaFreeDict.meaningsByPos.get(targetPos) ?? [];
          for (const s of lemmaSenses) {
            if (s.zhHints) {
              for (const hint of s.zhHints) {
                if (!bucket.zhTerms.includes(hint)) bucket.zhTerms.push(hint);
              }
            }
            if (bucket.rawSenses.length >= 5) continue;
            const existingEn = bucket.rawSenses.map((x) => x.en);
            if (!isNearDuplicateSense(existingEn, s.en)) {
              bucket.rawSenses.push(s);
            }
          }
        }
        if (bucket.zhTerms.length === 0 && lemmaGoogle?.primary) {
          bucket.zhTerms.push(lemmaGoogle.primary);
        }
        if (bucket.zhTerms.length === 0 && bucket.rawSenses.length === 0) {
          rawPosSenses.delete(targetPos);
        }
      }
    }

    // 3. Attach Google `dt=bd` Chinese terms ONLY when clean (or when a POS has no Oxford/Wiktionary senses yet)
    if (googleResult) {
      for (const g of googleResult.bdGroups) {
        const safeTerms = sanitizeZhTerms(g.terms, googleResult.primary);
        if (safeTerms.length === 0 && !rawPosSenses.has(g.pos)) {
          // e.g. smuggled adj. had only ["私"] -> use primary "走私的"
          if (googleResult.primary) {
            getBucket(g.pos).zhTerms.push(googleResult.primary);
          }
          continue;
        }
        const bucket = getBucket(g.pos);
        // Only merge `dt=bd` terms into a POS if it has no Oxford/Wiktionary senses (avoids archaic `消弧`/`馳突` clutter!)
        if (bucket.rawSenses.length === 0) {
          for (const t of safeTerms.slice(0, 4)) {
            if (!bucket.zhTerms.includes(t)) bucket.zhTerms.push(t);
          }
        }
      }
    }

    // Attach unused Oxford `dt=ex` examples (like "a bruising congressional battle over public spending")
    if (googleResult && googleResult.extraExamples.length > 0) {
      const usedExamples = new Set<string>();
      for (const b of rawPosSenses.values()) {
        for (const s of b.rawSenses) {
          if (s.example) usedExamples.add(s.example.toLowerCase());
        }
      }
      const unused = googleResult.extraExamples.filter(
        (ex) => !usedExamples.has(ex.toLowerCase())
      );
      if (unused.length > 0) {
        for (const b of rawPosSenses.values()) {
          for (const s of b.rawSenses) {
            if (!s.example && unused.length > 0) {
              s.example = unused.shift();
            }
          }
        }
      }
    }

    // 4. Rank POS groups so contextPosHint (or a POS matching `contextZh`) appears FIRST before translating
    let orderedEntries = Array.from(rawPosSenses.entries());
    if (contextPosHint && orderedEntries.length > 1) {
      orderedEntries = [
        ...orderedEntries.filter(([pos]) => pos === contextPosHint),
        ...orderedEntries.filter(([pos]) => pos !== contextPosHint),
      ];
    } else if (contextZh && orderedEntries.length > 1) {
      const matchesContextZh = (terms: string[]) =>
        terms.some((t) => t.length >= 2 && contextZh.includes(t));
      orderedEntries = [
        ...orderedEntries.filter(([, b]) => matchesContextZh(b.zhTerms)),
        ...orderedEntries.filter(([, b]) => !matchesContextZh(b.zhTerms)),
      ];
    }
    orderedEntries = orderedEntries.slice(0, 4);

    // 5. Batch-translate all collected English sense definitions into Traditional Chinese in 1 fast call!
    const enBatch: string[] = [];
    const sensePointer: Array<{ entryIdx: number; senseIdx: number }> = [];
    orderedEntries.forEach(([, bucket], entryIdx) => {
      bucket.rawSenses.forEach((s, senseIdx) => {
        if (enBatch.length < 15) {
          enBatch.push(s.en);
          sensePointer.push({ entryIdx, senseIdx });
        }
      });
    });

    const zhBatch = await batchTranslateEnToZhTw(enBatch, controller.signal);
    clearTimeout(timer);

    const translatedLookup = new Map<string, string>();
    sensePointer.forEach((ptr, i) => {
      translatedLookup.set(`${ptr.entryIdx}:${ptr.senseIdx}`, zhBatch[i] || "");
    });

    // Build final structured multi-POS `meanings` with context-aware term & sense promotion
    const meanings: PosMeaningGroup[] = orderedEntries.map(([pos, bucket], entryIdx) => {
      const enrichedSenses: Array<SenseItem & { _matchedContext: boolean }> =
        bucket.rawSenses.map((s, senseIdx) => {
          const translatedDef = translatedLookup.get(`${entryIdx}:${senseIdx}`) || "";
          const hints = s.zhHints ?? [];
          const missingHints = hints.filter((h) => !translatedDef.includes(h));
          let zhText = translatedDef;
          if (missingHints.length > 0) {
            // Put any context-matched hint first (e.g. "聽證會、公聽會 — ...")
            const sortedHints = contextZh
              ? [
                  ...missingHints.filter((h) => contextZh.includes(h)),
                  ...missingHints.filter((h) => !contextZh.includes(h)),
                ]
              : missingHints;
            zhText = translatedDef
              ? `${sortedHints.join("、")} — ${translatedDef}`
              : sortedHints.join("、");
          }
          const matchedContext = Boolean(
            contextZh &&
              (hints.some((h) => h.length >= 2 && contextZh.includes(h)) ||
                bucket.zhTerms.some(
                  (t) => t.length >= 2 && contextZh.includes(t) && zhText.includes(t)
                ))
          );
          return {
            zh: zhText,
            en: s.en,
            example: s.example,
            _matchedContext: matchedContext,
          };
        });

      // Promote senses matching `contextZh` to #1 so the learner immediately sees the contextual sense!
      const orderedSenses: SenseItem[] = (
        contextZh
          ? [
              ...enrichedSenses.filter((s) => s._matchedContext),
              ...enrichedSenses.filter((s) => !s._matchedContext),
            ]
          : enrichedSenses
      ).map(({ zh: sZh, en, example }) => ({ zh: sZh, en, example }));

      // Include Google's crisp `primary` translation on the first matching POS headline when helpful
      let zhTerms = [...bucket.zhTerms];
      if (
        entryIdx === 0 &&
        googleResult?.primary &&
        !zhTerms.includes(googleResult.primary) &&
        googleResult.primary.toLowerCase() !== lookupQuery
      ) {
        // Put primary as crisp headline ONLY if it doesn't contradict an adjective/verb context mismatch
        // (e.g. for `extinction` n. -> "滅絕"; skip `瘀青` headline when top POS is `adj.` for `bruising`)
        const primaryMatchesTopPos =
          !contextPosHint ||
          orderedEntries.length === 1 ||
          (pos === "n." && !googleResult.primary.endsWith("的")) ||
          (pos === "adj." && googleResult.primary.endsWith("的")) ||
          (pos === "v." && !googleResult.primary.endsWith("的"));
        if (primaryMatchesTopPos) {
          zhTerms.unshift(googleResult.primary);
        }
      }

      // Order zhTerms: 1) exact matches in `contextZh` FIRST (longest first),
      // 2) concise 2-4 char dictionary headwords ahead of long 5+ char descriptive glosses
      const contextMatches = contextZh
        ? zhTerms
            .filter((t) => t.length >= 2 && contextZh.includes(t))
            .sort((a, b) => b.length - a.length)
        : [];
      const restTerms = zhTerms.filter((t) => !contextMatches.includes(t));
      const conciseRest = restTerms.filter((t) => t.length <= 4);
      const longRest = restTerms.filter((t) => t.length > 4);
      zhTerms = [...contextMatches, ...conciseRest, ...longRest];

      return {
        pos,
        zhTerms,
        senses: orderedSenses.length > 0 ? orderedSenses : undefined,
        enDefinitions:
          orderedSenses.length === 0 ? undefined : orderedSenses.map((s) => s.en),
        example: orderedSenses.find((s) => s.example)?.example,
      };
    });

    // Build full multi-POS Traditional Chinese summary for complete Vocab Book study
    // (article's contextual POS & contextual meaning placed FIRST so VocabQuiz extracts it cleanly!)
    let zh = "";
    let pos = isPhraseQuery ? "phrase" : contextPosHint || "word";

    if (curatedPhrase) {
      zh = curatedPhrase.zh;
      pos = curatedPhrase.pos;
    } else if (meanings.length > 0) {
      const top = meanings[0];
      pos = top.pos || pos;
      const summarizeGroup = (g: PosMeaningGroup) => {
        if (g.zhTerms.length > 0) return g.zhTerms.slice(0, 5).join("、");
        if (g.senses && g.senses.length > 0) {
          return g.senses
            .map((s) => s.zh)
            .filter(Boolean)
            .slice(0, 2)
            .join("；");
        }
        return "";
      };
      const segments = meanings
        .slice(0, 4)
        .map((m) => {
          const sum = summarizeGroup(m);
          return sum ? `${m.pos} ${sum}` : "";
        })
        .filter(Boolean);
      if (segments.length > 0) {
        zh = segments.join(" ｜ ");
      } else if (googleResult?.primary) {
        zh = googleResult.primary;
      }
    } else if (googleResult?.primary) {
      zh = googleResult.primary;
    }

    const firstWithEn = meanings.find((m) => m.enDefinitions && m.enDefinitions.length > 0);
    const firstWithEx = meanings.find((m) => m.example);

    return NextResponse.json({
      word: curatedPhrase ? curatedPhrase.phrase : query,
      surfaceQuery: query,
      ipa: resolvedIpa,
      pos,
      zh,
      contextPosHint: contextPosHint || undefined,
      contextZh: contextZh || "",
      meanings,
      enDefinition: firstWithEn?.enDefinitions?.[0] || "",
      example: firstWithEx?.example || "",
      detectedPhrase,
      isPhrase: isPhraseQuery || Boolean(curatedPhrase),
      online: Boolean(yahooGroups || googleResult || freeDictResult || curatedPhrase),
    });
  } catch {
    clearTimeout(timer);
    return NextResponse.json({
      word: curatedPhrase ? curatedPhrase.phrase : query,
      surfaceQuery: query,
      ipa: "",
      pos: curatedPhrase?.pos || (isPhraseQuery ? "phrase" : "word"),
      zh: curatedPhrase?.zh || "",
      contextPosHint: contextPosHint || undefined,
      contextZh: "",
      meanings: [],
      enDefinition: "",
      example: "",
      detectedPhrase,
      isPhrase: isPhraseQuery || Boolean(curatedPhrase),
      online: Boolean(curatedPhrase),
    });
  }
}
