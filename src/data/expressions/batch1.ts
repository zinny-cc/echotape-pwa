import type { NativeExpression } from "@/data/nativeLines";

export const EXPRESSIONS_BATCH_1: NativeExpression[] = [
  // ======================== 1. 吐槽回嘴 (BANTER — 15) ========================
  {
    id: "good-luck-with-that",
    packId: "banter",
    line: "Good luck with that.",
    zh: "祝你好運囉（我看很難啦）。",
    scenarioZh: "朋友誇口說要在週五下班前把積了一個月的專案全部清完，你一臉不看好地吐槽「祝你好運喔」",
    dialogue: [
      {
        speaker: "A",
        en: "I'm gonna clear my entire 400-email inbox before lunch.",
        zh: "我打算在午餐前把收件匣裡四百封信全部清完。",
      },
      {
        speaker: "B",
        en: "Yeah, good luck with that.",
        zh: "喔，那祝你好運囉。",
      },
    ],
    nuanceZh: "表面是祝福，語氣平平或拉長時其實是超道地的美式反諷，意思是「你加油吧，反正我覺得不可能」。",
  },
  {
    id: "dont-get-me-started",
    packId: "banter",
    line: "Don't get me started.",
    zh: "別提了，一講我就停不下來！",
    scenarioZh: "朋友問起你對公司新導入的打卡系統有什麼看法，你滿腹怨氣回「拜託別害我開罵」",
    dialogue: [
      {
        speaker: "A",
        en: "So, how's the new landlord treating you?",
        zh: "欸，新房東對你還好嗎？",
      },
      {
        speaker: "B",
        en: "Ugh, don't get me started—he still hasn't fixed the AC.",
        zh: "拜託別提了，一講我就來氣，他冷氣到現在還沒修。",
      },
    ],
    nuanceZh: "用來表示「這件事槽點太多，一旦開講我會抱怨半小時」，後面也常接 on + 名詞（Don't get me started on traffic.）。",
  },
  {
    id: "are-you-for-real",
    packId: "banter",
    line: "Are you for real?",
    zh: "你是認真的嗎？／扯不扯啊？",
    scenarioZh: "朋友說他排隊兩小時買到限量蛋糕，結果走出店門手滑整盒掉地上，你震驚又好笑地問「真的假的？」",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, they're charging twelve bucks for an iced americano now.",
        zh: "等等，他們現在一杯冰美式要賣十二美元耶。",
      },
      {
        speaker: "B",
        en: "Are you for real? That's basically robbery.",
        zh: "你是認真的嗎？這根本搶劫吧。",
      },
    ],
    nuanceZh: "2020 年代口語超高頻！比 Are you serious? 更口語、更有驚訝或吐槽感；直接簡稱 For real? 也超常用。",
  },
  {
    id: "save-it",
    packId: "banter",
    line: "Save it.",
    zh: "省省吧／少來這套藉口。",
    scenarioZh: "朋友又放你鴿子，剛開口想掰一個聽起來就很假的理由，你直接打斷「省省吧，我不想聽」",
    dialogue: [
      {
        speaker: "A",
        en: "Look, I was totally going to text you, my phone just—",
        zh: "聽我說，我本來真的要傳訊給你，只是我手機剛好——",
      },
      {
        speaker: "B",
        en: "Save it. You forgot again, didn't you?",
        zh: "省省吧，你又忘記了對不對？",
      },
    ],
    nuanceZh: "字面是「把話省下來留著用」，常用來帥氣堵住對方的藉口或馬屁，美劇吵架或鬥嘴超愛講。",
  },
  {
    id: "knock-it-off",
    packId: "banter",
    line: "Knock it off.",
    zh: "給我適可而止／別鬧了！",
    scenarioZh: "室友在旁邊一直學你講話或狂按原子筆發出噪音，你快受不了回「別再弄了啦」",
    dialogue: [
      {
        speaker: "A",
        en: "Come on, I'm just tapping the table to the beat!",
        zh: "拜託，我只是跟著節奏敲桌子而已啦！",
      },
      {
        speaker: "B",
        en: "Seriously, knock it off. I'm trying to focus here.",
        zh: "說真的，別鬧了，我在專心做事耶。",
      },
    ],
    nuanceZh: "比 Stop doing that 道地十倍，帶點不耐煩或朋友間半開玩笑喝止的口氣，熟人互嗆很自然。",
  },
  {
    id: "who-died-and-made-you-boss",
    packId: "banter",
    line: "Who died and made you boss?",
    zh: "誰准你當老大的？／你憑什麼指揮我？",
    scenarioZh: "同輩朋友或平級同事突然開始指手畫腳分配大家做事，你翻白眼反嗆「你哪位啊？」",
    dialogue: [
      {
        speaker: "A",
        en: "Alright, you grab the snacks, and no one touches the playlist except me.",
        zh: "好了，你去買零食，然後除了我以外誰都不准動歌單。",
      },
      {
        speaker: "B",
        en: "Whoa, who died and made you boss?",
        zh: "哇靠，誰准你當老大的啊？",
      },
    ],
    nuanceZh: "經典美式吐槽神句，也可以換成 Who died and made you king/queen?，用來調侃愛發號施令的人剛剛好。",
  },
  {
    id: "dont-flatter-yourself",
    packId: "banter",
    line: "Don't flatter yourself.",
    zh: "別往自己臉上貼金了／你想太多了吧。",
    scenarioZh: "朋友自作多情以為你特地打扮是為了見他，你立刻冷笑吐他「別太自戀好嗎」",
    dialogue: [
      {
        speaker: "A",
        en: "Aw, you wore your nice shirt just to grab lunch with me?",
        zh: "喔，你特地穿這麼帥的襯衫就是為了跟我吃午餐喔？",
      },
      {
        speaker: "B",
        en: "Don't flatter yourself—I have a client meeting at two.",
        zh: "別往自己臉上貼金了，我兩點要見客戶好嗎。",
      },
    ],
    nuanceZh: "flatter 是「奉承」，don't flatter yourself 就是「別自己吹捧自己」，好友互損時幽默度滿分。",
  },
  {
    id: "bold-of-you-to-assume",
    packId: "banter",
    line: "Bold of you to assume…",
    zh: "你還真敢預設……／你哪來的自信以為……",
    scenarioZh: "朋友問你週末要不要一起早起爬山，你笑著自嘲吐槽「你竟然以為我週末起得來？」",
    dialogue: [
      {
        speaker: "A",
        en: "So you'll have the slides ready before our 9 a.m. stand-up?",
        zh: "所以你明天早上九點站立會議前會把簡報做好吧？",
      },
      {
        speaker: "B",
        en: "Bold of you to assume I'll even be awake by nine.",
        zh: "你還真敢預設我九點前起得來耶。",
      },
    ],
    nuanceZh: "2020 年代社群與美劇爆紅的冷面幽默句型！既可以吐槽對方，也超適合拿來自嘲。",
  },
  {
    id: "speak-for-yourself",
    packId: "banter",
    line: "Speak for yourself.",
    zh: "你自己才是吧／別把我拖下水！",
    scenarioZh: "朋友笑說「我們年紀大了週末都只想在家躺平」，你立刻反駁「那是你，我還很有活力好嗎！」",
    dialogue: [
      {
        speaker: "A",
        en: "Honestly, none of us are going to pass that trivia quiz.",
        zh: "老實說，我們這群人大概沒人能過那個冷知識測驗。",
      },
      {
        speaker: "B",
        en: "Hey, speak for yourself! I've been watching documentaries all week.",
        zh: "喂，你自己才是吧！我整週都在看紀錄片耶。",
      },
    ],
    nuanceZh: "對方以「我們大家都……」概括發言但你不認同時，直接回 Speak for yourself 俐落又帶點俏皮嗆味。",
  },
  {
    id: "youre-pushing-it",
    packId: "banter",
    line: "You're pushing it.",
    zh: "你快踩到我底線了／差不多夠了喔。",
    scenarioZh: "朋友開你玩笑開個沒完，越來越過火，你瞇眼警告他「差不多就好，別太超過」",
    dialogue: [
      {
        speaker: "A",
        en: "I'm just saying, your parallel parking looked like a three-act drama.",
        zh: "我只是實話實說，你剛剛路邊停車看起來像演了三幕劇。",
      },
      {
        speaker: "B",
        en: "Alright, you're pushing it. Walk home if you want.",
        zh: "好喔，你差不多夠了，想走路回家就說。",
      },
    ],
    nuanceZh: "push it 指把界線或耐性推到極限；也可以用來指時間緊繃（Leaving at 7:45 is pushing it.）。",
  },
  {
    id: "spare-me-the-details",
    packId: "banter",
    line: "Spare me the details.",
    zh: "細節就免了／拜託別講那麼細！",
    scenarioZh: "朋友剛約會完或剛鬧完肚子，正準備巨細靡遺描述所有畫面，你連忙喊停「拜託饒了我吧」",
    dialogue: [
      {
        speaker: "A",
        en: "That sketchy street food wrecked my stomach—want to hear what happened?",
        zh: "那攤怪怪的路邊攤害我腸胃大爆炸，想聽後來怎樣嗎？",
      },
      {
        speaker: "B",
        en: "Please, spare me the details. I'm literally eating right now.",
        zh: "拜託細節就免了，我正在吃飯耶。",
      },
    ],
    nuanceZh: "spare someone sth 是「免去某人的折磨」，聽到 TMI（資訊量過大）時講這句超自然又好笑。",
  },
  {
    id: "not-on-my-watch",
    packId: "banter",
    line: "Not on my watch.",
    zh: "有我在就休想／我絕不允許！",
    scenarioZh: "同事想在週五下午五點直接把沒測過的程式碼上線，你立刻跳出來阻止「只要我在就絕不准！」",
    dialogue: [
      {
        speaker: "A",
        en: "What if we just push this update live at 5 p.m. on a Friday?",
        zh: "不然我們週五下午五點直接把這個更新推上線？",
      },
      {
        speaker: "B",
        en: "Not on my watch. I actually want to enjoy my weekend.",
        zh: "有我在就休想，我還想好好過週末耶。",
      },
    ],
    nuanceZh: "原指軍人或水手「在我值班期間」，日常用來誇張搞笑地捍衛原則超有戲劇效果。",
  },
  {
    id: "quit-messing-with-me",
    packId: "banter",
    line: "Quit messing with me.",
    zh: "別耍我了／少在那邊鬧我！",
    scenarioZh: "朋友一本正經騙你說你中大獎了或老闆找你算帳，你發現他在憋笑立刻回嘴「別鬧我了！」",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, didn't you hear? They moved the flight up by three hours.",
        zh: "欸你沒聽說嗎？他們把班機提早三小時了。",
      },
      {
        speaker: "B",
        en: "Quit messing with me—I literally just checked the app!",
        zh: "少在那邊耍我了，我剛剛才看過 App 好嗎！",
      },
    ],
    nuanceZh: "比課本裡的 Stop pulling my leg 現代太多！mess with someone 就是「惡搞、捉弄、惹某人」。",
  },
  {
    id: "that-aged-poorly",
    packId: "banter",
    line: "That aged poorly.",
    zh: "這句話直接翻車了／現在回頭看超打臉。",
    scenarioZh: "朋友早上才發限動說「今天絕對不會下雨」，結果下午暴雨全身濕透，你笑他「這預言翻車得真快」",
    dialogue: [
      {
        speaker: "A",
        en: "Remember when I said this crypto coin was a guaranteed win?",
        zh: "還記得我之前說這顆幣穩賺不賠嗎？",
      },
      {
        speaker: "B",
        en: "Oof, yeah, that aged poorly.",
        zh: "嘶，對耶，那句話直接大翻車。",
      },
    ],
    nuanceZh: "超道地的 2020 年代網路與 Podcast 常用語！也可以說 That didn't age well. 或 Aged like milk.（像牛奶一樣瞬間變質）。",
  },
  {
    id: "you-asked-for-it",
    packId: "banter",
    line: "You asked for it.",
    zh: "這可是你自找的喔！",
    scenarioZh: "朋友硬要你對他的新穿搭講「百分之百的真心話」，你笑著說「這可是你逼我講的喔」",
    dialogue: [
      {
        speaker: "A",
        en: "Be brutally honest—do you actually like my new haircut?",
        zh: "老實跟我說，別客氣，你真的喜歡我的新髮型嗎？",
      },
      {
        speaker: "B",
        en: "Okay, you asked for it. It looks like a Lego minifigure.",
        zh: "好喔，這可是你自找的。看起來很像樂高小人。",
      },
    ],
    nuanceZh: "既可以用在朋友自討苦吃時吐槽「活該、自找的」，也能在開玩笑反擊前當作幽默預告。",
  },

  // ======================== 2. 日常神回覆 (COMEBACK — 15) ========================
  {
    id: "say-no-more",
    packId: "comeback",
    line: "Say no more.",
    zh: "別說了，我懂！／包在我身上。",
    scenarioZh: "朋友問你週末要不要去吃新開的深夜燒肉店而且有暢飲，你二話不說秒回「別說了，走！」",
    dialogue: [
      {
        speaker: "A",
        en: "There's a new taco spot downtown and they do half-off margaritas.",
        zh: "市中心開了間新塔可店，瑪格麗特調酒還半價。",
      },
      {
        speaker: "B",
        en: "Say no more. I'm grabbing my jacket right now.",
        zh: "別說了，我現在就抓外套出門。",
      },
    ],
    nuanceZh: "超俐落的現代口語！意思是「不用再推銷或解釋了，我完全被說服／完全明白」。",
  },
  {
    id: "im-down",
    packId: "comeback",
    line: "I'm down.",
    zh: "我＋1／我可以／算我一個！",
    scenarioZh: "朋友臨時揪下班去喝一杯或看午夜場電影，你想超自然、毫不拖泥帶水地答應",
    dialogue: [
      {
        speaker: "A",
        en: "Anyone want to grab late-night ramen after this?",
        zh: "結束後有人想去吃宵夜拉麵嗎？",
      },
      {
        speaker: "B",
        en: "Yeah, I'm totally down!",
        zh: "好啊，我完全可以！",
      },
    ],
    nuanceZh: "千萬別跟 I feel down（心情低落）搞混！對提議說 I'm down (for it) 是北美年輕人最常用的「我ok、算我一份」。",
  },
  {
    id: "ill-pass",
    packId: "comeback",
    line: "I'll pass.",
    zh: "我先 pass／這局我跳過。",
    scenarioZh: "朋友揪去坐超恐怖雲霄飛車或吃超辣挑戰餐，你想輕鬆又乾脆地婉拒",
    dialogue: [
      {
        speaker: "A",
        en: "Want to try the extra-spicy ghost pepper wings?",
        zh: "要不要試試看超辣鬼椒雞翅？",
      },
      {
        speaker: "B",
        en: "Thanks, I'll pass—I like having taste buds.",
        zh: "謝啦我先 pass，我還想要保留味覺。",
      },
    ],
    nuanceZh: "比 No, thank you 更自然隨性，禮貌拒絕吃東西、活動或提議時都超好用；加強版可以說 Hard pass.（絕對不要）。",
  },
  {
    id: "same-here",
    packId: "comeback",
    line: "Same here.",
    zh: "我也是／同感。",
    scenarioZh: "同事說自己今天沒喝到第二杯咖啡根本開不了機，你舉著空杯笑回「我也是！」",
    dialogue: [
      {
        speaker: "A",
        en: "I'm so glad it's finally Friday—this week felt endless.",
        zh: "終於到週五了真好，這週感覺超漫長。",
      },
      {
        speaker: "B",
        en: "Same here. I'm ready to do absolutely nothing tomorrow.",
        zh: "我也是，我明天已經準備好徹底放空了。",
      },
    ],
    nuanceZh: "比 Me too 更有大人感、也適用於肯定句與否定句（就算對方講 I didn't sleep well，回 Same here 照樣超自然）。",
  },
  {
    id: "makes-total-sense",
    packId: "comeback",
    line: "Makes total sense.",
    zh: "完全說得通／超合理！",
    scenarioZh: "同事解釋為什麼決定把產品發布延後一週，邏輯非常清楚，你點頭認同「完全合理」",
    dialogue: [
      {
        speaker: "A",
        en: "We moved the meetup to Thursday since half the team is traveling Wednesday.",
        zh: "因為週三一半團隊都在出差，我們把聚會改到週四了。",
      },
      {
        speaker: "B",
        en: "Got it, makes total sense.",
        zh: "了解，完全合理。",
      },
    ],
    nuanceZh: "母語者常把開頭的 That 省略，直接說 Makes sense. 或 Makes total sense.，職場跟聊天都是萬用神回。",
  },
  {
    id: "cant-complain",
    packId: "comeback",
    line: "Can't complain.",
    zh: "還不錯啦／沒什麼好抱怨的。",
    scenarioZh: "老朋友寒暄問你最近過得怎麼樣，你不想只回乾巴巴的 I'm fine，想講得像道地母語者",
    dialogue: [
      {
        speaker: "A",
        en: "Hey! Long time no see—how've you been?",
        zh: "嗨！好久不見，最近過得怎樣？",
      },
      {
        speaker: "B",
        en: "Pretty good, can't complain. How about you?",
        zh: "還不錯啦，沒什麼好抱怨的。你呢？",
      },
    ],
    nuanceZh: "英美日常寒暄最道地的回答之一，低調務實又不浮誇，比教科書的 I'm fine, thank you 自然一百倍。",
  },
  {
    id: "you-nailed-it",
    packId: "comeback",
    line: "You nailed it!",
    zh: "你超神／完全命中！",
    scenarioZh: "同事剛做完一場超精采的簡報，或朋友第一次做提拉米蘇就超好吃，你激動稱讚他",
    dialogue: [
      {
        speaker: "A",
        en: "Phew, I was so nervous during the Q&A—how did I do?",
        zh: "呼，剛才問答環節我超緊張，我表現得怎樣？",
      },
      {
        speaker: "B",
        en: "Seriously, you nailed it! The client loved every slide.",
        zh: "說真的你超神！客戶每一頁都超愛。",
      },
    ],
    nuanceZh: "nail 有「精準釘中目標」的意思，稱讚對方表演、簡報、猜測、做菜一次到位時都能用，超鼓舞人心。",
  },
  {
    id: "spot-on",
    packId: "comeback",
    line: "Spot on.",
    zh: "精準到位／一針見血。",
    scenarioZh: "朋友精準點出這部電影好看（或難看）的關鍵原因，或猜中某件事的核心，你想大讚「太準了」",
    dialogue: [
      {
        speaker: "A",
        en: "I think the app feels slow mostly because the onboarding has too many steps.",
        zh: "我覺得這 App 用起來很卡，主要是新手引導步驟太多了。",
      },
      {
        speaker: "B",
        en: "Spot on. That's exactly what users kept saying.",
        zh: "一針見血，用戶一直反映的就是這個。",
      },
    ],
    nuanceZh: "原為英式高頻用語，現在美劇與科技業也超愛用，用來誇對方的判斷、模仿、分析完全精準。",
  },
  {
    id: "couldnt-agree-more",
    packId: "comeback",
    line: "Couldn't agree more.",
    zh: "不能再同意更多／說得太對了！",
    scenarioZh: "朋友吐槽開那種本來一封信就能解決的會議根本浪費生命，你大力附和「你講得太對了」",
    dialogue: [
      {
        speaker: "A",
        en: "That whole hour-long meeting could've been a two-line Slack message.",
        zh: "剛才那一小時的會議根本兩行 Slack 訊息就能解決。",
      },
      {
        speaker: "B",
        en: "Couldn't agree more.",
        zh: "完全不能再同意更多了。",
      },
    ],
    nuanceZh: "口語常省略主詞 I，語氣強烈但非常得體，無論私下聊天還是開會附和同事觀點都超加分。",
  },
  {
    id: "no-biggie",
    packId: "comeback",
    line: "No biggie.",
    zh: "小事一樁／沒什麼大不了的。",
    scenarioZh: "朋友不小心灑了幾滴水在桌上一直連聲道歉，你揮揮手輕鬆說「小事啦別在意」",
    dialogue: [
      {
        speaker: "A",
        en: "Oh shoot, I forgot to bring your charger today!",
        zh: "慘了，我今天忘記把你的充電器帶來了！",
      },
      {
        speaker: "B",
        en: "No biggie, just bring it next time we hang out.",
        zh: "小事啦，下次見面再拿給我就好。",
      },
    ],
    nuanceZh: "是 No big deal 的超口語可愛版本，聽起來親切沒壓力，非常適合朋友、熟同事之間用。",
  },
  {
    id: "works-for-me",
    packId: "comeback",
    line: "Works for me.",
    zh: "我 OK／這個安排我可以。",
    scenarioZh: "同事或朋友提議把聚餐改到週四晚上七點，你確認行事曆沒問題後乾脆回覆",
    dialogue: [
      {
        speaker: "A",
        en: "Can we push our coffee catch-up to 3:30 instead?",
        zh: "我們喝咖啡聊近況改成三點半可以嗎？",
      },
      {
        speaker: "B",
        en: "Works for me! See you then.",
        zh: "我可以！到時候見。",
      },
    ],
    nuanceZh: "約時間、定方案時比 It's fine 聽起來積極舒服得多；問別人意見也能說 Does Friday work for you?。",
  },
  {
    id: "i-hear-you",
    packId: "comeback",
    line: "I hear you.",
    zh: "我懂你的感受／我聽進去了。",
    scenarioZh: "朋友抱怨最近工作跟生活兩頭燒很疲憊，你想表達深度同理與支持，而不是急著給建議",
    dialogue: [
      {
        speaker: "A",
        en: "I love the team, I'm just completely burned out from back-to-back launches.",
        zh: "我很喜歡團隊，只是連續上線真的讓我徹底燃燒殆盡了。",
      },
      {
        speaker: "B",
        en: "I hear you. You've been going nonstop for months.",
        zh: "我懂你的感受，你已經連續衝好幾個月沒停過了。",
      },
    ],
    nuanceZh: "不是指「我聽得到你聲音」，而是「我理解你的立場與情緒」，高情商溝通與美劇談心必備句。",
  },
  {
    id: "right-back-at-you",
    packId: "comeback",
    line: "Right back at you!",
    zh: "你也是喔！／彼此彼此！",
    scenarioZh: "朋友祝你週末愉快、或是誇你今天氣色很好，你想俐落又熱情地把祝福送回給對方",
    dialogue: [
      {
        speaker: "A",
        en: "Have an awesome weekend, and get some good sleep!",
        zh: "祝你週末愉快，好好補個眠！",
      },
      {
        speaker: "B",
        en: "Right back at you! See you Monday.",
        zh: "你也是喔！週一見。",
      },
    ],
    nuanceZh: "比 You too 更有活力更道地！不管回應祝福、誇獎，還是好友互嘴時回敬對方都超好用。",
  },
  {
    id: "thats-a-relief",
    packId: "comeback",
    line: "That's a relief.",
    zh: "鬆了一口氣／那太好了。",
    scenarioZh: "原本擔心弄丟護照或專案要重做，結果虛驚一場找到或過關了，你長吐一口氣說「好險」",
    dialogue: [
      {
        speaker: "A",
        en: "Good news—the café found your AirPods under the booth.",
        zh: "好消息，咖啡廳在座位底下找到你的 AirPods 了。",
      },
      {
        speaker: "B",
        en: "Oh, thank goodness, that's a relief!",
        zh: "謝天謝地，整個鬆了一口氣！",
      },
    ],
    nuanceZh: "也可以感嘆說 What a relief!（真是鬆了一口氣），情緒真實又自然。",
  },
  {
    id: "way-ahead-of-you",
    packId: "comeback",
    line: "Way ahead of you.",
    zh: "我早就先弄好了／早你一步！",
    scenarioZh: "朋友剛想提醒你出門前先訂位或先點咖啡，你得意一笑說「我早就搶先辦妥了」",
    dialogue: [
      {
        speaker: "A",
        en: "Hey, we should probably grab an umbrella before we head out.",
        zh: "欸，我們出門前最好拿把傘喔。",
      },
      {
        speaker: "B",
        en: "Way ahead of you—I already packed two in my tote.",
        zh: "早你一步，我已經放兩把在托特包裡了。",
      },
    ],
    nuanceZh: "比 I already did it 酷太多！帶點小小得意與默契感，美劇裡搭檔互動超常出現。",
  },

  // ======================== 3. 職場高情商 (WORKPLACE — 10) ========================
  {
    id: "dont-reinvent-the-wheel",
    packId: "workplace",
    line: "Let's not reinvent the wheel.",
    zh: "別重造輪子了／有現成的就直接沿用吧。",
    scenarioZh: "團隊想從零設計一套全新的報告模板，你想高效率建議「直接套用上季好用的版本就好」",
    dialogue: [
      {
        speaker: "A",
        en: "Should we build a brand-new onboarding deck from scratch?",
        zh: "我們要從零開始做一份全新的新人簡報嗎？",
      },
      {
        speaker: "B",
        en: "Let's not reinvent the wheel—just tweak last quarter's template.",
        zh: "別重造輪子啦，拿上季的模板微調就好。",
      },
    ],
    nuanceZh: "歐美科技與商業職場超愛用的省力金句，意思是別花力氣重做別人早就解決過的事。",
  },
  {
    id: "ill-take-it-from-here",
    packId: "workplace",
    line: "I'll take it from here.",
    zh: "接下來交給我就好。",
    scenarioZh: "同事已經把客戶資料整理好並完成前半段交接，你帥氣接手說「後面我來處理就行」",
    dialogue: [
      {
        speaker: "A",
        en: "I finished pulling all the Q3 numbers into the sheet.",
        zh: "我已經把第三季所有數據都拉進表單裡了。",
      },
      {
        speaker: "B",
        en: "Awesome, thanks—I'll take it from here and build the charts.",
        zh: "太棒了謝啦，接下來交給我來做圖表就好。",
      },
    ],
    nuanceZh: "既展現專業擔當又讓人超放心，交接任務或幫同事分擔時說這句非常加分。",
  },
  {
    id: "put-a-pin-in-that",
    packId: "workplace",
    line: "Let's put a pin in that.",
    zh: "這點我們先釘住記著，晚點再回頭討論。",
    scenarioZh: "開會時冒出一個很有趣但目前還沒時間深聊的新點子，你想先記下來不打斷會議主線",
    dialogue: [
      {
        speaker: "A",
        en: "What if we also redesign the loyalty program next year?",
        zh: "不然我們明年也順便重新設計會員制度？",
      },
      {
        speaker: "B",
        en: "Love the idea—let's put a pin in that and revisit it next month.",
        zh: "這點子很棒，我們先記下來，下個月再回頭討論。",
      },
    ],
    nuanceZh: "想像把便利貼用圖釘釘在白板上暫存，語氣比「現在不談這個」溫和尊重許多。",
  },
  {
    id: "dont-have-the-bandwidth",
    packId: "workplace",
    line: "I don't have the bandwidth.",
    zh: "我目前沒有餘力／能量見底了。",
    scenarioZh: "同事邀你順便幫忙另一個跨部門專案，你想專業又有禮貌地表達自己行程已滿",
    dialogue: [
      {
        speaker: "A",
        en: "Any chance you could help run user interviews this week?",
        zh: "你這週有辦法幫忙做幾場用戶訪談嗎？",
      },
      {
        speaker: "B",
        en: "Honestly, I just don't have the bandwidth until after Friday's launch.",
        zh: "老實說在週五上線前我真的擠不出餘力了。",
      },
    ],
    nuanceZh: "bandwidth 原指網路頻寬，現代職場用來形容時間與心智容量，比 I'm too busy 聽起來更客觀專業。",
  },
  {
    id: "run-this-by-my-manager",
    packId: "workplace",
    line: "Let me run this by my manager.",
    zh: "我先拿去給主管過目確認一下。",
    scenarioZh: "合作夥伴提出新的預算或條件，你不能當場拍板，想體面緩衝「我先跟主管對過再回覆」",
    dialogue: [
      {
        speaker: "A",
        en: "Could we extend the trial period by another two weeks?",
        zh: "我們可以把試用期再延長兩週嗎？",
      },
      {
        speaker: "B",
        en: "Sounds reasonable—let me run this by my manager and get back to you today.",
        zh: "聽起來很合理，我先給主管確認一下，今天回覆你。",
      },
    ],
    nuanceZh: "run something by someone 是「把想法／方案快速講給某人聽、徵詢同意」，職場對話極度高頻。",
  },
  {
    id: "above-my-pay-grade",
    packId: "workplace",
    line: "That's above my pay grade.",
    zh: "這超出我的職權範圍了（我領的薪水不管這塊）。",
    scenarioZh: "同事半認真半開玩笑問你公司會不會併購或調薪，你幽默聳肩說「這層級太高我管不到」",
    dialogue: [
      {
        speaker: "A",
        en: "Do you think leadership is actually going to change our remote policy?",
        zh: "你覺得高層真的會改我們的遠距辦公政策嗎？",
      },
      {
        speaker: "B",
        en: "Haha, that's way above my pay grade.",
        zh: "哈哈，這遠超出我這個層級能決定的範圍了。",
      },
    ],
    nuanceZh: "帶點自嘲幽默感，用來劃清權責界線超好用，不過對客戶或大老闆講時要注意場合別太隨便。",
  },
  {
    id: "get-the-ball-rolling",
    packId: "workplace",
    line: "Let's get the ball rolling.",
    zh: "我們先動起來吧／先把案子啟動。",
    scenarioZh: "專案方向已經大致聊完，大家還沒開始動作，你想主動破冰帶大家跨出第一步",
    dialogue: [
      {
        speaker: "A",
        en: "We still need design mockups before engineering can estimate the timeline.",
        zh: "工程團隊估時程之前，我們還需要設計稿。",
      },
      {
        speaker: "B",
        en: "Got it—I'll message Maya now to get the ball rolling.",
        zh: "了解，我現在就傳訊給 Maya，先把進度推起來。",
      },
    ],
    nuanceZh: "「讓球滾起來」就是啟動第一步、讓事情進入正軌，會議開場或收尾派工都超常聽到。",
  },
  {
    id: "back-to-square-one",
    packId: "workplace",
    line: "We're back to square one.",
    zh: "我們又回到原點了／全部重來。",
    scenarioZh: "改了五版的提案最後被客戶全盤推翻，你跟同事相視苦笑「好吧，重頭來過」",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, the vendor just pulled out of the contract?",
        zh: "等等，廠商剛退出合約了？",
      },
      {
        speaker: "B",
        en: "Yep, we're completely back to square one.",
        zh: "對，我們徹頭徹尾又回到原點了。",
      },
    ],
    nuanceZh: "源自桌遊走回第一格，比 start from the beginning 生動又有無奈共鳴感，工作生活都能用。",
  },
  {
    id: "take-this-offline",
    packId: "workplace",
    line: "Let's take this offline.",
    zh: "這個我們會後私下聊（別佔用大家開會時間）。",
    scenarioZh: "十人會議中你跟某位同事在爭論一個技術細節，大家都在旁邊乾等，你高情商喊停",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, I think the API payload format still doesn't match our schema.",
        zh: "等等，我覺得這個 API 回傳格式還是跟我們的結構對不上。",
      },
      {
        speaker: "B",
        en: "Good catch—let's take this offline right after the call so we don't hold everyone up.",
        zh: "抓得好，我們會後馬上私下對，不耽誤大家時間。",
      },
    ],
    nuanceZh: "遠距會議與跨國團隊必備救場金句！這裡的 offline 不是指斷網，而是「退出這場大會議、改私下解決」。",
  },
  {
    id: "ill-get-right-on-it",
    packId: "workplace",
    line: "I'll get right on it.",
    zh: "我馬上處理！",
    scenarioZh: "主管或同事急著需要你修改一份上線前的簡報或寄出確認信，你想俐落回應展現高效率",
    dialogue: [
      {
        speaker: "A",
        en: "Hey, could you update the pricing table before the 3 p.m. demo?",
        zh: "嗨，你可以在三點展示前把報價表更新一下嗎？",
      },
      {
        speaker: "B",
        en: "Sure thing—I'll get right on it.",
        zh: "沒問題，我馬上處理！",
      },
    ],
    nuanceZh: "比 I will do it now 專業又積極，口說或回 Slack 訊息說 On it!（處理中！）也超級道地。",
  },
];
