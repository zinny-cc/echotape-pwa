import { EXPRESSIONS_BATCH_1 } from "./expressions/batch1";
import { EXPRESSIONS_BATCH_2 } from "./expressions/batch2";
import { EXPRESSIONS_BATCH_3 } from "./expressions/batch3";
import { EXPRESSIONS_BATCH_4 } from "./expressions/batch4";

export type ExpressionPackId =
  | "banter"
  | "comeback"
  | "workplace"
  | "feelings"
  | "social"
  | "dating"
  | "daily"
  | "opinions";

export interface ExpressionPackMeta {
  id: ExpressionPackId;
  label: string;
  enTag: string;
  tone: "terracotta" | "sage" | "slate" | "ochre" | "plum" | "rose" | "olive" | "espresso";
}

export interface NativeDialogueTurn {
  speaker: "A" | "B";
  en: string;
  zh: string;
}

export interface NativeExpression {
  id: string;
  packId: ExpressionPackId;
  line: string;
  zh: string;
  scenarioZh: string;
  dialogue: [NativeDialogueTurn, NativeDialogueTurn];
  nuanceZh: string;
}

export const EXPRESSION_PACKS: ExpressionPackMeta[] = [
  { id: "banter", label: "吐槽回嘴", enTag: "BANTER", tone: "terracotta" },
  { id: "comeback", label: "日常神回覆", enTag: "COMEBACK", tone: "sage" },
  { id: "workplace", label: "職場高情商", enTag: "WORK", tone: "slate" },
  { id: "feelings", label: "情緒人際", enTag: "VIBES", tone: "ochre" },
  { id: "social", label: "社交聚會", enTag: "SOCIAL", tone: "olive" },
  { id: "dating", label: "曖昧戀愛", enTag: "DATING", tone: "rose" },
  { id: "daily", label: "生活突發", enTag: "DAILY", tone: "espresso" },
  { id: "opinions", label: "觀點辯論", enTag: "TAKES", tone: "plum" },
];

