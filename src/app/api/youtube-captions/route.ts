import { NextRequest, NextResponse } from "next/server";
import { translateManyEnToZhTw } from "@/lib/translate";

const ANDROID_UA = "com.google.android.youtube/20.10.38 (Linux; U; Android 14)";

interface RawCue {
  start: number;
  end: number;
  text: string;
}

function decodeEntities(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/g, "'")
    .replace(/\u200B/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function cleanZh(str: string): string {
  return str
    .replace(/\[(?:音樂|掌聲|笑聲|歡呼|嘆氣|沉默|Music|Applause|Laughter)\]/gi, "")
    .replace(/([\u4e00-\u9fff，。！？、：；])\s+([\u4e00-\u9fff，。！？、：；])/g, "$1$2")
    .replace(/([\u4e00-\u9fff，。！？、：；])\s+([\u4e00-\u9fff，。！？、：；])/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeCasing(text: string): string {
  let s = text.replace(/\s+/g, " ").trim();
  const alpha = s.replace(/[^A-Za-z]/g, "");
  const upper = s.replace(/[^A-Z]/g, "");
  if (alpha.length >= 6 && upper.length / alpha.length > 0.65) {
    s = s.toLowerCase();
  }
  s = s.replace(/\bi\b/g, "I").replace(/\bi'([a-z]+)/g, "I'$1");
  s = s.replace(/(^|[.!?]\s+)([a-z])/g, (_, pre: string, ch: string) => pre + ch.toUpperCase());
  if (/^[a-z]/.test(s)) s = s[0].toUpperCase() + s.slice(1);
  if (!/[.!?]["']?$/.test(s)) s += ".";
  return s;
}

/**
 * Parse srv3 XML with 10ms `<s t="offsetMs">` word timestamps into clean complete sentences.
 */
function parseAsrWordSentences(
  xml: string,
  maxSegments: number
): Array<{ start: number; end: number; en: string }> {
  const words: Array<{ text: string; t: number }> = [];
  const pRe = /<p\b([^>]*)>([\s\S]*?)<\/p>/g;
  let pm: RegExpExecArray | null;

  while ((pm = pRe.exec(xml)) !== null) {
    const pAttrs = pm[1];
    const pBody = pm[2];
    const pStartMs = Number((pAttrs.match(/\bt="(\d+)"/) || [])[1] || 0);
    const pDurMs = Number((pAttrs.match(/\bd="(\d+)"/) || [])[1] || 1000);

    const sMatches = Array.from(pBody.matchAll(/<s\b([^>]*)>([\s\S]*?)<\/s>/g));
    if (sMatches.length > 0) {
      for (const sm of sMatches) {
        const sOffsetMs = Number((sm[1].match(/\bt="(\d+)"/) || [])[1] || 0);
        const raw = decodeEntities(sm[2]);
        if (!raw || /^\[.*\]$/.test(raw)) continue;
        const subWords = raw.split(/\s+/).filter(Boolean);
        const baseSec = (pStartMs + sOffsetMs) / 1000;
        for (let k = 0; k < subWords.length; k++) {
          const w = subWords[k];
          if (/^\[.*\]$/.test(w)) continue;
          words.push({ text: w, t: +(baseSec + k * 0.14).toFixed(2) });
        }
      }
    } else {
      const raw = decodeEntities(pBody.replace(/<[^>]+>/g, " "));
      if (!raw || /^\[.*\]$/.test(raw)) continue;
      const subWords = raw.split(/\s+/).filter(Boolean);
      const step = Math.min(0.35, Math.max(0.15, pDurMs / 1000 / Math.max(1, subWords.length)));
      for (let k = 0; k < subWords.length; k++) {
        const w = subWords[k];
        if (/^\[.*\]$/.test(w)) continue;
        words.push({ text: w, t: +(pStartMs / 1000 + k * step).toFixed(2) });
      }
    }
  }

  if (words.length === 0) return [];

  const groups: Array<Array<{ text: string; t: number }>> = [];
  let cur: Array<{ text: string; t: number }> = [];

  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    const prev = cur[cur.length - 1];
    if (prev && w.t - prev.t > 1.35 && cur.length >= 3) {
      groups.push(cur);
      cur = [w];
      continue;
    }
    cur.push(w);
    const endsPunct = /[.!?]["']?$/.test(w.text);
    const next = words[i + 1];
    const gapAfter = next ? next.t - w.t : 99;
    const dur = w.t - cur[0].t;

    if (
      (endsPunct && (cur.length >= 5 || gapAfter > 0.5 || dur >= 2.1)) ||
      (endsPunct && cur.length >= 3 && next && /^[A-Z]/.test(next.text) && dur >= 1.4) ||
      cur.length >= 18 ||
      (dur >= 4.5 && cur.length >= 9 && gapAfter > 0.35)
    ) {
      groups.push(cur);
      cur = [];
      if (maxSegments > 0 && groups.length >= maxSegments) break;
    }
  }
  if (cur.length > 0 && (maxSegments <= 0 || groups.length < maxSegments)) {
    groups.push(cur);
  }

  return groups.map((g, i) => {
    const start = Math.max(0, +(g[0].t - 0.08).toFixed(2));
    const lastT = g[g.length - 1].t;
    const nextStart = i + 1 < groups.length ? Math.max(0, groups[i + 1][0].t - 0.08) : lastT + 1.0;
    const end =
      nextStart - lastT <= 1.3 && nextStart > start + 0.3
        ? +nextStart.toFixed(2)
        : +Math.max(start + 0.7, Math.min(nextStart, lastT + 0.72)).toFixed(2);
    return {
      start,
      end,
      en: normalizeCasing(g.map((x) => x.text).join(" ")),
    };
  });
}

function parseTimedTextXml(xml: string): RawCue[] {
  const items: RawCue[] = [];
  const pRegex = /<p\b([^>]*)>([\s\S]*?)<\/p>/g;
  let m: RegExpExecArray | null;
  while ((m = pRegex.exec(xml)) !== null) {
    const attrs = m[1];
    const body = m[2];
    const tMatch = attrs.match(/\bt="(\d+)"/);
    const dMatch = attrs.match(/\bd="(\d+)"/);
    if (!tMatch) continue;
    const startMs = Number(tMatch[1]);
    const durMs = dMatch ? Number(dMatch[1]) : 2500;
    const stripped = decodeEntities(body.replace(/<[^>]+>/g, " "));
    if (!stripped) continue;
    if (
      /^[\[(♫♪\s]+(music|applause|laughter|cheering|sighs|groans|inaudible|silence|音樂|掌聲|笑聲)[\])♫♪\s]*$/i.test(
        stripped
      )
    ) {
      continue;
    }
    const clean = stripped
      .replace(/\[(?:Music|Applause|Laughter|音樂|掌聲|笑聲)\]/gi, "")
      .replace(/♪+/g, "")
      .trim();
    if (!clean) continue;
    items.push({
      start: startMs / 1000,
      end: (startMs + durMs) / 1000,
      text: clean,
    });
  }

  // Fallback for standard `<text start="..." dur="...">` XML format
  if (items.length === 0) {
    const tRegex = /<text\b([^>]*)>([\s\S]*?)<\/text>/g;
    while ((m = tRegex.exec(xml)) !== null) {
      const start = Number((m[1].match(/\bstart="([\d.]+)"/) || [])[1] || 0);
      const dur = Number((m[1].match(/\bdur="([\d.]+)"/) || [])[1] || 2.5);
      const stripped = decodeEntities(m[2].replace(/<[^>]+>/g, " "));
      if (!stripped || /^\[.*\]$/.test(stripped)) continue;
      items.push({ start, end: start + dur, text: stripped });
    }
  }

  return items;
}

const ABBREV_RE =
  /^(?:mr|mrs|ms|dr|prof|st|vs|jr|sr|no|inc|ltd|co|corp|etc|eg|ie|u\.s|u\.k|a\.m|p\.m|[a-z])\.$/i;

function endsCompleteSentence(text: string): boolean {
  const trimmed = text.trim();
  const lastTok = trimmed.split(/\s+/).pop() ?? "";
  const clean = lastTok.replace(/["”’')\]…]+$/g, "");
  if (/[!?]$/.test(clean) || /…$/.test(lastTok)) return true;
  if (!/\.$/.test(clean)) return false;
  if (ABBREV_RE.test(clean)) return false;
  if (/\d\.\d/.test(clean) && !/\.\d+\.$/.test(clean)) return false;
  return true;
}

function mergeSegments(rawItems: RawCue[], maxSegments = 80) {
  if (rawItems.length === 0) return [];
  const unlimited = maxSegments <= 0;
  const segments: Array<{ start: number; end: number; en: string }> = [];
  let buf: string[] = [];
  let segStart = rawItems[0].start;
  let segEnd = rawItems[0].end;

  const flush = () => {
    if (buf.length === 0) return;
    const combined = buf.join(" ").replace(/\s+/g, " ").trim();
    if (combined.length >= 2) {
      segments.push({
        start: +segStart.toFixed(2),
        end: +Math.max(segStart + 0.8, segEnd).toFixed(2),
        en: normalizeCasing(combined),
      });
    }
    buf = [];
  };

  for (let i = 0; i < rawItems.length; i++) {
    const item = rawItems[i];
    const nextStart = rawItems[i + 1]?.start ?? item.end;
    const effectiveEnd = Math.min(
      item.end,
      nextStart > item.start ? nextStart : item.end
    );
    if (buf.length === 0) {
      segStart = item.start;
      segEnd = effectiveEnd;
      buf.push(item.text);
    } else {
      const gap = item.start - segEnd;
      const candidateText = `${buf.join(" ")} ${item.text}`;
      const prevComplete = endsCompleteSentence(buf[buf.length - 1]);
      if (
        prevComplete ||
        gap > 1.8 ||
        (candidateText.length > 180 && /[,;:]$/.test(buf[buf.length - 1])) ||
        candidateText.length > 220
      ) {
        flush();
        if (!unlimited && segments.length >= maxSegments) break;
        segStart = item.start;
        segEnd = effectiveEnd;
        buf.push(item.text);
      } else {
        buf.push(item.text);
        segEnd = Math.max(segEnd, effectiveEnd);
      }
    }
  }
  if (unlimited || segments.length < maxSegments) flush();
  for (let i = 0; i < segments.length - 1; i++) {
    if (segments[i].end > segments[i + 1].start) {
      segments[i].end = +Math.max(
        segments[i].start + 0.6,
        segments[i + 1].start - 0.05
      ).toFixed(2);
    }
  }
  return segments;
}

/**
 * Fast, reliable batch Traditional Chinese translation for YouTube subtitles.
 * Uses MyMemory ModernMT for short clips (<= 18 lines) and chunked Google batch
 * translation for longer clips so even 60+ lines finish in ~1-2 seconds!
 */
async function translateSubtitleLines(lines: string[]): Promise<string[]> {
  if (lines.length === 0) return [];
  if (lines.length <= 18) {
    return translateManyEnToZhTw(lines, 4);
  }

  const out: string[] = new Array(lines.length).fill("");
  const CHUNK = 20;
  for (let i = 0; i < lines.length; i += CHUNK) {
    const slice = lines.slice(i, i + CHUNK).map((l) => l.replace(/\r?\n+/g, " ").trim());
    let chunkTranslated: string[] | null = null;
    try {
      const res = await fetch(
        `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-TW&dt=t&q=${encodeURIComponent(
          slice.join("\n")
        )}`
      );
      if (res.ok) {
        const json = (await res.json()) as unknown[];
        if (Array.isArray(json[0])) {
          const joined = (json[0] as Array<[string]>).map((seg) => seg?.[0] ?? "").join("");
          const parts = joined.split("\n").map((s) => cleanZh(s));
          if (parts.length === slice.length) {
            chunkTranslated = parts;
          }
        }
      }
    } catch {}

    if (!chunkTranslated) {
      chunkTranslated = await translateManyEnToZhTw(slice, 5);
    }
    for (let k = 0; k < slice.length; k++) {
      out[i + k] = chunkTranslated[k] || "";
    }
  }
  return out;
}

export async function GET(request: NextRequest) {
  const videoId = (request.nextUrl.searchParams.get("videoId") ?? "").trim();
  const full = request.nextUrl.searchParams.get("full") === "1";
  if (!/^[a-zA-Z0-9_-]{11}$/.test(videoId)) {
    return NextResponse.json({ error: "無效的 YouTube 影片 ID" }, { status: 400 });
  }

  try {
    const playerRes = await fetch(
      "https://www.youtube.com/youtubei/v1/player?prettyPrint=false",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "User-Agent": ANDROID_UA,
        },
        body: JSON.stringify({
          context: { client: { clientName: "ANDROID", clientVersion: "20.10.38" } },
          videoId,
        }),
      }
    );
    const playerJson = (await playerRes.json()) as {
      videoDetails?: { title?: string };
      captions?: {
        playerCaptionsTracklistRenderer?: {
          captionTracks?: Array<{
            baseUrl: string;
            languageCode: string;
            kind?: string;
          }>;
        };
      };
    };

    const title = decodeEntities(playerJson?.videoDetails?.title || "");
    const tracks =
      playerJson?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
    const enTracks = tracks.filter((t) => /^en(-|$)/i.test(t.languageCode));
    const enTrack = enTracks.find((t) => t.kind !== "asr") || enTracks[0];
    if (!enTrack?.baseUrl) {
      return NextResponse.json(
        { error: "這支影片沒有可用的英文字幕軌，請手動貼上台詞。" },
        { status: 404 }
      );
    }

    const capUrl = enTrack.baseUrl.includes("fmt=")
      ? enTrack.baseUrl
      : `${enTrack.baseUrl}&fmt=srv3`;
    const enRes = await fetch(capUrl, { headers: { "User-Agent": ANDROID_UA } });
    if (!enRes.ok) {
      return NextResponse.json(
        {
          error:
            enRes.status === 429
              ? "YouTube 字幕暫時限流（429），請稍後再試或改手動貼上字幕。"
              : `無法抓取這支影片的字幕（HTTP ${enRes.status}）。`,
        },
        { status: enRes.status === 429 ? 429 : 502 }
      );
    }

    const enXml = await enRes.text();
    const maxSegs = full ? 100 : 60;
    const isAsrWithWords = enTrack.kind === "asr" && enXml.includes("<s");
    const enSegments = isAsrWithWords
      ? parseAsrWordSentences(enXml, maxSegs)
      : mergeSegments(parseTimedTextXml(enXml), maxSegs);

    if (enSegments.length === 0) {
      return NextResponse.json(
        { error: "無法解析英文字幕內容，請改用手動貼上。" },
        { status: 404 }
      );
    }

    // Prefer official Traditional Chinese caption track if present; otherwise translate every line cleanly!
    const zhOfficial = tracks.find((t) =>
      /^(zh-TW|zh-Hant|zh-HK)$/i.test(t.languageCode)
    );
    let zhBySegment: string[] = new Array(enSegments.length).fill("");

    if (zhOfficial?.baseUrl) {
      try {
        const zhUrl = zhOfficial.baseUrl.includes("fmt=")
          ? zhOfficial.baseUrl
          : `${zhOfficial.baseUrl}&fmt=srv3`;
        const zhRes = await fetch(zhUrl, { headers: { "User-Agent": ANDROID_UA } });
        if (zhRes.ok) {
          const zhItems = parseTimedTextXml(await zhRes.text());
          if (zhItems.length > 0) {
            zhBySegment = enSegments.map((seg) => {
              const overlapping = zhItems.filter((z) => {
                const mid = (z.start + z.end) / 2;
                return mid >= seg.start - 0.45 && mid <= seg.end + 0.45;
              });
              return cleanZh(overlapping.map((z) => z.text).join(" "));
            });
          }
        }
      } catch {}
    }

    // Fill ALL missing Traditional Chinese translations reliably via neural/batch translator!
    const missingIdxs: number[] = [];
    const missingTexts: string[] = [];
    zhBySegment.forEach((z, idx) => {
      if (!z || !/[\u4e00-\u9fff]/.test(z)) {
        missingIdxs.push(idx);
        missingTexts.push(enSegments[idx].en);
      }
    });

    if (missingTexts.length > 0) {
      const translated = await translateSubtitleLines(missingTexts);
      missingIdxs.forEach((segIdx, k) => {
        if (translated[k]) {
          zhBySegment[segIdx] = cleanZh(translated[k]);
        }
      });
    }

    const segments = enSegments.map((seg, idx) => ({
      id: `yt-${idx + 1}`,
      start: seg.start,
      end: seg.end,
      en: seg.en,
      zh: zhBySegment[idx] || "（對照上方英文字幕跟讀）",
    }));

    return NextResponse.json(
      { title, segments },
      {
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        },
      }
    );
  } catch {
    return NextResponse.json(
      { error: "抓取字幕時發生連線錯誤，請確認網路狀態或手動貼上字幕。" },
      { status: 500 }
    );
  }
}
