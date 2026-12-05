import { NextRequest, NextResponse } from "next/server";
import {
  detectPhraseAroundWord,
  inferContextPos,
  lookupCuratedPhrase,
  type DetectedPhraseMatch,
} from "@/lib/phrases";

export interface PosMeaningGroup {
  pos: string;
  zhTerms: string[];
  enDefinitions?: string[];
  example?: string;
  exampleZh?: string;
}

export interface RelatedPhraseItem {
  phrase: string;
  zh: string;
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
  if (s === "n." || s === "v." || s === "adj." || s === "adv." || s === "prep." || s === "conj." || s === "pron." || s === "interj.") {
    return s;
  }
  if (s.startsWith("vt") || s.startsWith("vi") || s.startsWith("v-") || s.startsWith("v ")) return "v.";
  if (s.startsWith("n-") || s.startsWith("n ")) return "n.";
  if (s.startsWith("adj")) return "adj.";
  if (s.startsWith("adv")) return "adv.";
  if (s.includes("phrasal")) return "phr. v.";
  if (s.includes("phrase") || s.includes("idiom")) return "phrase";
  if (s.startsWith("prep")) return "prep.";
  if (s.startsWith("conj")) return "conj.";
  if (s.startsWith("pron")) return "pron.";
  if (s.startsWith("det") || s.startsWith("art")) return "det.";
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

function polishZhBrackets(s: string): string {
  return s
    .replace(/<([^>]{1,10})>/g, "〈$1〉")
    .replace(/（/g, "（")
    .replace(/）/g, "）")
    .trim();
}

/**
 * Split a Collins `tran` like:
 *   "In a <b>bruising</b> battle, people fight aggressively. 十分激烈的"
 * into `{ enDef, zhGloss }`.
 */
function splitCollinsTran(rawTran: string): { enDef: string; zhGloss: string } {
  const clean = stripHtmlTags(rawTran);
  if (!clean) return { enDef: "", zhGloss: "" };

  // Find the first CJK character
  const cjkIdx = clean.search(/[\u4e00-\u9fff]/);
  if (cjkIdx === -1) {
    return { enDef: clean, zhGloss: "" };
  }
  if (cjkIdx === 0) {
    return { enDef: "", zhGloss: clean };
  }

  // Sometimes a parenthetical Chinese tag like "(置于火上的) 烤架" starts with "(" right before CJK
  let splitIdx = cjkIdx;
  const before = clean.slice(0, cjkIdx);
  const parenStart = before.lastIndexOf("(");
  if (parenStart !== -1 && before.slice(parenStart).trim() === "(") {
    splitIdx = parenStart;
  }

  const enDef = clean.slice(0, splitIdx).trim();
  const zhGloss = clean.slice(splitIdx).trim();
  return { enDef, zhGloss };
}

/**
 * Batch convert Simplified Chinese lines to Taiwan-natural Traditional Chinese
 * in a single lightweight Google Translate call (~100ms).
 */
async function convertZhCnToTw(
  lines: string[],
  signal: AbortSignal
): Promise<string[]> {
  if (lines.length === 0) return [];
  // Normalize internal newlines so 1-to-1 line count is strictly preserved
  const safeLines = lines.map((l) => l.replace(/\r?\n+/g, " ").trim());
  const joined = safeLines.join("\n");
  if (!/[\u4e00-\u9fff]/.test(joined)) return safeLines;

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=zh-CN&tl=zh-TW&dt=t&q=${encodeURIComponent(
      joined
    )}`;
    const res = await fetch(url, { signal, next: { revalidate: 86400 } });
    if (!res.ok) return safeLines;
    const json = (await res.json()) as unknown[];
    if (!Array.isArray(json[0])) return safeLines;
    const translated = (json[0] as Array<[string]>)
      .map((seg) => seg?.[0] ?? "")
      .join("");
    const out = translated.split("\n");
    if (out.length === safeLines.length) {
      return out.map((line, i) => polishZhBrackets(line || safeLines[i]));
    }
    return safeLines.map(polishZhBrackets);
  } catch {
    return safeLines.map(polishZhBrackets);
  }
}

interface YoudaoCollinsItem {
  pos: string;
  enDef: string;
  zhGloss: string;
  exampleEn: string;
  exampleZh: string;
}

interface YoudaoResult {
  ipa: string;
  ecGroups: Array<{ pos: string; senses: string[] }>;
  collinsItems: YoudaoCollinsItem[];
  relatedPhrases: RelatedPhraseItem[];
}

/**
 * Fetch rich multi-POS + figurative learner's dictionary data (EC + Collins COBUILD + common phrases).
 */
async function fetchYoudaoRich(
  query: string,
  signal: AbortSignal
): Promise<YoudaoResult | null> {
  try {
    const url = `https://dict.youdao.com/jsonapi_s?doctype=json&jsonversion=4&le=en&q=${encodeURIComponent(
      query
    )}`;
    const res = await fetch(url, {
      signal,
      headers: { "User-Agent": "Mozilla/5.0" },
      next: { revalidate: 86400 },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as Record<string, unknown>;

    const ecWord = (data.ec as { word?: Record<string, unknown> } | undefined)?.word;
    const usphone = typeof ecWord?.usphone === "string" ? ecWord.usphone.trim() : "";
    const ukphone = typeof ecWord?.ukphone === "string" ? ecWord.ukphone.trim() : "";
    const ipaRaw = usphone || ukphone;
    const ipa = ipaRaw ? (ipaRaw.startsWith("/") ? ipaRaw : `/${ipaRaw}/`) : "";

    const ecGroups: Array<{ pos: string; senses: string[] }> = [];
    const rawTrs = Array.isArray(ecWord?.trs)
      ? (ecWord.trs as Array<{ pos?: string; tran?: string }>)
      : [];

    for (const tr of rawTrs) {
      const tran = (tr.tran || "").trim();
      if (!tran) continue;
      // Skip proper-name / surname noise like "【名】 （Telling）特林（人名）"
      if (tran.startsWith("【名】") || tran.includes("（人名）")) continue;

      const pos = normalizePos(tr.pos || "");
      // Split distinct meanings separated by semicolons so every sense stands out cleanly
      const senses = tran
        .split(/[;；]+/)
        .map((s) => polishZhBrackets(s.trim()))
        .filter(Boolean);

      if (senses.length > 0) {
        const existing = ecGroups.find((g) => g.pos === pos);
        if (existing) {
          for (const s of senses) {
            if (!existing.senses.includes(s)) existing.senses.push(s);
          }
        } else {
          ecGroups.push({ pos, senses });
        }
      }
    }

    const collinsItems: YoudaoCollinsItem[] = [];
    const collinsEntries = (
      data.collins as {
        collins_entries?: Array<{
          entries?: {
            entry?: Array<{
              tran_entry?: Array<{
                pos_entry?: { pos?: string };
                tran?: string;
                exam_sents?: {
                  sent?: Array<{ eng_sent?: string; chn_sent?: string }>;
                };
              }>;
            }>;
          };
        }>;
      } | undefined
    )?.collins_entries;

    if (Array.isArray(collinsEntries)) {
      for (const ce of collinsEntries.slice(0, 1)) {
        const entries = ce.entries?.entry ?? [];
        for (const ent of entries.slice(0, 6)) {
          const te = ent.tran_entry?.[0];
          if (!te?.tran) continue;
          const pos = normalizePos(te.pos_entry?.pos || "");
          const { enDef, zhGloss } = splitCollinsTran(te.tran);
          const sent = te.exam_sents?.sent?.[0];
          const exampleEn = sent?.eng_sent ? stripHtmlTags(sent.eng_sent) : "";
          const exampleZh = sent?.chn_sent ? stripHtmlTags(sent.chn_sent) : "";
          if (enDef || zhGloss) {
            collinsItems.push({ pos, enDef, zhGloss, exampleEn, exampleZh });
          }
        }
      }
    }

    const relatedPhrases: RelatedPhraseItem[] = [];
    const rawPhrs = (
      data.phrs as { phrs?: Array<{ headword?: string; translation?: string }> } | undefined
    )?.phrs;
    if (Array.isArray(rawPhrs)) {
      for (const p of rawPhrs.slice(0, 6)) {
        const hw = (p.headword || "").trim();
        const zh = (p.translation || "").trim();
        if (!hw || !zh || hw.toLowerCase() === query.toLowerCase()) continue;
        // Prefer concise idioms/collocations (2..4 words)
        const wc = hw.split(/\s+/).length;
        if (wc >= 2 && wc <= 4) {
          relatedPhrases.push({ phrase: hw, zh });
        }
        if (relatedPhrases.length >= 4) break;
      }
    }

    if (ecGroups.length === 0 && collinsItems.length === 0) {
      return null;
    }

    // Batch-convert all Simplified Chinese strings to Taiwan Traditional Chinese in 1 call
    const cnBucket: string[] = [];
    const ecSenseIndices: Array<number[]> = [];
    for (const g of ecGroups) {
      const idxs: number[] = [];
      for (const s of g.senses) {
        idxs.push(cnBucket.length);
        cnBucket.push(s);
      }
      ecSenseIndices.push(idxs);
    }

    const collinsIdxMap: Array<{ zhIdx: number; exIdx: number }> = [];
    for (const c of collinsItems) {
      const zhIdx = c.zhGloss ? cnBucket.length : -1;
      if (c.zhGloss) cnBucket.push(c.zhGloss);
      const exIdx = c.exampleZh ? cnBucket.length : -1;
      if (c.exampleZh) cnBucket.push(c.exampleZh);
      collinsIdxMap.push({ zhIdx, exIdx });
    }

    const phrIdxMap: number[] = [];
    for (const p of relatedPhrases) {
      phrIdxMap.push(cnBucket.length);
      cnBucket.push(p.zh);
    }

    const twBucket = await convertZhCnToTw(cnBucket, signal);

    ecGroups.forEach((g, gi) => {
      g.senses = ecSenseIndices[gi].map((idx) => twBucket[idx] ?? g.senses[0]);
    });
    collinsItems.forEach((c, ci) => {
      const { zhIdx, exIdx } = collinsIdxMap[ci];
      if (zhIdx !== -1) c.zhGloss = twBucket[zhIdx] ?? c.zhGloss;
      if (exIdx !== -1) c.exampleZh = twBucket[exIdx] ?? c.exampleZh;
    });
    relatedPhrases.forEach((p, pi) => {
      p.zh = twBucket[phrIdxMap[pi]] ?? p.zh;
    });

    return { ipa, ecGroups, collinsItems, relatedPhrases };
  } catch {
    return null;
  }
}

interface FreeDictEntry {
  partOfSpeech?: string;
  pronunciations?: Array<{ type?: string; text?: string }>;
  senses?: Array<{
    definition?: string;
    examples?: string[];
  }>;
}

async function fetchFreeDictionary(word: string, signal: AbortSignal) {
  if (word.includes(" ")) return null;
  try {
    const res = await fetch(
      `https://freedictionaryapi.com/api/v1/entries/en/${encodeURIComponent(word)}`,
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
    const meaningsByPos = new Map<
      string,
      { enDefinitions: string[]; example: string }
    >();

    for (const entry of entries) {
      if (!ipa) {
        ipa = entry.pronunciations?.find((p) => p.text)?.text ?? "";
      }
      const shortPos = normalizePos(entry.partOfSpeech || "");
      const bucket = meaningsByPos.get(shortPos) ?? {
        enDefinitions: [],
        example: "",
      };
      for (const s of (entry.senses || []).slice(0, 4)) {
        const def = s.definition?.trim();
        // Skip bare morphological cross-references if we already have real defs
        if (def && !/^(present|past) participle/i.test(def) && bucket.enDefinitions.length < 3) {
          bucket.enDefinitions.push(def);
        }
        if (s.examples?.[0] && !bucket.example) {
          bucket.example = s.examples[0];
        }
      }
      if (bucket.enDefinitions.length > 0) {
        meaningsByPos.set(shortPos, bucket);
      }
    }

    return { ipa, meaningsByPos };
  } catch {
    return null;
  }
}