const CORE_EXPRESSIONS: NativeExpression[] = [
  // ======================== 1. 吐槽回嘴 (BANTER) ========================
  {
    id: "dont-push-your-luck",
    packId: "banter",
    line: "Don't push your luck.",
    zh: "別得寸進尺！",
    scenarioZh: "朋友已經讓你請吃午餐，還順口要你載他去機場，你想吐槽他「別得寸進尺」",
    dialogue: [
      {
        speaker: "A",
        en: "Thanks for lunch! Think you could also drive me to the airport?",
        zh: "謝啦請我吃午餐！你順便載我去機場好不好？",
      },
      {
        speaker: "B",
        en: "Hey, don't push your luck.",
        zh: "喂，別得寸進尺喔。",
      },
    ],
    nuanceZh: "字面是「別推你的運氣」，實際指占了便宜還想要更多。類似說法：Quit while you're ahead.",
  },
  {
    id: "give-me-a-break",
    packId: "banter",
    line: "Give me a break.",
    zh: "拜託饒了我吧／少來這套。",
    scenarioZh: "同事遲到一小時還扯是因為貓咪擋在門口，你翻白眼想說「少來這套！」",
    dialogue: [
      {
        speaker: "A",
        en: "I swear, my cat locked me out of the apartment!",
        zh: "我發誓，是我家貓把我鎖在門外的！",
      },
      {
        speaker: "B",
        en: "Oh, give me a break. You overslept again.",
        zh: "少來這套，你又睡過頭了吧。",
      },
    ],
    nuanceZh: "語氣重一點表示「別扯了、受夠了」；放軟說 Cut me a break 則是「放我一馬」。",
  },
  {
    id: "cut-me-some-slack",
    packId: "banter",
    line: "Cut me some slack.",
    zh: "放我一馬吧／別對我這麼嚴格。",
    scenarioZh: "你剛入職第一週不小心按錯按鍵，對方一直唸，你想求饒「放我一馬吧」",
    dialogue: [
      {
        speaker: "A",
        en: "You forgot to attach the PDF again?",
        zh: "你又忘記附 PDF 檔了？",
      },
      {
        speaker: "B",
        en: "Come on, cut me some slack—it's my first week!",
        zh: "拜託放我一馬，我才剛來第一週耶！",
      },
    ],
    nuanceZh: "slack 原指繩子鬆弛的餘裕，「多給我一點鬆度」就是別逼太緊。",
  },
  {
    id: "suit-yourself",
    packId: "banter",
    line: "Suit yourself.",
    zh: "隨便你囉（愛聽不聽）。",
    scenarioZh: "你提醒朋友外面快下雨要帶傘，他硬說不用，你聳肩回「隨便你囉」",
    dialogue: [
      {
        speaker: "A",
        en: "I'm not bringing an umbrella, I'll be fine.",
        zh: "我才不要帶傘，沒事啦。",
      },
      {
        speaker: "B",
        en: "Suit yourself, just don't complain when you're soaked.",
        zh: "隨便你囉，淋成落湯雞別抱怨就好。",
      },
    ],
    nuanceZh: "帶點微微無奈或「反正我勸過了」的語氣，比 Whatever 更禮貌自然。",
  },
  {
    id: "dont-hold-your-breath",
    packId: "banter",
    line: "Don't hold your breath.",
    zh: "別抱太大期望（有得等了）。",
    scenarioZh: "朋友期待公司今年會突然發超大筆年終，你冷靜吐槽「我看別抱太大期望」",
    dialogue: [
      {
        speaker: "A",
        en: "Maybe they'll finally give us a raise this quarter.",
        zh: "說不定他們這季終於會幫我們加薪。",
      },
      {
        speaker: "B",
        en: "Yeah, I wouldn't hold my breath.",
        zh: "嗯，我看你別抱太大期望。",
      },
    ],
    nuanceZh: "字面是「別憋氣等」，因為等到斷氣都等不到！美劇超常用 I wouldn't hold my breath.",
  },
  {
    id: "look-whos-talking",
    packId: "banter",
    line: "Look who's talking!",
    zh: "看看是誰在講這種話！（你還好意思說我）",
    scenarioZh: "整天滑手機熬夜的朋友竟然唸你太晚睡，你立刻反嗆「你還好意思說我！」",
    dialogue: [
      {
        speaker: "A",
        en: "You really need to stop staying up past 2 a.m.",
        zh: "你真的不能再超過凌晨兩點還不睡了。",
      },
      {
        speaker: "B",
        en: "Look who's talking! You texted me at 3:30 last night.",
        zh: "你還好意思說我！你昨晚三點半還在傳訊給我。",
      },
    ],
    nuanceZh: "專門回擊「五十步笑百步」的朋友，語氣帶點調侃超道地。",
  },
  {
    id: "not-buying-it",
    packId: "banter",
    line: "I'm not buying it.",
    zh: "我才不信這套！",
    scenarioZh: "朋友扯了一堆理由說他絕對沒偷吃你冰箱裡的布丁，你冷笑回「我才不信」",
    dialogue: [
      {
        speaker: "A",
        en: "I have no idea who ate your pudding—maybe it expired?",
        zh: "我不知道誰吃掉你布丁的，說不定過期被丟了？",
      },
      {
        speaker: "B",
        en: "Yeah, I'm not buying it. You literally have a spoon in your hand.",
        zh: "少來，我才不信這套。你手上還拿著湯匙耶。",
      },
    ],
    nuanceZh: "這裡的 buy 是「買單、相信」，I'm not buying it 是現代美劇質疑藉口最高頻的說法。",
  },
  {
    id: "youre-on-your-own",
    packId: "banter",
    line: "You're on your own.",
    zh: "你自己看著辦吧（我不管你了）。",
    scenarioZh: "朋友執意要在老闆面前開個高風險玩笑，你先撇清說「那你自己保重囉」",
    dialogue: [
      {
        speaker: "A",
        en: "I'm gonna tell the boss his slide deck looks boring.",
        zh: "我要去跟老闆說他的簡報看起來很無聊。",
      },
      {
        speaker: "B",
        en: "Good luck with that—you're on your own.",
        zh: "祝你好運，這件事你自己看著辦喔。",
      },
    ],
    nuanceZh: "表示「這件事我幫不了你／不陪你淌渾水」，語氣輕鬆到嚴肅都能用。",
  },
  {
    id: "nice-try",
    packId: "banter",
    line: "Nice try.",
    zh: "想得美／這招沒用啦。",
    scenarioZh: "朋友想藉口換話題逃避付飲料錢，你一眼識破笑說「想得美，這招沒用」",
    dialogue: [
      {
        speaker: "A",
        en: "Oh look, isn't that your favorite bakery over there?",
        zh: "欸你看，那邊不是你最愛的麵包店嗎？",
      },
      {
        speaker: "B",
        en: "Nice try. You still owe me a coffee.",
        zh: "想轉移話題喔，你還是欠我一杯咖啡。",
      },
    ],
    nuanceZh: "識破對方小心思時的萬用神句，美劇幾乎每集都會聽到。",
  },
  {
    id: "get-over-yourself",
    packId: "banter",
    line: "Get over yourself.",
    zh: "別太自以為是了／別自我感覺太良好。",
    scenarioZh: "朋友一進咖啡廳就覺得全場都在偷看他，你忍不住吐槽「別自我感覺太良好」",
    dialogue: [
      {
        speaker: "A",
        en: "I think everyone in this café is staring at my new jacket.",
        zh: "我覺得這間咖啡廳大家都在看我的新外套。",
      },
      {
        speaker: "B",
        en: "Oh please, get over yourself.",
        zh: "拜託，別自我感覺太良好了好嗎。",
      },
    ],
    nuanceZh: "熟人之間調侃很自然；對不熟的人講則比較嗆，使用時要注意對象。",
  },

  // ======================== 2. 日常神回覆 (COMEBACK) ========================
  {
    id: "tell-me-about-it",
    packId: "comeback",
    line: "Tell me about it.",
    zh: "可不是嗎！／我太懂了（深有同感）。",
    scenarioZh: "同事抱怨週一早上塞車塞到懷疑人生，你完全感同身受想回「可不是嗎！」",
    dialogue: [
      {
        speaker: "A",
        en: "Monday traffic was an absolute nightmare today.",
        zh: "今天週一的交通簡直是場惡夢。",
      },
      {
        speaker: "B",
        en: "Tell me about it. It took me over an hour.",
        zh: "可不是嗎！我整整花了一個多小時。",
      },
    ],
    nuanceZh: "千萬別翻成「告訴我吧」！它其實是「不用你說我也懂，我也有同樣慘痛經歷」。",
  },
  {
    id: "you-read-my-mind",
    packId: "comeback",
    line: "You read my mind.",
    zh: "你說中我心聲了！／跟我想到一塊去了。",
    scenarioZh: "你正想提議晚餐去吃拉麵，對方竟然搶先說出一樣的話，你驚呼「你會讀心術嗎」",
    dialogue: [
      {
        speaker: "A",
        en: "Anyone else craving hot ramen right now?",
        zh: "還有人現在超想吃熱騰騰的拉麵嗎？",
      },
      {
        speaker: "B",
        en: "You read my mind! Let's go.",
        zh: "你簡直會讀心術！走吧。",
      },
    ],
    nuanceZh: "這裡的 read 是過去式，發音唸 /red/（像紅色 red），不要唸成 /riːd/ 喔！",
  },
  {
    id: "beat-me-to-it",
    packId: "comeback",
    line: "You beat me to it.",
    zh: "被你搶先一步了！",
    scenarioZh: "你剛打算伸手去拿最後一塊甜點，或剛要提出同一個點子，對方先下手了",
    dialogue: [
      {
        speaker: "A",
        en: "I already booked the table for 7 p.m.",
        zh: "我已經先訂好晚上七點的位子了。",
      },
      {
        speaker: "B",
        en: "Oh, you beat me to it! Thanks.",
        zh: "喔，被你搶先一步了！謝啦。",
      },
    ],
    nuanceZh: "任何「正想做卻被別人早一步完成」的場合都超好用。",
  },
  {
    id: "fair-enough",
    packId: "comeback",
    line: "Fair enough.",
    zh: "有道理／好吧，這我接受。",
    scenarioZh: "對方解釋為什麼不能參加聚餐，理由很合理，你乾脆回「好吧，有道理」",
    dialogue: [
      {
        speaker: "A",
        en: "I'm gonna skip tonight—I have a 6 a.m. flight tomorrow.",
        zh: "我今晚先不去了，明天早上六點的飛機。",
      },
      {
        speaker: "B",
        en: "Fair enough. Get some rest!",
        zh: "合理啦，早點休息！",
      },
    ],
    nuanceZh: "英美劇出現率第一名的萬用收尾詞，禮貌又不顯得敷衍。",
  },
  {
    id: "sounds-like-a-plan",
    packId: "comeback",
    line: "Sounds like a plan.",
    zh: "就這麼說定了！／聽起來很棒。",
    scenarioZh: "跟朋友敲定週末先喝咖啡再去看電影，你想爽快答應「就這麼說定了！」",
    dialogue: [
      {
        speaker: "A",
        en: "How about coffee at two, then we catch the four o'clock movie?",
        zh: "兩點先喝咖啡，再去趕四點的電影怎麼樣？",
      },
      {
        speaker: "B",
        en: "Sounds like a plan!",
        zh: "就這麼說定了！",
      },
    ],
    nuanceZh: "比 OK, good plan 自然一百倍，母語者敲定行程時最常講。",
  },
  {
    id: "count-me-in",
    packId: "comeback",
    line: "Count me in!",
    zh: "算我一份！",
    scenarioZh: "朋友揪團週末去露營或團購美食，你想超積極舉手說「算我一份！」",
    dialogue: [
      {
        speaker: "A",
        en: "We're ordering Thai food for the whole office.",
        zh: "我們要幫全辦公室訂泰式料理。",
      },
      {
        speaker: "B",
        en: "Ooh, definitely count me in!",
        zh: "喔，絕對算我一份！",
      },
    ],
    nuanceZh: "反義是 Count me out.（別算我／我先pass）。",
  },
  {
    id: "take-your-word-for-it",
    packId: "comeback",
    line: "I'll take your word for it.",
    zh: "我就信你這一次／你說了算。",
    scenarioZh: "朋友拍胸脯保證這家巷口小店超好吃，你半信半疑笑說「好喔我姑且信你」",
    dialogue: [
      {
        speaker: "A",
        en: "Trust me, this tiny spot has the best dumplings in town.",
        zh: "信我，這間小店有全城最好吃的水餃。",
      },
      {
        speaker: "B",
        en: "Alright, I'll take your word for it.",
        zh: "好吧，我就信你這一次。",
      },
    ],
    nuanceZh: "當自己沒親眼見過但願意相信對方的判斷時用，帶點輕鬆俏皮感。",
  },
  {
    id: "that-checks-out",
    packId: "comeback",
    line: "That checks out.",
    zh: "難怪／完全合理（不意外）。",
    scenarioZh: "朋友說他昨晚喝了三杯冰美式難怪睡不著，你點頭笑說「完全合理、不意外」",
    dialogue: [
      {
        speaker: "A",
        en: "I had three iced espressos at 8 p.m. and couldn't sleep all night.",
        zh: "我晚上八點喝了三杯冰美式，結果整晚睡不著。",
      },
      {
        speaker: "B",
        en: "Yeah, that checks out.",
        zh: "嗯，完全合理，不意外。",
      },
    ],
    nuanceZh: "2020 年代美劇與 Podcast 超級高頻反應！原指「核對無誤」，口語用來回「難怪、說得通」。",
  },
  {
    id: "youre-all-good",
    packId: "comeback",
    line: "You're all good.",
    zh: "沒事啦／完全不用在意。",
    scenarioZh: "朋友遲到十分鐘或不小心撞到你一直猛道歉，你想自然又親切地說「沒事啦！」",
    dialogue: [
      {
        speaker: "A",
        en: "I'm so sorry I'm running ten minutes late!",
        zh: "超抱歉我晚到十分鐘！",
      },
      {
        speaker: "B",
        en: "Hey, you're all good—I literally just got here too.",
        zh: "沒事啦，我也才剛到而已。",
      },
    ],
    nuanceZh: "現代北美與澳紐母語者回應道歉最自然的說法，比 It doesn't matter 親切舒服超多。",
  },
  {
    id: "long-story-short",
    packId: "comeback",
    line: "Long story short…",
    zh: "長話短說……",
    scenarioZh: "跟朋友講一段曲折離奇的經歷，你想跳過繁瑣細節直接講重點",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, how did you end up in the wrong city?",
        zh: "等等，你怎麼最後跑到別的城市去了？",
      },
      {
        speaker: "B",
        en: "Long story short, I got on the express train by mistake.",
        zh: "長話短說，我搭錯特快車了。",
      },
    ],
    nuanceZh: "聊天必備過場句，也可以說 To make a long story short…",
  },

  // ======================== 3. 職場高情商 (WORKPLACE) ========================
  {
    id: "lets-touch-base",
    packId: "workplace",
    line: "Let's touch base.",
    zh: "我們再碰個頭／快速同步一下進度。",
    scenarioZh: "你想約同事週五下午花 10 分鐘簡單對一下專案近況，不想講得太正式",
    dialogue: [
      {
        speaker: "A",
        en: "Things are moving fast on the launch.",
        zh: "上線進度推進得很快。",
      },
      {
        speaker: "B",
        en: "Let's touch base tomorrow morning for ten minutes.",
        zh: "我們明天早上快速同步十分鐘吧。",
      },
    ],
    nuanceZh: "源於棒球「觸壘」，歐美職場最常用來指簡短對齊進度。",
  },
  {
    id: "keep-me-in-the-loop",
    packId: "workplace",
    line: "Keep me in the loop.",
    zh: "有新消息記得同步我。",
    scenarioZh: "同事要跟客戶談合作細節，你希望之後有進度都要讓你知情",
    dialogue: [
      {
        speaker: "A",
        en: "I'm meeting with the client this afternoon.",
        zh: "我今天下午要跟客戶開會。",
      },
      {
        speaker: "B",
        en: "Great, please keep me in the loop once you hear back.",
        zh: "太好了，有消息再麻煩同步我一下。",
      },
    ],
    nuanceZh: "in the loop = 在資訊圈裡；被漏掉沒通知則是 out of the loop。",
  },
  {
    id: "im-swamped",
    packId: "workplace",
    line: "I'm swamped right now.",
    zh: "我現在忙翻了／焦頭爛額。",
    scenarioZh: "同事臨時丟新任務過來，你手邊已經堆滿專案，想自然表達「我現在忙到炸」",
    dialogue: [
      {
        speaker: "A",
        en: "Got a minute to review this draft?",
        zh: "有空幫我看一下這份草稿嗎？",
      },
      {
        speaker: "B",
        en: "Sorry, I'm completely swamped right now—can it wait till 4?",
        zh: "抱歉我現在忙翻了，四點再看可以嗎？",
      },
    ],
    nuanceZh: "swamp 是沼澤，「陷入沼澤」比 I'm very busy 生動地道許多。",
  },
  {
    id: "play-it-by-ear",
    packId: "workplace",
    line: "Let's play it by ear.",
    zh: "我們到時候看情況再說吧。",
    scenarioZh: "週末天氣或會議結束時間還不確定，你想說「先不綁死，到時候隨機應變」",
    dialogue: [
      {
        speaker: "A",
        en: "Should we book dinner after the workshop?",
        zh: "工作坊結束後要先訂晚餐嗎？",
      },
      {
        speaker: "B",
        en: "Not sure when we'll wrap up—let's just play it by ear.",
        zh: "不確定幾點結束，我們看情況再說吧。",
      },
    ],
    nuanceZh: "原指不看樂譜、憑耳朵即興演奏，引申為「見機行事、隨機應變」。",
  },
  {
    id: "call-it-a-day",
    packId: "workplace",
    line: "Let's call it a day.",
    zh: "今天先到這吧／收工！",
    scenarioZh: "跟團隊開完馬拉松會議、大家精疲力竭，你想宣布「今天先收工吧」",
    dialogue: [
      {
        speaker: "A",
        en: "My brain is totally fried after those slides.",
        zh: "做完這幾頁簡報我腦袋快燒乾了。",
      },
      {
        speaker: "B",
        en: "Same here. Let's call it a day and finish tomorrow.",
        zh: "我也是，今天先收工，明天再繼續吧。",
      },
    ],
    nuanceZh: "如果是晚上聚會散場，則會說 Let's call it a night.",
  },
  {
    id: "sleep-on-it",
    packId: "workplace",
    line: "I'll sleep on it.",
    zh: "我回去想一晚再決定。",
    scenarioZh: "對方提出一個重要提案要你拍板，你想高情商緩衝「讓我沉澱一晚再回覆」",
    dialogue: [
      {
        speaker: "A",
        en: "So, do you want to take the transfer to London?",
        zh: "那你要接調派倫敦的機會嗎？",
      },
      {
        speaker: "B",
        en: "It's a big move—let me sleep on it and tell you tomorrow.",
        zh: "這是個大決定，讓我思考一晚明天答覆你。",
      },
    ],
    nuanceZh: "遇到買大東西或重要決定不想當場答應時，超級自然又體面。",
  },
  {
    id: "on-the-same-page",
    packId: "workplace",
    line: "We're on the same page.",
    zh: "我們有共識／想法一致。",
    scenarioZh: "跟同事討論完專案目標，想確認彼此理解一致沒有落差",
    dialogue: [
      {
        speaker: "A",
        en: "Just to make sure we're on the same page—we launch Friday?",
        zh: "確認一下我們有共識，是週五上線對吧？",
      },
      {
        speaker: "B",
        en: "Yep, completely on the same page.",
        zh: "對，完全一致。",
      },
    ],
    nuanceZh: "翻在同一頁書上，開會收尾確認共識時幾乎必用。",
  },
  {
    id: "out-of-my-hands",
    packId: "workplace",
    line: "It's out of my hands.",
    zh: "這不在我的掌控範圍／我也無能為力。",
    scenarioZh: "客戶催促審核進度，但決定權已經交給法務部門，你想委婉說明自己無法干預",
    dialogue: [
      {
        speaker: "A",
        en: "Can you speed up the budget approval?",
        zh: "你能幫我加快預算審核嗎？",
      },
      {
        speaker: "B",
        en: "I wish I could, but it's out of my hands now.",
        zh: "我也想幫忙，但現在決定權不在我手上了。",
      },
    ],
    nuanceZh: "比 I can't do anything 更有職場專業感，不會顯得推卸責任。",
  },
  {
    id: "just-a-heads-up",
    packId: "workplace",
    line: "Just a heads-up…",
    zh: "先跟你打聲招呼／提前提醒你一下……",
    scenarioZh: "開會前想先私訊提醒主管今天簡報順序有調整，避免他措手不及",
    dialogue: [
      {
        speaker: "A",
        en: "Just a heads-up, the client pushed our call back 30 minutes.",
        zh: "先提醒你一下，客戶把我們的電話會議延後三十分鐘了。",
      },
      {
        speaker: "B",
        en: "Thanks for the heads-up!",
        zh: "感謝提前通知！",
      },
    ],
    nuanceZh: "Slack 和 Email 開場神句，口說直接當名詞 a heads-up 使用。",
  },
  {
    id: "circle-back",
    packId: "workplace",
    line: "Let's circle back on that.",
    zh: "這個議題我們待會再回頭討論。",
    scenarioZh: "會議講到一半偏題卡關，你想俐落把節奏拉回主軸、晚點再處理這個細節",
    dialogue: [
      {
        speaker: "A",
        en: "What about the pricing tier for enterprise users?",
        zh: "那企業用戶的定價方案呢？",
      },
      {
        speaker: "B",
        en: "Good point—let's circle back on that after we finalize the demo.",
        zh: "問得好，我們先定案展示內容，晚點再回頭討論定價。",
      },
    ],
    nuanceZh: "矽谷科技業與跨國會議必學詞，用來禮貌暫緩岔題超好用。",
  },

  // ======================== 4. 情緒人際 (FEELINGS) ========================
  {
    id: "slipped-my-mind",
    packId: "feelings",
    line: "It completely slipped my mind.",
    zh: "我完全忘得一乾二淨了！",
    scenarioZh: "不小心忘記回覆朋友訊息或忘記帶東西，想自然道歉說「完全從我腦海溜走了」",
    dialogue: [
      {
        speaker: "A",
        en: "Did you remember to pick up the tickets?",
        zh: "你記得去拿票了嗎？",
      },
      {
        speaker: "B",
        en: "Oh no, it completely slipped my mind!",
        zh: "糟了，我完全忘得一乾二淨！",
      },
    ],
    nuanceZh: "比 I forgot 更有「真是不小心閃神」的柔和感。",
  },
  {
    id: "no-hard-feelings",
    packId: "feelings",
    line: "No hard feelings.",
    zh: "別往心裡去／我沒生氣（不計前嫌）。",
    scenarioZh: "跟朋友小小爭執完或婉拒了對方邀請，想確認彼此沒芥蒂",
    dialogue: [
      {
        speaker: "A",
        en: "Sorry I couldn't make it to your show last night.",
        zh: "抱歉昨晚沒辦法去看你的演出。",
      },
      {
        speaker: "B",
        en: "Seriously, no hard feelings. We'll catch up soon!",
        zh: "真的沒關係別放心理，我們很快再約！",
      },
    ],
    nuanceZh: "美劇和好經典台詞，用來化解尷尬超有效。",
  },
  {
    id: "im-over-it",
    packId: "feelings",
    line: "I'm totally over it.",
    zh: "我早就放下了／已經無感了。",
    scenarioZh: "朋友關心你是不是還在為上次沒錄取或前任難過，你想帥氣表示「早就翻篇了」",
    dialogue: [
      {
        speaker: "A",
        en: "Are you still upset about not getting that apartment?",
        zh: "你還在難過沒租到那間公寓嗎？",
      },
      {
        speaker: "B",
        en: "Honestly, I'm totally over it. Found a much better place.",
        zh: "老實說早就放下了，我找到更棒的房子。",
      },
    ],
    nuanceZh: "get over sth 是「走出／放下」，I'm over it 也可以指「對某件事受夠、懶得管了」。",
  },
  {
    id: "rings-a-bell",
    packId: "feelings",
    line: "That rings a bell.",
    zh: "聽起來很耳熟耶！",
    scenarioZh: "對方提起一個演員名字或餐廳，你覺得好像在哪聽過卻一時想不起來",
    dialogue: [
      {
        speaker: "A",
        en: "Have you ever been to that jazz bar called Blue Note?",
        zh: "你去過那間叫 Blue Note 的爵士酒吧嗎？",
      },
      {
        speaker: "B",
        en: "Hmm, the name definitely rings a bell.",
        zh: "嗯，這名字聽起來超耳熟的。",
      },
    ],
    nuanceZh: "「敲響記憶的鈴鐺」，完全想不起來則是 Doesn't ring a bell.",
  },
  {
    id: "take-it-easy",
    packId: "feelings",
    line: "Take it easy.",
    zh: "放輕鬆／別太累／保重（道別）。",
    scenarioZh: "朋友因為小失誤緊張兮兮，你想安撫他「放輕鬆，沒事的」",
    dialogue: [
      {
        speaker: "A",
        en: "I'm freaking out about tomorrow's presentation!",
        zh: "我對明天的簡報緊張到快崩潰了！",
      },
      {
        speaker: "B",
        en: "Hey, take it easy. You've practiced this ten times.",
        zh: "喂，放輕鬆啦，你都練了十遍了。",
      },
    ],
    nuanceZh: "道別時說 Take it easy! 也超道地，意思就像「慢走、保重、週末愉快」。",
  },
  {
    id: "my-bad-spaced-out",
    packId: "feelings",
    line: "My bad, I totally spaced out.",
    zh: "我的錯，我剛整個放空了。",
    scenarioZh: "開會或聊天時不小心神遊沒聽到對方剛講的話，想自然自嘲化解尷尬",
    dialogue: [
      {
        speaker: "A",
        en: "Hello? Earth to Alex—did you hear what I said?",
        zh: "哈囉？回神啦，你有聽到我剛說什麼嗎？",
      },
      {
        speaker: "B",
        en: "My bad, I totally spaced out. Say that again?",
        zh: "拍謝，我剛完全放空了，再說一次？",
      },
    ],
    nuanceZh: "space out = 放空、神遊到外太空；my bad 是美式口語超常見的「我的錯」。",
  },
  {
    id: "dont-take-it-personally",
    packId: "feelings",
    line: "Don't take it personally.",
    zh: "別往心裡去（不是針對你）。",
    scenarioZh: "上司今天臉超臭對大家都很冷淡，你安慰剛被嚇到的同事「他不是針對你」",
    dialogue: [
      {
        speaker: "A",
        en: "Did I do something wrong? He barely said hi to me.",
        zh: "我做錯什麼了嗎？他幾乎沒跟我打招呼。",
      },
      {
        speaker: "B",
        en: "Don't take it personally—he's just stressed about the deadline.",
        zh: "別往心裡去，他只是為了截止日壓力大而已。",
      },
    ],
    nuanceZh: "take sth personally = 把事情當作針對自己而走心。",
  },
  {
    id: "not-end-of-the-world",
    packId: "feelings",
    line: "It's not the end of the world.",
    zh: "天又沒塌下來／沒那麼嚴重啦。",
    scenarioZh: "朋友不小心打翻咖啡或錯過一班車懊惱不已，你溫柔安慰「沒那麼嚴重啦」",
    dialogue: [
      {
        speaker: "A",
        en: "Ugh, I just missed the last express bus!",
        zh: "天啊，我剛錯過最後一班快車了！",
      },
      {
        speaker: "B",
        en: "Hey, it's not the end of the world—we'll grab a cab.",
        zh: "沒事啦又不是世界末日，我們叫計程車就好。",
      },
    ],
    nuanceZh: "安慰人時最溫暖又生活化的道地說法。",
  },
  {
    id: "im-torn",
    packId: "feelings",
    line: "I'm torn between the two.",
    zh: "我在這兩個之間超糾結。",
    scenarioZh: "點餐或挑旅行地點兩個都好想要、選不出來，你想說「我整個選擇困難」",
    dialogue: [
      {
        speaker: "A",
        en: "Kyoto or Lisbon for your autumn trip?",
        zh: "秋天旅行要去京都還是里斯本？",
      },
      {
        speaker: "B",
        en: "I'm honestly torn between the two.",
        zh: "老實說我在這兩個之間超級糾結。",
      },
    ],
    nuanceZh: "torn 是 tear（撕裂）的過去分詞，「心被扯成兩半」超傳神！",
  },
  {
    id: "made-my-day",
    packId: "feelings",
    line: "That totally made my day!",
    zh: "這讓我今天超開心！",
    scenarioZh: "本來心情普通，結果收到朋友驚喜的咖啡或暖心誇獎，你想開心道謝",
    dialogue: [
      {
        speaker: "A",
        en: "I grabbed your favorite oat latte on the way over.",
        zh: "我順路幫你買了你最愛的燕麥拿鐵。",
      },
      {
        speaker: "B",
        en: "Aw, thank you—that totally made my day!",
        zh: "天啊謝謝你，今天整個心情都變超好了！",
      },
    ],
    nuanceZh: "make someone's day = 讓某人一整天都開心起來，超級加分的暖心句。",
  },
];

export const NATIVE_EXPRESSIONS: NativeExpression[] = [
  ...CORE_EXPRESSIONS,
  ...EXPRESSIONS_BATCH_1,
  ...EXPRESSIONS_BATCH_2,
  ...EXPRESSIONS_BATCH_3,
  ...EXPRESSIONS_BATCH_4,
];

export function getTodayExpressionIndex(now = new Date()): number {
  const daySeed = Math.floor(
    Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000
  );
  // Start on "Don't push your luck." (index 0) on 2026-12-05 and rotate daily
  return (((daySeed - 20792) % NATIVE_EXPRESSIONS.length) + NATIVE_EXPRESSIONS.length) % NATIVE_EXPRESSIONS.length;
}
