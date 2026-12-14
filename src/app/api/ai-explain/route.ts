import { NextRequest, NextResponse } from "next/server";

export interface AiExtractedCard {
  word: string;
  ipa?: string;
  pos: string;
  zh: string;
  exampleEn: string;
  exampleZh: string;
}

interface ChatHistoryItem {
  role: "user" | "assistant";
  text: string;
}

interface AiExplainRequest {
  mode?: "explain" | "chat";
  term?: string;
  message?: string;
  context?: string;
  followUp?: string;
  history?: ChatHistoryItem[];
  apiKey?: string;
}

const VALID_POS = new Set([
  "phrase",
  "phr. v.",
  "idiom",
  "n.",
  "v.",
  "adj.",
  "adv.",
  "word",
]);

// Lightweight per-IP rate limiter when using shared server GEMINI_API_KEY
const ipWindowMap = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_MAX = 40;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

function checkServerRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipWindowMap.get(ip);
  if (!entry || now > entry.resetAt) {
    ipWindowMap.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count += 1;
  return true;
}

function normalizePos(raw: unknown, word: string): string {
  const s = String(raw ?? "")
    .trim()
    .toLowerCase();
  if (VALID_POS.has(s)) return s;
  if (s.includes("phrasal")) return "phr. v.";
  if (s.includes("idiom") || s.includes("slang")) return "idiom";
  if (s.includes("phrase") || word.includes(" ")) return "phrase";
  if (s.startsWith("n")) return "n.";
  if (s.startsWith("v")) return "v.";
  if (s.startsWith("adj")) return "adj.";
  if (s.startsWith("adv")) return "adv.";
  return word.includes(" ") ? "phrase" : "word";
}

function extractJsonObject(raw: string): string {
  const stripped = raw
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const start = stripped.indexOf("{");
  const end = stripped.lastIndexOf("}");
  if (start !== -1 && end > start) {
    return stripped.slice(start, end + 1);
  }
  return stripped;
}

