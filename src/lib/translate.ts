/**
 * Reliable English -> Traditional Chinese (zh-TW) batch translator.
 *
 * Strategy (designed to avoid HTTP 429 rate-limits on datacenter IPs like Vercel & GitHub Actions):
 * 1. Batched multi-q POST to `clients5.google.com/translate_a/t` (up to 8 texts per single request,
 *    exact 1-to-1 JSON array output — cuts HTTP requests by ~8x!).
 * 2. Batched POST to `translate.googleapis.com/translate_a/single` (`\n\n` joined chunks).
 * 3. Per-item fallback to MyMemory (ModernMT neural engine) for entries <= 480 UTF-8 bytes.
 * 4. Per-item fallback to `translate.googleapis.com` with retry backoff.
 */

const USER_AGENT =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36";

const MYMEMORY_CONTACT = "meowtape@users.noreply.github.com";

export function cleanZh(str: string): string {
  return str
    .replace(/([\u4e00-\u9fff，。！？、：；])\s+([\u4e00-\u9fff，。！？、：；])/g, "$1$2")
    .replace(/([\u4e00-\u9fff，。！？、：；])\s+([\u4e00-\u9fff，。！？、：；])/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

export function hasChineseChars(str: string | undefined | null): boolean {
  return Boolean(str && /[\u4e00-\u9fff]/.test(str));
}

async function fetchClients5Batch(
  texts: string[],
  signal?: AbortSignal
): Promise<string[] | null> {
  if (texts.length === 0) return [];
  try {
    const params = new URLSearchParams();
    for (const t of texts) {
      params.append("q", t);
    }
    const res = await fetch(
      "https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=en&tl=zh-TW",
      {
        method: "POST",
        signal,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          "User-Agent": USER_AGENT,
        },
        body: params,
      }
    );
    if (!res.ok) return null;
    const data = (await res.json()) as unknown;
    if (Array.isArray(data) && data.length === texts.length) {
      const mapped = data.map((item) => {
        if (typeof item === "string") return cleanZh(item);
        if (Array.isArray(item) && typeof item[0] === "string") {
          return cleanZh(item[0]);
        }
        return "";
      });
      if (mapped.some((s) => hasChineseChars(s))) {
        return mapped;
      }
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchGooglePostBatch(
  texts: string[],
  signal?: AbortSignal
): Promise<string[] | null> {
  if (texts.length === 0) return [];
  try {
    const joined = texts.map((t) => t.replace(/\n+/g, " ").trim()).join("\n\n");
    const res = await fetch(
      "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-TW&dt=t",
      {
        method: "POST",
        signal,
        headers: {
          "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
          "User-Agent": USER_AGENT,
        },
        body: new URLSearchParams({ q: joined }),
      }
    );
    if (!res.ok) return null;
    const json = (await res.json()) as unknown[];
    if (!Array.isArray(json[0])) return null;
    const full = (json[0] as Array<[string]>)
      .map((seg) => seg?.[0] ?? "")
      .join("");
    const parts = full.split(/\n{2,}/).map(cleanZh);
    if (parts.length === texts.length && parts.some((s) => hasChineseChars(s))) {
      return parts;
    }
    return null;
  } catch {
    return null;
  }
}

async function fetchMyMemorySingle(
  text: string,
  signal?: AbortSignal
): Promise<string | null> {
  // MyMemory enforces a 500-byte query limit
  if (Buffer.byteLength(text, "utf8") > 480) return null;

  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
      text
    )}&langpair=en|zh-TW&de=${encodeURIComponent(MYMEMORY_CONTACT)}`;
    const res = await fetch(url, {
      signal,
      headers: { "User-Agent": USER_AGENT },
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      responseStatus?: number;
      quotaFinished?: boolean;
      responseData?: { translatedText?: string };
    };
    if (data.quotaFinished || data.responseStatus !== 200) return null;
    const translated = (data.responseData?.translatedText || "").trim();
    if (
      !translated ||
      /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID LANGUAGE/i.test(translated) ||
      !hasChineseChars(translated)
    ) {
      return null;
    }
    return cleanZh(translated);
  } catch {
    return null;
  }
}

async function fetchGoogleSingle(
  text: string,
  signal?: AbortSignal
): Promise<string> {
  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=zh-TW&dt=t&q=${encodeURIComponent(
      text
    )}`;
    const res = await fetch(url, {
      signal,
      headers: { "User-Agent": USER_AGENT },
    });
    if (!res.ok) return "";
    const json = (await res.json()) as unknown[];
    if (!Array.isArray(json[0])) return "";
    const out = (json[0] as Array<[string]>)
      .map((seg) => seg?.[0] ?? "")
      .join("");
    return cleanZh(out);
  } catch {
    return "";
  }
}

export async function translateEnToZhTw(
  text: string,
  signal?: AbortSignal
): Promise<string> {
  const trimmed = text.trim();
  if (!trimmed) return "";

  const neural = await fetchMyMemorySingle(trimmed, signal);
  if (neural) return neural;

  const single = await fetchGoogleSingle(trimmed, signal);
  if (hasChineseChars(single)) return single;

  const batchFallback = await fetchClients5Batch([trimmed], signal);
  return batchFallback?.[0] ?? single;
}

export async function translateManyEnToZhTw(
  texts: string[],
  concurrency = 3
): Promise<string[]> {
  const results = new Array<string>(texts.length).fill("");
  const cleaned = texts.map((t) => String(t || "").trim());

  // Build chunks of up to 8 items (~1800 chars max) to minimize HTTP calls
  const chunks: number[][] = [];
  let current: number[] = [];
  let currentChars = 0;
  for (let i = 0; i < cleaned.length; i++) {
    if (!cleaned[i]) continue;
    const len = cleaned[i].length;
    if (current.length >= 8 || (current.length > 0 && currentChars + len > 1800)) {
      chunks.push(current);
      current = [];
      currentChars = 0;
    }
    current.push(i);
    currentChars += len;
  }
  if (current.length > 0) chunks.push(current);

  for (const idxs of chunks) {
    const slice = idxs.map((i) => cleaned[i]);
    let translated = await fetchClients5Batch(slice);
    if (!translated) {
      translated = await fetchGooglePostBatch(slice);
    }
    if (translated) {
      for (let k = 0; k < idxs.length; k++) {
        if (hasChineseChars(translated[k])) {
          results[idxs[k]] = translated[k];
        }
      }
    }
  }

  // Fill any remaining missing items via single-item fallback (MyMemory -> Google)
  const missingIdxs = cleaned
    .map((t, i) => (t && !hasChineseChars(results[i]) ? i : -1))
    .filter((i) => i >= 0);

  if (missingIdxs.length > 0) {
    let cursor = 0;
    async function worker() {
      while (cursor < missingIdxs.length) {
        const idx = missingIdxs[cursor++];
        results[idx] = await translateEnToZhTw(cleaned[idx]);
      }
    }
    await Promise.all(
      Array.from(
        { length: Math.min(concurrency, missingIdxs.length) },
        () => worker()
      )
    );
  }

  return results;
}
