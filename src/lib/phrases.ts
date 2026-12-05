export interface PhraseEntry {
  /** Canonical base form, e.g. "rein in", "crack down on", "behind closed doors" */
  phrase: string;
  /** Traditional Chinese idiomatic explanation */
  zh: string;
  /** Part of speech label */
  pos: string;
  /** Whether a short object (e.g. "them", "it", "spending") can appear between verb and particle */
  separable?: boolean;
}

export interface DetectedPhraseMatch {
  /** Exact surface substring from the sentence, e.g. "rein them in" */
  surface: string;
  /** Canonical dictionary form, e.g. "rein in" */
  canonical: string;
  /** Traditional Chinese meaning (empty if heuristically detected for live translation) */
  zh: string;
  pos: string;
  /** Start and end word indices in the sentence token array */
  startWordIdx: number;
  endWordIdx: number;
}

/**
 * Curated bank of high-frequency English phrasal verbs & idioms commonly seen in
 * BBC News, GQ interviews, TED talks, and US/UK TV series.
 */
export const PHRASE_BANK: PhraseEntry[] = [
  // News, politics, tech, business idioms & phrasal verbs
  { phrase: "rein in", zh: "控制住、約束、壓制（原指勒住馬韁繩）", pos: "phr. v.", separable: true },
  { phrase: "crack down on", zh: "嚴厲打擊、強力取締", pos: "phr. v." },
  { phrase: "crack down", zh: "嚴加打擊、整頓", pos: "phr. v." },
  { phrase: "clamp down on", zh: "嚴格限制、取締", pos: "phr. v." },
  { phrase: "step down", zh: "辭職、下台、退位", pos: "phr. v." },
  { phrase: "step up", zh: "加強、加大力度、挺身而出", pos: "phr. v.", separable: true },
  { phrase: "carry out", zh: "執行、進行、貫徹", pos: "phr. v.", separable: true },
  { phrase: "rule out", zh: "排除（可能性）", pos: "phr. v.", separable: true },
  { phrase: "phase out", zh: "逐步淘汰、分階段廢除", pos: "phr. v.", separable: true },
  { phrase: "roll out", zh: "推出、全面部署、發布", pos: "phr. v.", separable: true },
  { phrase: "scale back", zh: "縮減規模、減少投入", pos: "phr. v.", separable: true },
  { phrase: "scale up", zh: "擴大尺寸、擴張規模", pos: "phr. v.", separable: true },
  { phrase: "ramp up", zh: "大幅提高、加速擴大", pos: "phr. v.", separable: true },
  { phrase: "push back", zh: "反擊、抵制、推遲", pos: "phr. v.", separable: true },
  { phrase: "back down", zh: "退讓、讓步、放棄立場", pos: "phr. v." },
  { phrase: "back up", zh: "支持、證實、備份、倒車", pos: "phr. v.", separable: true },
  { phrase: "speak out", zh: "公開發聲、大膽表態", pos: "phr. v." },
  { phrase: "call for", zh: "呼籲、要求、需要", pos: "phr. v." },
  { phrase: "call off", zh: "取消、中止", pos: "phr. v.", separable: true },
  { phrase: "call out", zh: "公開點名批評、指出問題", pos: "phr. v.", separable: true },
  { phrase: "lay off", zh: "裁員、解僱", pos: "phr. v.", separable: true },
  { phrase: "shut down", zh: "關閉、停擺、制止", pos: "phr. v.", separable: true },
  { phrase: "take over", zh: "接管、收購、取代", pos: "phr. v.", separable: true },
  { phrase: "take on", zh: "承擔、雇用、與⋯較量", pos: "phr. v.", separable: true },
  { phrase: "take off", zh: "起飛、突然走紅、脫下", pos: "phr. v.", separable: true },
  { phrase: "set up", zh: "建立、設立、安排、陷害", pos: "phr. v.", separable: true },
  { phrase: "set off", zh: "引發、觸發、出發", pos: "phr. v.", separable: true },
  { phrase: "set out", zh: "著手、闡明、動身", pos: "phr. v." },
  { phrase: "bring about", zh: "引起、導致、促成", pos: "phr. v.", separable: true },
  { phrase: "bring up", zh: "提起（話題）、養育", pos: "phr. v.", separable: true },
  { phrase: "bring down", zh: "使垮台、降低（價格等）", pos: "phr. v.", separable: true },
  { phrase: "point out", zh: "指出、點明", pos: "phr. v.", separable: true },
  { phrase: "figure out", zh: "弄清楚、想出、理解", pos: "phr. v.", separable: true },
  { phrase: "work out", zh: "解決、算出、結果順利、健身", pos: "phr. v.", separable: true },
  { phrase: "sort out", zh: "整理、解決、處理妥當", pos: "phr. v.", separable: true },
  { phrase: "turn out", zh: "結果是、證明是、出席", pos: "phr. v." },
  { phrase: "turn down", zh: "拒絕、調低（音量等）", pos: "phr. v.", separable: true },
  { phrase: "turn up", zh: "出現、現身、調高", pos: "phr. v.", separable: true },
  { phrase: "turn around", zh: "扭轉局勢、好轉、轉身", pos: "phr. v.", separable: true },
  { phrase: "come up with", zh: "想出（點子、方案）", pos: "phr. v." },
  { phrase: "come across", zh: "偶然遇見、給人⋯印象", pos: "phr. v." },
  { phrase: "come down to", zh: "歸結於、關鍵在於", pos: "phr. v." },
  { phrase: "come out", zh: "發行、公布、曝光、結果為", pos: "phr. v." },
  { phrase: "come forward", zh: "挺身而出、主動提供資訊", pos: "phr. v." },
  { phrase: "break down", zh: "分解、故障、崩潰、談判破裂", pos: "phr. v.", separable: true },
  { phrase: "break out", zh: "爆發、突然發生、逃出", pos: "phr. v." },
  { phrase: "break through", zh: "突破、取得重大進展", pos: "phr. v." },
  { phrase: "cut back on", zh: "削減、減少（開支等）", pos: "phr. v." },
  { phrase: "cut off", zh: "切斷、中斷、打斷", pos: "phr. v.", separable: true },
  { phrase: "cut down on", zh: "減少、降低攝取或用量", pos: "phr. v." },
  { phrase: "deal with", zh: "處理、應對、涉及", pos: "phr. v." },
  { phrase: "end up", zh: "最終落得、結果變成", pos: "phr. v." },
  { phrase: "fall apart", zh: "瓦解、崩潰、散架", pos: "phr. v." },
  { phrase: "fall behind", zh: "落後、跟不上", pos: "phr. v." },
  { phrase: "fall through", zh: "落空、告吹、失敗", pos: "phr. v." },
  { phrase: "find out", zh: "查明、發現、得知", pos: "phr. v.", separable: true },
  { phrase: "get away with", zh: "逃避懲罰、僥倖得逞", pos: "phr. v." },
  { phrase: "get over", zh: "克服、從⋯中走出來", pos: "phr. v." },
  { phrase: "get through", zh: "度過、完成、打通電話", pos: "phr. v." },
  { phrase: "get rid of", zh: "擺脫、除去、丟掉", pos: "phr. v." },
  { phrase: "give in", zh: "屈服、讓步、投降", pos: "phr. v." },
  { phrase: "give up", zh: "放棄、戒除、交出", pos: "phr. v.", separable: true },
  { phrase: "give away", zh: "洩露、免費贈送", pos: "phr. v.", separable: true },
  { phrase: "go through", zh: "經歷、仔細檢查、通過", pos: "phr. v." },
  { phrase: "go ahead", zh: "繼續進行、放手去做", pos: "phr. v." },
  { phrase: "go on", zh: "繼續、發生", pos: "phr. v." },
  { phrase: "hold back", zh: "抑制、阻礙、隱瞞、退縮", pos: "phr. v.", separable: true },
  { phrase: "hold on", zh: "堅持住、等一下、抓緊", pos: "phr. v." },
  { phrase: "hold up", zh: "延誤、支撐住、舉起", pos: "phr. v.", separable: true },
  { phrase: "keep up with", zh: "跟上、與⋯並駕齊驅", pos: "phr. v." },
  { phrase: "keep up", zh: "保持、繼續維持", pos: "phr. v.", separable: true },
  { phrase: "let down", zh: "讓⋯失望、辜負", pos: "phr. v.", separable: true },
  { phrase: "live up to", zh: "不辜負、符合（期待或標準）", pos: "phr. v." },
  { phrase: "look into", zh: "調查、研究、深入探討", pos: "phr. v." },
  { phrase: "look forward to", zh: "期待、盼望", pos: "phr. v." },
  { phrase: "look up to", zh: "敬仰、欽佩", pos: "phr. v." },
  { phrase: "look down on", zh: "輕視、看不起", pos: "phr. v." },
  { phrase: "look out for", zh: "留心、提防、照顧", pos: "phr. v." },
  { phrase: "make up for", zh: "彌補、補償", pos: "phr. v." },
  { phrase: "make up", zh: "編造、組成、和好、化妝", pos: "phr. v.", separable: true },
  { phrase: "make out", zh: "辨認出、理解、開立", pos: "phr. v.", separable: true },
  { phrase: "pass away", zh: "過世、去世", pos: "phr. v." },
  { phrase: "pass on", zh: "傳遞、轉交、婉拒", pos: "phr. v.", separable: true },
  { phrase: "pay off", zh: "獲得回報、還清債務", pos: "phr. v.", separable: true },
  { phrase: "pick up", zh: "撿起、學會、接送、好轉", pos: "phr. v.", separable: true },
  { phrase: "play down", zh: "淡化、輕描淡寫", pos: "phr. v.", separable: true },
  { phrase: "pull off", zh: "成功做到（難事）", pos: "phr. v.", separable: true },
  { phrase: "pull out", zh: "撤出、退出", pos: "phr. v.", separable: true },
  { phrase: "put off", zh: "推遲、延期、使反感", pos: "phr. v.", separable: true },
  { phrase: "put up with", zh: "忍受、容忍", pos: "phr. v." },
  { phrase: "put forward", zh: "提出（建議、計畫）", pos: "phr. v.", separable: true },
  { phrase: "run out of", zh: "用完、耗盡", pos: "phr. v." },
  { phrase: "run into", zh: "偶遇、遇到（困難）", pos: "phr. v." },
  { phrase: "show up", zh: "出現、現身、露面", pos: "phr. v." },
  { phrase: "show off", zh: "炫耀、賣弄", pos: "phr. v.", separable: true },
  { phrase: "sign up", zh: "報名、註冊", pos: "phr. v." },
  { phrase: "stand out", zh: "脫穎而出、顯眼", pos: "phr. v." },
  { phrase: "stand up for", zh: "支持、維護、為⋯挺身而出", pos: "phr. v." },
  { phrase: "stick to", zh: "堅持、遵守", pos: "phr. v." },
  { phrase: "sum up", zh: "總結、概括", pos: "phr. v.", separable: true },
  { phrase: "throw away", zh: "丟棄、浪費（機會）", pos: "phr. v.", separable: true },
  { phrase: "wear out", zh: "磨損、使精疲力竭", pos: "phr. v.", separable: true },
  { phrase: "wipe out", zh: "徹底消滅、摧毀", pos: "phr. v.", separable: true },
  { phrase: "wrap up", zh: "收尾、圓滿結束、包起來", pos: "phr. v.", separable: true },
  { phrase: "catch up", zh: "追上、補進度、敘舊", pos: "phr. v." },
  { phrase: "check out", zh: "查看、結帳、退房", pos: "phr. v.", separable: true },
  { phrase: "drop out", zh: "退出、輟學", pos: "phr. v." },
  { phrase: "hang out", zh: "消磨時間、聚會晃晃", pos: "phr. v." },
  { phrase: "mess up", zh: "搞砸、弄亂", pos: "phr. v.", separable: true },
  { phrase: "miss out on", zh: "錯過、錯失（機會）", pos: "phr. v." },
  { phrase: "open up", zh: "敞開心扉、開啟、開放", pos: "phr. v.", separable: true },
  { phrase: "reach out", zh: "主動聯繫、伸出援手", pos: "phr. v." },
  { phrase: "slow down", zh: "放慢速度、減緩", pos: "phr. v.", separable: true },
  { phrase: "speed up", zh: "加速、加快", pos: "phr. v.", separable: true },
  { phrase: "split up", zh: "分手、分裂、拆分", pos: "phr. v.", separable: true },
  { phrase: "tear down", zh: "拆除、推翻", pos: "phr. v.", separable: true },
  { phrase: "think over", zh: "仔細考慮", pos: "phr. v.", separable: true },
  { phrase: "try out", zh: "試用、參加選拔", pos: "phr. v.", separable: true },
  { phrase: "watch out", zh: "小心、提防", pos: "phr. v." },
  { phrase: "wind up", zh: "最終落得、結束", pos: "phr. v." },

  // Common idiomatic expressions & collocations
  { phrase: "behind closed doors", zh: "閉門進行、私下秘密地", pos: "idiom" },
  { phrase: "in the wake of", zh: "隨著⋯之後、在⋯的餘波下", pos: "idiom" },
  { phrase: "at stake", zh: "處於危急關頭、攸關成敗", pos: "idiom" },
  { phrase: "under fire", zh: "遭到嚴厲批評、飽受抨擊", pos: "idiom" },
  { phrase: "on the verge of", zh: "瀕臨、即將", pos: "idiom" },
  { phrase: "in the spotlight", zh: "成為焦點、備受矚目", pos: "idiom" },
  { phrase: "in the long run", zh: "從長遠來看", pos: "idiom" },
  { phrase: "out of the blue", zh: "出乎意料地、突然之間", pos: "idiom" },
  { phrase: "on the house", zh: "店家請客、免費招待", pos: "idiom" },
  { phrase: "a wake-up call", zh: "警鐘、令人警醒的事件", pos: "idiom" },
  { phrase: "make sense", zh: "有道理、說得通", pos: "idiom" },
  { phrase: "take for granted", zh: "視為理所當然", pos: "idiom" },
  { phrase: "by and large", zh: "大體而言、總的來說", pos: "idiom" },
  { phrase: "so far", zh: "到目前為止", pos: "idiom" },
  { phrase: "as soon as possible", zh: "盡快", pos: "idiom" },
  { phrase: "in charge of", zh: "負責、掌管", pos: "idiom" },
  { phrase: "in favor of", zh: "支持、贊成", pos: "idiom" },
  { phrase: "in favour of", zh: "支持、贊成（英式拼法）", pos: "idiom" },
  { phrase: "in spite of", zh: "儘管、不顧", pos: "idiom" },
  { phrase: "on behalf of", zh: "代表⋯", pos: "idiom" },
  { phrase: "at the expense of", zh: "以⋯為代價", pos: "idiom" },
  { phrase: "in terms of", zh: "就⋯而言、在⋯方面", pos: "idiom" },
  { phrase: "a matter of time", zh: "只是時間早晚的問題", pos: "idiom" },
  { phrase: "break the ice", zh: "打破僵局、破冰", pos: "idiom" },
  { phrase: "cut corners", zh: "偷工減料、走捷徑", pos: "idiom" },
  { phrase: "hit the nail on the head", zh: "一針見血、說到點子上", pos: "idiom" },
  { phrase: "once in a blue moon", zh: "千載難逢、極少發生", pos: "idiom" },
  { phrase: "the tip of the iceberg", zh: "冰山一角", pos: "idiom" },
  { phrase: "under the weather", zh: "身體微恙、不太舒服", pos: "idiom" },
  { phrase: "set the record straight", zh: "澄清事實、以正視聽", pos: "idiom" },
  { phrase: "put the record straight", zh: "澄清事實、以正視聽", pos: "idiom" },
  { phrase: "draw to a close", zh: "接近尾聲、畫下句點", pos: "idiom" },
  { phrase: "bear in mind", zh: "記住、銘記在心", pos: "idiom" },
  { phrase: "keep in mind", zh: "記在心裡、留意", pos: "idiom" },
  { phrase: "change of heart", zh: "改變心意", pos: "idiom" },
  { phrase: "double down on", zh: "加倍押注、更加堅持", pos: "phr. v." },
  { phrase: "cash in on", zh: "趁機獲利、大撈一筆", pos: "phr. v." },
  { phrase: "zero in on", zh: "鎖定、集中焦點於", pos: "phr. v." },
  { phrase: "weigh in on", zh: "對⋯發表意見、介入評論", pos: "phr. v." },
  { phrase: "tap into", zh: "開發利用、切入（市場／潛力）", pos: "phr. v." },
];