function sanitizeZhTerms(terms: string[], primary: string): string[] {
  const cleaned = terms
    .map((t) => t.trim())
    .filter(Boolean)
    .filter((t) => {
      if (t.length === 1 && primary.length >= 2 && primary.includes(t)) {
        return false;
      }
      return true;
    });
  if (cleaned.length === 0 && primary) return [primary];
  return cleaned;
}

async function fetchZhRich(query: string, signal: AbortSignal) {
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-TW&dt=t&dt=bd&q=${encodeURIComponent(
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

    const posGroups: Array<{ pos: string; terms: string[] }> = [];

    if (Array.isArray(json[1])) {
      for (const group of json[1] as Array<[string, string[]]>) {
        const shortPos = normalizePos(String(group?.[0] ?? ""));
        const terms = Array.isArray(group?.[1])
          ? group[1].filter(Boolean).slice(0, 6)
          : [];
        if (terms.length > 0) {
          posGroups.push({ pos: shortPos, terms });
        }
      }
    }

    return { primary, posGroups };
  } catch {
    return null;
  }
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

  // For separable curated phrases like "rein them in", query canonical "rein in" in Youdao too
  const dictLookupQuery = curatedPhrase ? curatedPhrase.phrase : query;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 6500);

  try {
    const [youdaoResult, contextZhResult, freeDictResult] = await Promise.all([
      fetchYoudaoRich(dictLookupQuery, controller.signal),
      context && context.length <= 260
        ? fetchZhRich(context, controller.signal)
        : Promise.resolve(null),
      !isPhraseQuery
        ? fetchFreeDictionary(query, controller.signal)
        : Promise.resolve(null),
    ]);

    // Fallback to Google Translate for the query itself whenever Youdao has no entry
    const zhFallback = !youdaoResult
      ? await fetchZhRich(query, controller.signal)
      : null;

    clearTimeout(timer);

    const meaningMap = new Map<string, PosMeaningGroup>();

    // 1. Primary backbone: Youdao EC multi-POS & multi-sense Traditional Chinese definitions
    if (youdaoResult) {
      for (const g of youdaoResult.ecGroups) {
        meaningMap.set(g.pos, {
          pos: g.pos,
          zhTerms: [...g.senses],
          enDefinitions: [],
        });
      }

      // 2. Attach Collins COBUILD learner-friendly English explanations + bilingual examples per POS
      for (const c of youdaoResult.collinsItems) {
        const targetPos = c.pos === "phr. v." ? "v." : c.pos;
        const existing = meaningMap.get(targetPos) ?? meaningMap.get(c.pos);
        if (existing) {
          if (c.enDef && (existing.enDefinitions?.length ?? 0) < 3) {
            existing.enDefinitions = [...(existing.enDefinitions ?? []), c.enDef];
          }
          if (c.exampleEn && !existing.example) {
            existing.example = c.exampleEn;
            existing.exampleZh = c.exampleZh || undefined;
          }
        } else if (c.zhGloss || c.enDef) {
          meaningMap.set(c.pos, {
            pos: c.pos,
            zhTerms: c.zhGloss ? [c.zhGloss] : [],
            enDefinitions: c.enDef ? [c.enDef] : [],
            example: c.exampleEn || undefined,
            exampleZh: c.exampleZh || undefined,
          });
        }
      }
    }

    // 3. Fallback merge from Google Translate `dt=bd` if Youdao didn't return anything
    if (zhFallback) {
      for (const g of zhFallback.posGroups) {
        const safeTerms = sanitizeZhTerms(g.terms, zhFallback.primary);
        const existing = meaningMap.get(g.pos);
        if (existing) {
          for (const t of safeTerms) {
            if (!existing.zhTerms.includes(t)) existing.zhTerms.push(t);
          }
        } else {
          meaningMap.set(g.pos, {
            pos: g.pos,
            zhTerms: safeTerms,
          });
        }
      }
    }

    // 4. Supplement missing English definitions / examples from FreeDictionaryAPI (Wiktionary)
    if (freeDictResult?.meaningsByPos) {
      for (const [posKey, details] of freeDictResult.meaningsByPos.entries()) {
        const existing = meaningMap.get(posKey);
        if (existing) {
          if (!existing.enDefinitions || existing.enDefinitions.length === 0) {
            existing.enDefinitions = details.enDefinitions.slice(0, 2);
          }
          if (!existing.example && details.example) {
            existing.example = details.example;
          }
        } else if (meaningMap.size < 3 && details.enDefinitions.length > 0) {
          meaningMap.set(posKey, {
            pos: posKey,
            zhTerms: [],
            enDefinitions: details.enDefinitions.slice(0, 2),
            example: details.example || undefined,
          });
        }
      }
    }

    let meanings = Array.from(meaningMap.values()).filter(
      (m) => m.zhTerms.length > 0 || (m.enDefinitions && m.enDefinitions.length > 0)
    );

    // Rank meanings so the POS matching the sentence context appears FIRST!
    if (contextPosHint && meanings.length > 1) {
      meanings = [
        ...meanings.filter((m) => m.pos === contextPosHint),
        ...meanings.filter((m) => m.pos !== contextPosHint),
      ];
    }

    // Build concise yet multi-sense Traditional Chinese summary for saving to Vocab Book
    let zh = "";
    let pos = isPhraseQuery ? "phrase" : contextPosHint || "word";

    if (curatedPhrase) {
      zh = curatedPhrase.zh;
      pos = curatedPhrase.pos;
    } else if (meanings.length > 0) {
      const top = meanings[0];
      pos = top.pos || pos;
      const topTerms = top.zhTerms.slice(0, 3).join("；");
      const second = meanings[1];
      const secondTerms =
        second && second.zhTerms.length > 0
          ? `${second.pos} ${second.zhTerms.slice(0, 2).join("；")}`
          : "";
      if (topTerms) {
        zh = secondTerms
          ? `${top.pos} ${topTerms} ｜ ${secondTerms}`
          : `${top.pos} ${topTerms}`;
      } else if (zhFallback?.primary) {
        zh = zhFallback.primary;
      } else if (top.enDefinitions?.[0]) {
        zh = `英解：${top.enDefinitions[0]}`;
      }
    } else if (zhFallback?.primary) {
      zh = zhFallback.primary;
    }

    const firstWithEn = meanings.find((m) => m.enDefinitions && m.enDefinitions.length > 0);
    const firstWithEx = meanings.find((m) => m.example);

    return NextResponse.json({
      word: curatedPhrase ? curatedPhrase.phrase : query,
      surfaceQuery: query,
      ipa: youdaoResult?.ipa || freeDictResult?.ipa || "",
      pos,
      zh,
      contextPosHint: contextPosHint || undefined,
      contextZh: contextZhResult?.primary || "",
      meanings: meanings.slice(0, 5),
      relatedPhrases: youdaoResult?.relatedPhrases ?? [],
      enDefinition: firstWithEn?.enDefinitions?.[0] || "",
      example: firstWithEx?.example || "",
      detectedPhrase,
      isPhrase: isPhraseQuery || Boolean(curatedPhrase),
      online: Boolean(youdaoResult || freeDictResult || zhFallback || curatedPhrase),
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
      relatedPhrases: [],
      enDefinition: "",
      example: "",
      detectedPhrase,
      isPhrase: isPhraseQuery || Boolean(curatedPhrase),
      online: Boolean(curatedPhrase),
    });
  }
}
