import { NextRequest, NextResponse } from "next/server";
import {
  detectPhraseAroundWord,
  inferContextPos,
  lookupCuratedPhrase,
  type DetectedPhraseMatch,
} from "@/lib/phrases";

interface DictionaryApiMeaning {
  partOfSpeech?: string;
  definitions?: Array<{
    definition?: string;
    example?: string;
  }>;
}

interface DictionaryApiEntry {
  word?: string;
  phonetic?: string;
  phonetics?: Array<{ text?: string; audio?: string }>;
  meanings?: DictionaryApiMeaning[];
}

export interface PosMeaningGroup {
  pos: string;
  zhTerms: string[];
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
};

function candidateLemmas(word: string): string[] {
  const list = [word];
  if (word.endsWith("ies") && word.length > 4) list.push(word.slice(0, -3) + "y");
  if (word.endsWith("es") && word.length > 3) {
    list.push(word.slice(0, -2));
    list.push(word.slice(0, -1));
  }
  if (word.endsWith("s") && !word.endsWith("ss") && word.length > 3) {
    list.push(word.slice(0, -1));
  }
  if (word.endsWith("ied") && word.length > 4) list.push(word.slice(0, -3) + "y");
  if (word.endsWith("ed") && word.length > 4) {
    list.push(word.slice(0, -2));
    list.push(word.slice(0, -1));
    if (word[word.length - 3] === word[word.length - 4]) {
      list.push(word.slice(0, -3));
    }
  }
  if (word.endsWith("ing") && word.length > 5) {
    list.push(word.slice(0, -3));
    list.push(word.slice(0, -3) + "e");
    if (word[word.length - 4] === word[word.length - 5]) {
      list.push(word.slice(0, -4));
    }
  }
  if (word.endsWith("ly") && word.length > 4) {
    list.push(word.slice(0, -2));
  }
  return Array.from(new Set(list));
}

async function fetchEnglishDetails(word: string, signal: AbortSignal) {
  // dictionaryapi.dev only indexes single headwords
  if (word.includes(" ")) return null;
  for (const candidate of candidateLemmas(word).slice(0, 3)) {
    try {
      const res = await fetch(
        `https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(candidate)}`,
        { signal, next: { revalidate: 86400 } }
      );
      if (!res.ok) continue;
      const entries = (await res.json()) as DictionaryApiEntry[];
      const first = entries[0];
      const ipa =
        first?.phonetic ||
        first?.phonetics?.find((p) => p.text)?.text ||
        "";

      const meaningsByPos = new Map<
        string,
        { enDefinitions: string[]; example: string }
      >();

      for (const entry of entries.slice(0, 2)) {
        for (const m of entry.meanings || []) {
          const rawPos = (m.partOfSpeech || "").toLowerCase();
          const shortPos = POS_ZH[rawPos] || rawPos || "word";
          const bucket = meaningsByPos.get(shortPos) ?? {
            enDefinitions: [],
            example: "",
          };
          for (const d of (m.definitions || []).slice(0, 3)) {
            if (d.definition && bucket.enDefinitions.length < 2) {
              bucket.enDefinitions.push(d.definition);
            }
            if (d.example && !bucket.example) {
              bucket.example = d.example;
            }
          }
          if (bucket.enDefinitions.length > 0) {
            meaningsByPos.set(shortPos, bucket);
          }
        }
      }

      return { ipa, meaningsByPos };
    } catch {
      return null;
    }
  }
  return null;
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
        const posKey = String(group?.[0] ?? "").toLowerCase();
        const shortPos = POS_ZH[posKey] || posKey || "word";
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

  // Preserve spaces so multi-word phrases like "rein them in" or "behind closed doors" work!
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

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);

  try {
    const [zhResult, enResult, contextZhResult] = await Promise.all([
      fetchZhRich(query, controller.signal),
      fetchEnglishDetails(query, controller.signal),
      context && context.length <= 260
        ? fetchZhRich(context, controller.signal)
        : Promise.resolve(null),
    ]);
    clearTimeout(timer);

    // Build structured multi-POS meanings list merging Google Translate dt=bd + dictionaryapi.dev
    const meaningMap = new Map<string, PosMeaningGroup>();

    if (zhResult?.posGroups) {
      for (const g of zhResult.posGroups) {
        meaningMap.set(g.pos, {
          pos: g.pos,
          zhTerms: g.terms,
        });
      }
    }

    if (enResult?.meaningsByPos) {
      for (const [posKey, details] of enResult.meaningsByPos.entries()) {
        const existing = meaningMap.get(posKey);
        if (existing) {
          existing.enDefinitions = details.enDefinitions;
          existing.example = details.example;
        } else {
          meaningMap.set(posKey, {
            pos: posKey,
            zhTerms: [],
            enDefinitions: details.enDefinitions,
            example: details.example,
          });
        }
      }
    }

    let meanings = Array.from(meaningMap.values());

    // Rank meanings so the POS matching the sentence context appears FIRST!
    if (contextPosHint && meanings.length > 1) {
      meanings = [
        ...meanings.filter((m) => m.pos === contextPosHint),
        ...meanings.filter((m) => m.pos !== contextPosHint),
      ];
    }

    // Build the primary concise Chinese summary (prioritizing curated phrase -> context POS -> primary)
    let zh = "";
    let pos = isPhraseQuery ? "phrase" : contextPosHint || "word";

    if (curatedPhrase) {
      zh = curatedPhrase.zh;
      pos = curatedPhrase.pos;
    } else if (meanings.length > 0) {
      const top = meanings[0];
      pos = top.pos || pos;
      const topTerms = top.zhTerms.slice(0, 4).join("、");
      const second = meanings[1];
      const secondTerms =
        second && second.zhTerms.length > 0
          ? `${second.pos} ${second.zhTerms.slice(0, 3).join("、")}`
          : "";
      if (topTerms) {
        zh = secondTerms
          ? `${top.pos} ${topTerms}；${secondTerms}`
          : `${top.pos} ${topTerms}`;
      } else if (zhResult?.primary) {
        zh = zhResult.primary;
      } else if (top.enDefinitions?.[0]) {
        zh = `英解：${top.enDefinitions[0]}`;
      }
    } else if (zhResult?.primary) {
      zh = zhResult.primary;
    }

    const firstWithEn = meanings.find((m) => m.enDefinitions && m.enDefinitions.length > 0);
    const firstWithEx = meanings.find((m) => m.example);

    return NextResponse.json({
      word: curatedPhrase ? curatedPhrase.phrase : query,
      surfaceQuery: query,
      ipa: enResult?.ipa || "",
      pos,
      zh,
      contextPosHint: contextPosHint || undefined,
      contextZh: contextZhResult?.primary || "",
      meanings: meanings.slice(0, 4),
      enDefinition: firstWithEn?.enDefinitions?.[0] || "",
      example: firstWithEx?.example || "",
      detectedPhrase,
      isPhrase: isPhraseQuery || Boolean(curatedPhrase),
      online: Boolean(zhResult || enResult || curatedPhrase),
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
