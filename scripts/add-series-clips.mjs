import fs from "node:fs";
import path from "node:path";

/**
 * Fetches exact word-aligned bilingual transcripts for verified official
 * Shameless (Showtime) and Nobody Wants This (Netflix) clips and appends
 * them to `src/data/topics/series.ts` + `public/transcripts/`.
 *
 * Run: `node scripts/add-series-clips.mjs`
 */

const UA = "com.google.android.youtube/20.10.38 (Linux; U; Android 14)";

const NEW_CLIPS = [
  {
    id: "shameless-not-letting-you-live-here",
    title: "Shameless — 'I'm Not Letting You Live Here!' (Fiona & Lip)",
    subtitleZh: "無恥之徒姐弟正面衝突：超真實美式家庭口語與情緒張力",
    channel: "SHOWTIME · Shameless",
    youtubeId: "OSAph2AeZBY",
    level: "B2",
    durationSec: 109,
    accent: "US",
    tapeNumber: "SERIES · SH-01",
    tags: ["Shameless", "家庭衝突", "美式口語"],
  },
  {
    id: "shameless-i-got-rules-now",
    title: "Shameless — 'I Got Rules Now' (Fiona Takes Charge)",
    subtitleZh: "無恥之徒 Fiona 立下家規：俐落直接的口語交鋒與日常片語",
    channel: "SHOWTIME · Shameless",
    youtubeId: "xTWiCeAnOeY",
    level: "B2",
    durationSec: 82,
    accent: "US",
    tapeNumber: "SERIES · SH-02",
    tags: ["Shameless", "立家規", "日常鬥嘴"],
  },
  {
    id: "shameless-fiona-monologue",
    title: "Shameless — Fiona's Most Powerful Monologue",
    subtitleZh: "無恥之徒經典獨白：爆發力十足的連珠炮美式口語與情感重音",
    channel: "SHOWTIME · Shameless",
    youtubeId: "5qt2wJ6MLtk",
    level: "C1",
    durationSec: 171,
    accent: "US",
    tapeNumber: "SERIES · SH-03",
    tags: ["Shameless", "經典獨白", "高階情感"],
  },
  {
    id: "nobody-wants-this-noah-joanne",
    title: "Nobody Wants This — Noah & Joanne's Best Moments",
    subtitleZh: "沒人要的我們精選名場面：現代洛杉磯約會調情與機智日常互嗆",
    channel: "Netflix · Nobody Wants This",
    youtubeId: "2avsuS0VMQE",
    level: "B1",
    durationSec: 192,
    accent: "US",
    tapeNumber: "SERIES · NWT-01",
    tags: ["Nobody Wants This", "現代戀愛", "機智對話"],
  },
  {
    id: "nobody-wants-this-trailer",
    title: "Nobody Wants This — When Joanne Meets Noah",
    subtitleZh: "沒人要的我們初遇片段：輕鬆自然的 2020 年代美式浪漫喜劇口語",
    channel: "Netflix · Nobody Wants This",
    youtubeId: "Xn2PsXD8m4A",
    level: "B1",
    durationSec: 182,
    accent: "US",
    tapeNumber: "SERIES · NWT-02",
    tags: ["Nobody Wants This", "浪漫喜劇", "日常口語"],
  },
  {
    id: "nobody-wants-this-deep-over-soup",
    title: "Nobody Wants This — Adam Brody & Kristen Bell Get Deep Over Soup",
    subtitleZh: "沒人要的我們男女主角對談：真實不照稿的幽默閒聊與道地反應",
    channel: "Netflix · Nobody Wants This",
    youtubeId: "JXV6LAGGGfI",
    level: "B2",
    durationSec: 285,
    accent: "US",
    tapeNumber: "SERIES · NWT-03",
    tags: ["Nobody Wants This", "演員對談", "自然閒聊"],
  },
  {
    id: "friends-joey-finds-out",
    title: "Friends — Joey Finds Out About Monica & Chandler",
    subtitleZh: "六人行神級名場面：Joey 發現摩妮卡跟錢德勒秘密交往，反應爆笑又道地",
    channel: "TBS · Friends Season 5",
    youtubeId: "XZVHmRvfDHM",
    level: "B1",
    durationSec: 203,
    accent: "US",
    tapeNumber: "SERIES · FR-02",
    tags: ["Friends", "經典名場面", "日常爆笑"],
  },
  {
    id: "friends-girls-take-apartment-back",
    title: "Friends — The Girls Take Their Apartment Back",
    subtitleZh: "六人行搶回公寓大作戰：快節奏美式鬥嘴與討價還價口語",
    channel: "TBS · Friends Season 4",
    youtubeId: "o-NuXSWtL2s",
    level: "B1",
    durationSec: 154,
    accent: "US",
    tapeNumber: "SERIES · FR-03",
    tags: ["Friends", "室友鬥嘴", "日常口語"],
  },
  {
    id: "friends-chandler-quits-job",
    title: "Friends — Chandler Quits His Job",
    subtitleZh: "六人行職場經典：錢德勒想辭職卻一直被加薪，學會職場婉拒與幽默反應",
    channel: "TBS · Friends Season 1",
    youtubeId: "7dVyEbHRTlU",
    level: "B2",
    durationSec: 135,
    accent: "US",
    tapeNumber: "SERIES · FR-04",
    tags: ["Friends", "職場幽默", "辭職談判"],
  },
  {
    id: "friends-joey-bad-birthday-gift",
    title: "Friends — Joey's Bad Birthday Gift",
    subtitleZh: "六人行挑禮物災難：朋友間互相吐槽與超生活化美式表達",
    channel: "TBS · Friends Season 4",
    youtubeId: "221F55VPp2M",
    level: "B1",
    durationSec: 143,
    accent: "US",
    tapeNumber: "SERIES · FR-05",
    tags: ["Friends", "送禮日常", "朋友吐槽"],
  },
  {
    id: "friends-joey-rachel-spoil-books",
    title: "Friends — Joey & Rachel Spoil Their Books",
    subtitleZh: "六人行互爆雷名場面：《鬼店》對決《小婦人》，爆笑生活口語與情緒語調",
    channel: "TBS · Friends Season 3",
    youtubeId: "613Oc0Q87Lk",
    level: "B1",
    durationSec: 135,
    accent: "US",
    tapeNumber: "SERIES · FR-06",
    tags: ["Friends", "互爆雷", "美式幽默"],
  },
];