const IRREGULAR_VERBS: Record<string, string> = {
  ran: "run",
  running: "run",
  came: "come",
  coming: "come",
  went: "go",
  gone: "go",
  going: "go",
  took: "take",
  taken: "take",
  taking: "take",
  gave: "give",
  given: "give",
  giving: "give",
  made: "make",
  making: "make",
  got: "get",
  gotten: "get",
  getting: "get",
  held: "hold",
  holding: "hold",
  kept: "keep",
  keeping: "keep",
  laid: "lay",
  laying: "lay",
  led: "lead",
  paid: "pay",
  putting: "put",
  brought: "bring",
  broke: "break",
  broken: "break",
  breaking: "break",
  fell: "fall",
  fallen: "fall",
  found: "find",
  stood: "stand",
  stuck: "stick",
  threw: "throw",
  thrown: "throw",
  tore: "tear",
  torn: "tear",
  wore: "wear",
  worn: "wear",
  wound: "wind",
  caught: "catch",
  spoke: "speak",
  spoken: "speak",
  hung: "hang",
  shook: "shake",
  struck: "strike",
  drew: "draw",
  drawn: "draw",
  bore: "bear",
  borne: "bear",
  thought: "think",
  shutting: "shut",
  cutting: "cut",
  setting: "set",
  letting: "let",
  hitting: "hit",
  splitting: "split",
};