async function discoverFlashModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(
        apiKey
      )}`
    );
    if (!res.ok) return [];
    const data = (await res.json()) as {
      models?: Array<{
        name?: string;
        supportedGenerationMethods?: string[];
      }>;
    };
    const names = (data.models ?? [])
      .filter(
        (m) =>
          typeof m.name === "string" &&
          Array.isArray(m.supportedGenerationMethods) &&
          m.supportedGenerationMethods.includes("generateContent")
      )
      .map((m) => m.name!.replace(/^models\//, ""))
      .filter((n) => /^gemini-/i.test(n) && !/embedding|tts|image|audio|vision|aqa/i.test(n));

    // Prefer flash / flash-lite models first (fastest & generous free tier)
    const flash = names.filter((n) => /flash/i.test(n));
    const others = names.filter((n) => !/flash/i.test(n));
    return [...flash.reverse(), ...others.reverse()].slice(0, 4);
  } catch {
    return [];
  }
}

// Cache the last working model in memory so we skip deprecated 404s on subsequent requests
let cachedWorkingModel: string | null = null;

async function callGeminiJson(
  apiKey: string,
  prompt: string
): Promise<{ ok: true; text: string } | { ok: false; status: number; message: string }> {
  const configuredModel = process.env.GEMINI_MODEL?.trim();
  const initialModels = Array.from(
    new Set(
      [
        configuredModel,
        cachedWorkingModel,
        "gemini-3.5-flash-lite",
        "gemini-3.8-flash",
        "gemini-2.5-flash",
      ].filter((m): m is string => Boolean(m))
    )
  );

  const tried = new Set<string>();
  const queue = [...initialModels];
  let discoveredAlready = false;
  let lastStatus = 500;
  let lastMessage = "Gemini API 暫時無法連線，請稍後再試。";

  while (queue.length > 0) {
    const model = queue.shift()!;
    if (tried.has(model)) continue;
    tried.add(model);

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.35,
            responseMimeType: "application/json",
          },
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          candidates?: Array<{
            content?: { parts?: Array<{ text?: string }> };
          }>;
        };
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
        if (text) {
          cachedWorkingModel = model;
          return { ok: true, text: extractJsonObject(text) };
        }
        lastStatus = 502;
        lastMessage = "AI 沒有回傳內容，請再試一次。";
        continue;
      }

      lastStatus = res.status;
      let detail = "";
      try {
        const errJson = (await res.json()) as { error?: { message?: string } };
        detail = errJson.error?.message?.trim() ?? "";
      } catch {}

      console.warn(`[ai-explain] model=${model} HTTP ${res.status}: ${detail}`);

      if (res.status === 400 || res.status === 401 || res.status === 403) {
        return {
          ok: false,
          status: res.status,
          message: detail
            ? `Gemini API Key 驗證失敗（HTTP ${res.status}）：${detail.slice(0, 120)}`
            : "Gemini API Key 無效或未啟用，請檢查金鑰是否複製完整。",
        };
      }
      if (res.status === 429) {
        lastMessage = "Gemini 免費額度暫時達上限（HTTP 429），請過幾十秒再試。";
        if (!discoveredAlready && queue.length === 0) {
          discoveredAlready = true;
          const liveModels = await discoverFlashModels(apiKey);
          for (const m of liveModels) {
            if (!tried.has(m)) queue.push(m);
          }
        }
        continue;
      }
      if (res.status === 503 || res.status === 500) {
        if (cachedWorkingModel === model) cachedWorkingModel = null;
        lastMessage = `Gemini 伺服器暫時尖峰忙碌（HTTP ${res.status}），請過幾秒再點一次！`;
        if (!discoveredAlready && queue.length === 0) {
          discoveredAlready = true;
          const liveModels = await discoverFlashModels(apiKey);
          for (const m of liveModels) {
            if (!tried.has(m)) queue.push(m);
          }
        }
        continue;
      }
      if (res.status === 404) {
        if (cachedWorkingModel === model) cachedWorkingModel = null;
        lastMessage = `找不到可用模型（HTTP 404：${detail.slice(0, 80) || model}）`;
        if (!discoveredAlready && queue.length === 0) {
          discoveredAlready = true;
          const liveModels = await discoverFlashModels(apiKey);
          for (const m of liveModels) {
            if (!tried.has(m)) queue.push(m);
          }
        }
        continue;
      }
      lastMessage = detail
        ? `Gemini 回應錯誤（HTTP ${res.status}）：${detail.slice(0, 100)}`
        : `Gemini 回應異常（HTTP ${res.status}），請稍後再試。`;
    } catch (err) {
      lastStatus = 502;
      const errMsg = err instanceof Error ? err.message : "";
      console.warn(`[ai-explain] model=${model} fetch error:`, errMsg);
      lastMessage = "無法連線到 Gemini 伺服器，請檢查網路或 VPN／代理設定。";
    }
  }

  return { ok: false, status: lastStatus, message: lastMessage };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as AiExplainRequest;
    const mode = body.mode === "chat" ? "chat" : "explain";
    const term = String(body.term ?? "").trim().slice(0, 140);
    const chatMessage = String(body.message ?? "").trim().slice(0, 400);
    const context = String(body.context ?? "").trim().slice(0, 400);
    const followUp = String(body.followUp ?? "").trim().slice(0, 300);
    const history = Array.isArray(body.history) ? body.history.slice(-8) : [];
    const clientApiKey = String(body.apiKey ?? "").trim();

    if (mode === "chat" ? !chatMessage : !term) {
      return NextResponse.json(
        { error: "請先輸入想查詢的英文片語、台詞或問題。" },
        { status: 400 }
      );
    }

    const usingServerKey = !clientApiKey && Boolean(process.env.GEMINI_API_KEY);
    const apiKey = clientApiKey || process.env.GEMINI_API_KEY || "";

    if (!apiKey) {
      return NextResponse.json({
        needsApiKey: true,
        error: "尚未設定 Gemini API Key",
      });
    }

    if (usingServerKey) {
      const ip =
        request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
        "unknown";
      if (!checkServerRateLimit(ip)) {
        return NextResponse.json(
          { error: "查詢次數較頻繁，請稍候幾分鐘再試，或貼上自己的免費 Gemini API Key。" },
          { status: 429 }
        );
      }
    }

    // ==================== STANDALONE AI CHAT ASSISTANT MODE ====================
    if (mode === "chat") {
      const transcript = history
        .map((h) => `${h.role === "user" ? "學習者" : "老師"}：${h.text}`)
        .join("\n");

      const prompt = [
        "你是親切、道地且非常熟悉美劇、電影與日常口語的英文片語助手（使用台灣繁體中文，語氣像好朋友兼口語老師）。",
        "學習者可能會直接丟一個英文片語／單字、貼一段影集台詞問意思，或針對剛才的片語繼續追問語氣、職場能不能用、有沒有類似講法。",
        transcript ? `先前的對話紀錄：\n${transcript}` : "",
        `學習者最新訊息：${chatMessage}`,
        "",
        "請回傳嚴格合法的 JSON：",
        "{",
        '  "replyZh": string (自然、好讀的台灣繁體中文回覆，2-5 句：說明語氣、使用情境與重點；若是追問就直接清楚回答),',
        '  "nuanceTag": string (若本則有解析英文片語/單字，給一個 4-10 字語氣標籤如「美劇口語 · 帶點吐槽」，純閒聊或追問可填 ""),',
        '  "card": null 或 { (只要學習者是在問某個英文片語/單字/台詞重點，或請你整理/修改單字卡，就務必回傳此物件；若是純追問語氣且沒提到新片語則回傳 null)',
        '    "word": string (精準好背的英文片語原型或單字，例如 "cut someone some slack" 或 "pull a fast one"),',
        '    "ipa": string (單字或短片語可附美式 IPA，長片語可留空 ""),',
        '    "pos": string (只能是 "phrase" | "phr. v." | "idiom" | "n." | "v." | "adj." | "adv." | "word" 其中之一),',
        '    "zh": string (精簡準確的台灣繁體中文核心意思，1-2 個最貼切釋義用「、」隔開，最多 22 字，不要夾雜英文原字以免劇透測驗),',
        '    "exampleEn": string (1 句自然道地的美劇風格英文例句),',
        '    "exampleZh": string (上面英文例句的台灣繁體中文翻譯)',
        "  }",
        "}",
      ]
        .filter(Boolean)
        .join("\n");

      const gemini = await callGeminiJson(apiKey, prompt);
      if (!gemini.ok) {
        return NextResponse.json(
          {
            error: gemini.message,
            invalidKey:
              gemini.status === 400 ||
              gemini.status === 401 ||
              gemini.status === 403,
          },
          { status: gemini.status >= 400 && gemini.status < 500 ? gemini.status : 502 }
        );
      }

      const parsed = JSON.parse(gemini.text) as {
        replyZh?: string;
        nuanceTag?: string;
        card?: Partial<AiExtractedCard> | null;
      };

      let card: AiExtractedCard | null = null;
      if (parsed.card && typeof parsed.card === "object" && parsed.card.word) {
        const w = String(parsed.card.word).trim();
        if (w) {
          card = {
            word: w,
            ipa: String(parsed.card.ipa ?? "").trim(),
            pos: normalizePos(parsed.card.pos, w),
            zh: String(parsed.card.zh ?? "").trim(),
            exampleEn: String(parsed.card.exampleEn ?? "").trim(),
            exampleZh: String(parsed.card.exampleZh ?? "").trim(),
          };
        }
      }

      return NextResponse.json({
        replyZh:
          String(parsed.replyZh ?? "").trim() ||
          "我幫你整理好了這個片語的重點，看看下方單字卡！",
        nuanceTag: String(parsed.nuanceTag ?? "").trim(),
        card,
      });
    }

    // ==================== FOLLOW-UP QUESTION MODE ====================
    if (followUp) {
      const transcript = history
        .map((h) => `${h.role === "user" ? "學習者" : "老師"}：${h.text}`)
        .join("\n");

      const prompt = [
        "你是親切、專業且熟悉美劇與道地英語口語的英文老師（使用台灣繁體中文，語氣自然清楚）。",
        `目前正在討論的英文片語/單字：${term}`,
        context ? `劇中台詞／情境：${context}` : "",
        transcript ? `先前的對話紀錄：\n${transcript}` : "",
        `學習者的新追問：${followUp}`,
        "請針對追問給予具體、實用的繁體中文解答（2-5 句，必要時可附 1 句簡短英文例句與中譯）。",
        "只回傳合法 JSON：",
        '{ "replyZh": string }',
      ]
        .filter(Boolean)
        .join("\n");

      const gemini = await callGeminiJson(apiKey, prompt);
      if (!gemini.ok) {
        return NextResponse.json(
          { error: gemini.message, invalidKey: gemini.status === 400 || gemini.status === 401 || gemini.status === 403 },
          { status: gemini.status >= 400 && gemini.status < 500 ? gemini.status : 502 }
        );
      }

      const parsed = JSON.parse(gemini.text) as { replyZh?: string };
      return NextResponse.json({
        replyZh:
          (parsed.replyZh || "").trim() ||
          "這個用法在口語中很常見，可以多留意語氣與對象的親疏關係。",
      });
    }

    // ==================== INITIAL PHRASE EXPLAIN + CARD EXTRACTION ====================
    const prompt = [
      "你是熟悉美劇、電影與母語人士日常口語的英文老師，請用「台灣繁體中文」解析學習者看到的英文片語或單字，並同時擷取精準的單字卡重點。",
      `學習者輸入的片語/單字：${term}`,
      context ? `劇中台詞或出現情境：${context}` : "",
      "",
      "請回傳嚴格合法的 JSON，格式如下：",
      "{",
      '  "nuanceTag": string (簡短 4-10 字的語氣標籤，例如「美劇口語 · 帶點吐槽」「職場常用 · 偏正式」「生活俚語 · 輕鬆」),',
      '  "explanationZh": string (2-4 句自然易懂的台灣繁體中文解說：說明為什麼這樣講、語氣強弱、影集裡常見的使用場合，以及 1 個常見替換或易混淆點),',
      '  "card": {',
      '    "word": string (標準詞條或片語原型，例如輸入 "cut me some slack" 可還原為 "cut someone some slack" 或保留最自然的片語形式；若本來就很標準就維持原樣),',
      '    "ipa": string (若是單字或簡短兩字片語可附美式 IPA 如 /.../; 長片語可留空字串 ""),',
      '    "pos": string (只能是 "phrase" | "phr. v." | "idiom" | "n." | "v." | "adj." | "adv." | "word" 其中之一),',
      '    "zh": string (精簡準確的台灣繁體中文核心意思，1-2 個最貼切釋義用「、」隔開，最多 22 字，不要夾雜英文原字以免劇透測驗),',
      '    "exampleEn": string (1 句自然道地、像美劇對話的英文例句，完整用上該片語/單字),',
      '    "exampleZh": string (上面英文例句的自然台灣繁體中文翻譯)',
      "  }",
      "}",
    ]
      .filter(Boolean)
      .join("\n");

    const gemini = await callGeminiJson(apiKey, prompt);
    if (!gemini.ok) {
      return NextResponse.json(
        { error: gemini.message, invalidKey: gemini.status === 400 || gemini.status === 401 || gemini.status === 403 },
        { status: gemini.status >= 400 && gemini.status < 500 ? gemini.status : 502 }
      );
    }

    const parsed = JSON.parse(gemini.text) as {
      nuanceTag?: string;
      explanationZh?: string;
      card?: Partial<AiExtractedCard>;
    };

    const rawCard = parsed.card ?? {};
    const extractedWord = String(rawCard.word ?? "").trim() || term;
    const card: AiExtractedCard = {
      word: extractedWord,
      ipa: String(rawCard.ipa ?? "").trim(),
      pos: normalizePos(rawCard.pos, extractedWord),
      zh: String(rawCard.zh ?? "").trim(),
      exampleEn: String(rawCard.exampleEn ?? "").trim(),
      exampleZh: String(rawCard.exampleZh ?? "").trim(),
    };

    return NextResponse.json({
      nuanceTag: String(parsed.nuanceTag ?? "道地口語").trim(),
      explanationZh: String(parsed.explanationZh ?? "").trim(),
      card,
    });
  } catch {
    return NextResponse.json(
      { error: "AI 解析發生錯誤，請稍後再試一次。" },
      { status: 500 }
    );
  }
}