function cleanZh(s) {
  return s
    .replace(/([\u4e00-\u9fff，。！？、：；])\s+([\u4e00-\u9fff，。！？、：；])/g, "$1$2")
    .replace(/([\u4e00-\u9fff，。！？、：；])\s+([\u4e00-\u9fff，。！？、：；])/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

function decodeXml(s) {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

async function translateZh(text) {
  const t = text.trim();
  if (!t) return "";
  if (Buffer.byteLength(t, "utf8") <= 480) {
    try {
      const res = await fetch(
        `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
          t
        )}&langpair=en|zh-TW&de=meowtape%40users.noreply.github.com`
      );
      if (res.ok) {
        const d = await res.json();
        const out = (d?.responseData?.translatedText || "").trim();
        if (!d?.quotaFinished && d?.responseStatus === 200 && out && /[\u4e00-\u9fff]/.test(out)) {
          return cleanZh(out);
        }
      }
    } catch {}
  }
  try {
    const res = await fetch(
      `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-TW&dt=t&q=${encodeURIComponent(t)}`
    );
    const j = await res.json();
    return cleanZh((j[0] || []).map((x) => x[0]).join(""));
  } catch {
    return "（對照上方英文字幕跟讀）";
  }
}

async function fetchSrv3Segments(videoId) {
  const pRes = await fetch("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": UA },
    body: JSON.stringify({
      context: { client: { clientName: "ANDROID", clientVersion: "20.10.38" } },
      videoId,
    }),
  });
  const p = await pRes.json();
  const tracks = p?.captions?.playerCaptionsTracklistRenderer?.captionTracks || [];
  const en =
    tracks.find((t) => t.languageCode === "en" && t.kind !== "asr") ||
    tracks.find((t) => String(t.languageCode || "").startsWith("en"));
  if (!en?.baseUrl) throw new Error("No English captions");

  const url = en.baseUrl.includes("fmt=") ? en.baseUrl : `${en.baseUrl}&fmt=srv3`;
  const xRes = await fetch(url, { headers: { "User-Agent": UA } });
  if (!xRes.ok) throw new Error(`Caption HTTP ${xRes.status}`);
  const xml = await xRes.text();

  const cues = [];
  const pRe = /<p\b([^>]*)>([\s\S]*?)<\/p>/g;
  let m;
  while ((m = pRe.exec(xml)) !== null) {
    const attrs = m[1];
    const body = m[2];
    const tMs = Number((attrs.match(/\bt="(\d+)"/) || [])[1] || 0);
    const dMs = Number((attrs.match(/\bd="(\d+)"/) || [])[1] || 1000);
    let raw = decodeXml(body.replace(/<[^>]+>/g, " "))
      .replace(/\[[^\]]*\]|\([^)]*\)|♪+/g, " ")
      .replace(/\s+/g, " ")
      .replace(/^-\s*/, "")
      .trim();
    if (!raw || !/[A-Za-z]/.test(raw)) continue;
    cues.push({
      start: Number((tMs / 1000).toFixed(2)),
      end: Number(((tMs + Math.max(dMs, 800)) / 1000).toFixed(2)),
      text: raw,
    });
  }

  const merged = [];
  let buf = null;
  for (const c of cues) {
    if (!buf) {
      buf = { ...c };
      continue;
    }
    const gap = c.start - buf.end;
    const wc = buf.text.split(/\s+/).length;
    const endsSent = /[.!?]["']?$/.test(buf.text);
    if ((endsSent && wc >= 4) || gap > 1.1 || (buf.end - buf.start >= 6.5 && wc >= 10) || wc >= 18) {
      merged.push(buf);
      buf = { ...c };
    } else {
      buf.text = `${buf.text} ${c.text}`.trim();
      buf.end = Math.max(buf.end, c.end);
    }
  }
  if (buf) merged.push(buf);

  return merged.map((seg, i) => {
    const s = seg.start;
    let e = seg.end;
    if (i + 1 < merged.length) {
      const nextS = merged[i + 1].start;
      e = Math.min(e, nextS);
      if (nextS - e < 1.5 && nextS > s) e = nextS;
      if (e <= s) e = Number((s + 0.6).toFixed(2));
    }
    let enText = seg.text;
    if (/^[a-z]/.test(enText)) enText = enText[0].toUpperCase() + enText.slice(1);
    if (!/[.!?]["']?$/.test(enText)) enText += ".";
    return { id: `seg-${i + 1}`, start: Number(s.toFixed(2)), end: Number(e.toFixed(2)), en: enText, zh: "" };
  });
}

async function main() {
  const seriesPath = path.resolve("src/data/topics/series.ts");
  const src = fs.readFileSync(seriesPath, "utf8");
  const jsonStart = src.indexOf("= [") + 2;
  const jsonEnd = src.lastIndexOf("]");
  const existing = JSON.parse(src.slice(jsonStart, jsonEnd + 1));
  const existingIds = new Set(existing.map((l) => l.id));

  let added = 0;
  for (const clip of NEW_CLIPS) {
    if (existingIds.has(clip.id)) {
      console.log(`Skip existing: ${clip.id}`);
      continue;
    }
    try {
      const segs = await fetchSrv3Segments(clip.youtubeId);
      for (const s of segs) {
        s.zh = await translateZh(s.en);
      }
      fs.writeFileSync(
        path.resolve("public/transcripts", `${clip.id}.json`),
        JSON.stringify(segs, null, 2) + "\n"
      );
      existing.unshift({
        ...clip,
        category: "Series",
        segments: [],
        segmentCount: segs.length,
      });
      added++;
      console.log(`Added ${clip.id} (${segs.length} segments)`);
    } catch (err) {
      console.warn(`Failed ${clip.id}: ${err.message}`);
    }
    await new Promise((r) => setTimeout(r, 1500));
  }

  if (added > 0) {
    const out = `import type { Lesson } from "@/lib/types";\n\nexport const SERIES_LESSONS: Lesson[] = ${JSON.stringify(
      existing,
      null,
      2
    )};\n`;
    fs.writeFileSync(seriesPath, out);
    console.log(`Updated series.ts with ${added} new clips.`);
  }
}

main();