function simpleVerbBase(word: string): string[] {
  const w = word.toLowerCase();
  const out = [w];
  if (IRREGULAR_VERBS[w]) out.push(IRREGULAR_VERBS[w]);
  if (w.endsWith("ies") && w.length > 4) out.push(w.slice(0, -3) + "y");
  if (w.endsWith("es") && w.length > 3) out.push(w.slice(0, -2));
  if (w.endsWith("s") && w.length > 2) out.push(w.slice(0, -1));
  if (w.endsWith("ied") && w.length > 4) out.push(w.slice(0, -3) + "y");
  if (w.endsWith("ed") && w.length > 3) {
    out.push(w.slice(0, -1));
    out.push(w.slice(0, -2));
    if (w.length > 4 && w[w.length - 3] === w[w.length - 4]) {
      out.push(w.slice(0, -3));
    }
  }
  if (w.endsWith("ing") && w.length > 4) {
    out.push(w.slice(0, -3));
    out.push(w.slice(0, -3) + "e");
    if (w.length > 5 && w[w.length - 4] === w[w.length - 5]) {
      out.push(w.slice(0, -4));
    }
  }
  return Array.from(new Set(out));
}

export function tokenizeSentenceWords(sentence: string): string[] {
  const matches = sentence.match(/[A-Za-z][A-Za-z'’-]*/g);
  return matches ? matches.map((m) => m.replace(/[’‘]/g, "'")) : [];
}

/**
 * Look up a canonical or surface phrase directly in our curated phrase bank.
 */
export function lookupCuratedPhrase(rawPhrase: string): PhraseEntry | null {
  const cleaned = rawPhrase
    .replace(/[’‘]/g, "'")
    .replace(/[^a-zA-Z\s'-]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
  if (!cleaned) return null;

  const exact = PHRASE_BANK.find((p) => p.phrase === cleaned);
  if (exact) return exact;

  // Match inflected verb or separable object inside phrase, e.g. "reining them in" -> "rein in"
  const words = cleaned.split(" ");
  if (words.length >= 2) {
    const firstBases = simpleVerbBase(words[0]);
    for (const entry of PHRASE_BANK) {
      const pWords = entry.phrase.split(" ");
      if (!firstBases.includes(pWords[0])) continue;
      // Direct inflected match (same length, remaining words match)
      if (
        words.length === pWords.length &&
        pWords.slice(1).every((pw, i) => pw === words[i + 1])
      ) {
        return entry;
      }
      // Separable phrasal verb match: verb + 1..3 object words + particle
      if (
        entry.separable &&
        pWords.length === 2 &&
        words.length >= 3 &&
        words.length <= 5 &&
        words[words.length - 1] === pWords[1]
      ) {
        return entry;
      }
    }
  }
  return null;
}

const PRONOUN_OR_DET = new Set([
  "me", "you", "him", "her", "it", "us", "them",
  "myself", "yourself", "himself", "herself", "itself", "ourselves", "themselves",
  "this", "that", "these", "those", "the", "a", "an", "my", "your", "his", "her", "our", "their", "all",
]);

/**
 * Given a sentence and the word the user tapped, detect any matching phrasal verb or idiom
 * covering that tapped word (supports separable phrasal verbs like "rein them in"!).
 */
export function detectPhraseAroundWord(
  sentence: string,
  tappedWord: string
): DetectedPhraseMatch | null {
  if (!sentence || !tappedWord) return null;
  const words = tokenizeSentenceWords(sentence);
  if (words.length < 2) return null;

  const targetLower = tappedWord.replace(/[’‘]/g, "'").toLowerCase().trim();
  const targetIndices: number[] = [];
  words.forEach((w, i) => {
    if (w.toLowerCase() === targetLower) targetIndices.push(i);
  });
  if (targetIndices.length === 0) return null;

  let bestMatch: DetectedPhraseMatch | null = null;

  for (const tIdx of targetIndices) {
    // Check every entry in PHRASE_BANK
    for (const entry of PHRASE_BANK) {
      const pWords = entry.phrase.split(" ");
      const pLen = pWords.length;

      // 1. Contiguous match window around tIdx (allowing verb inflection on first word)
      const minStart = Math.max(0, tIdx - pLen + 1);
      const maxStart = Math.min(words.length - pLen, tIdx);
      for (let start = minStart; start <= maxStart; start++) {
        const firstBases = simpleVerbBase(words[start]);
        if (!firstBases.includes(pWords[0])) continue;
        let ok = true;
        for (let k = 1; k < pLen; k++) {
          if (words[start + k].toLowerCase() !== pWords[k]) {
            ok = false;
            break;
          }
        }
        if (ok) {
          const surface = words.slice(start, start + pLen).join(" ");
          if (!bestMatch || pLen > bestMatch.canonical.split(" ").length) {
            bestMatch = {
              surface,
              canonical: entry.phrase,
              zh: entry.zh,
              pos: entry.pos,
              startWordIdx: start,
              endWordIdx: start + pLen - 1,
            };
          }
        }
      }

      // 2. Separable phrasal verb match: verb + 1..3 intervening object words + particle
      if (entry.separable && pLen === 2) {
        const [baseVerb, particle] = pWords;
        // Case A: tapped word is the verb (or inside), look ahead 2..4 words for particle
        for (let start = Math.max(0, tIdx - 3); start <= tIdx; start++) {
          if (!simpleVerbBase(words[start]).includes(baseVerb)) continue;
          for (let gap = 1; gap <= 3; gap++) {
            const end = start + gap + 1;
            if (end >= words.length) break;
            if (tIdx < start || tIdx > end) continue;
            if (words[end].toLowerCase() === particle) {
              // Ensure intervening words look like a short object (not a clause boundary)
              const middle = words.slice(start + 1, end);
              const validMiddle =
                middle.length === 1 ||
                PRONOUN_OR_DET.has(middle[0].toLowerCase());
              if (validMiddle) {
                const surface = words.slice(start, end + 1).join(" ");
                if (!bestMatch) {
                  bestMatch = {
                    surface,
                    canonical: entry.phrase,
                    zh: entry.zh,
                    pos: entry.pos,
                    startWordIdx: start,
                    endWordIdx: end,
                  };
                }
              }
            }
          }
        }
      }
    }
  }

  return bestMatch;
}

/**
 * Lightweight grammatical heuristic to guess whether the tapped word functions as
 * a verb, noun, adjective, or adverb inside `contextSentence` so we rank the
 * matching part of speech first!
 */
export function inferContextPos(
  sentence: string,
  tappedWord: string
): "v." | "n." | "adj." | "adv." | null {
  if (!sentence || !tappedWord) return null;
  const words = tokenizeSentenceWords(sentence).map((w) => w.toLowerCase());
  const target = tappedWord.replace(/[’‘]/g, "'").toLowerCase().trim();
  const idx = words.indexOf(target);
  if (idx === -1) return null;

  const prev = words[idx - 1] ?? "";
  const next = words[idx + 1] ?? "";

  const MODALS_AND_AUX = new Set([
    "can", "can't", "cannot", "could", "couldn't", "will", "won't", "would", "wouldn't",
    "should", "shouldn't", "must", "mustn't", "may", "might", "shall",
    "do", "don't", "does", "doesn't", "did", "didn't", "to", "let's",
    "have", "has", "had", "haven't", "hasn't", "hadn't",
  ]);
  const BE_VERBS = new Set(["am", "is", "are", "was", "were", "be", "been", "being"]);
  const SUBJECT_PRONOUNS = new Set(["i", "you", "we", "they", "he", "she", "it"]);
  const DETERMINERS = new Set([
    "the", "a", "an", "this", "that", "these", "those",
    "my", "your", "his", "her", "its", "our", "their", "some", "any", "every", "each", "no", "another",
  ]);
  const PREPOSITIONS = new Set([
    "in", "on", "at", "for", "with", "during", "after", "before", "amid", "amidst",
    "into", "through", "under", "over", "after", "despite", "following", "against", "of", "from", "by",
  ]);
  const ADJ_MODIFIERS = new Set(["very", "so", "quite", "rather", "extremely", "too", "more", "most", "less", "deeply", "highly"]);
  const NON_NOUN_NEXT = new Set([
    "of", "in", "on", "at", "to", "for", "with", "from", "by", "into", "over", "under", "about", "after", "before",
    "is", "isn't", "are", "aren't", "was", "wasn't", "were", "weren't", "be", "been", "being",
    "has", "hasn't", "have", "haven't", "had", "hadn't",
    "do", "don't", "does", "doesn't", "did", "didn't",
    "will", "won't", "would", "wouldn't", "can", "can't", "could", "couldn't", "should", "shouldn't", "may", "might", "must", "mustn't",
    "that", "which", "who", "whom", "whose", "where", "when", "while", "as", "and", "or", "but", "if", "because", "than",
  ]);
  const LOOKS_ADJECTIVAL =
    /(ing|ed|ive|ous|ful|less|al|ic|able|ible|ant|ent|ary|ory)$/.test(target) &&
    target.length >= 4;

  if (MODALS_AND_AUX.has(prev)) return "v.";
  if (BE_VERBS.has(prev)) {
    if (target.endsWith("ed") || target.endsWith("ing")) {
      // Passive/progressive verb when followed by preposition/object or sentence end (e.g. "were smuggled into")
      if (!next || NON_NOUN_NEXT.has(next)) return "v.";
      return "v.";
    }
    if (LOOKS_ADJECTIVAL) return "adj.";
  }
  if (ADJ_MODIFIERS.has(prev)) return "adj.";
  if (SUBJECT_PRONOUNS.has(prev) && next && !DETERMINERS.has(prev)) return "v.";

  // "in bruising Senate hearing", "a bruising battle", "the telling clue" -> adj. before a noun!
  if ((DETERMINERS.has(prev) || PREPOSITIONS.has(prev)) && next && !NON_NOUN_NEXT.has(next)) {
    if (LOOKS_ADJECTIVAL) return "adj.";
  }

  if (DETERMINERS.has(prev)) {
    return "n.";
  }
  if (target.endsWith("ly") && target.length > 4) return "adv.";
  return null;
}
