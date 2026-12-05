/**
 * High-accuracy English -> Traditional Chinese (zh-TW) sentence translator.
 * Primary: MyMemory Public API (ModernMT neural engine, zero API key required,
 * far better than raw Google Translate on news headlines, idioms & proper nouns).
 * Fallback: Google Translate (`translate.googleapis.com`) when >480 bytes or rate-limited.
 */

const MYMEMORY_CONTACT = "meowtape@users.noreply.github.com";

export function cleanZh(str: string): string {
  return str
    .replace(/([\u4e00-\u9fff，。！？、：；])\s+([\u4e00-\u9fff，。！？、：；])/g, "$1$2")
    .replace(/([\u4e00-\u9fff，。！？、：；])\s+([\u4e00-\u9fff，。！？、：；])/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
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
      next: { revalidate: 86400 },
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
      !/[\u4e00-\u9fff]/.test(translated)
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
      next: { revalidate: 86400 },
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

  return fetchGoogleSingle(trimmed, signal);
}

export async function translateManyEnToZhTw(
  texts: string[],
  concurrency = 4
): Promise<string[]> {
  const results = new Array<string>(texts.length).fill("");
  let nextIdx = 0;

  async function worker() {
    while (nextIdx < texts.length) {
      const idx = nextIdx++;
      results[idx] = await translateEnToZhTw(texts[idx]);
    }
  }

  const workers = Array.from(
    { length: Math.min(concurrency, Math.max(1, texts.length)) },
    () => worker()
  );
  await Promise.all(workers);
  return results;
}
