import type { NativeExpression } from "@/data/nativeLines";

export const EXPRESSIONS_BATCH_3: NativeExpression[] = [
  // ======================== 5. 社交聚會 (SOCIAL - 5) ========================
  {
    id: "thanks-for-having-me",
    packId: "social",
    line: "Thanks for having me.",
    zh: "謝謝你的招待／感謝邀我來。",
    scenarioZh: "去朋友家吃完晚餐或參加完家裡聚會準備離開，你想禮貌又自然地謝謝主人招待",
    dialogue: [
      {
        speaker: "A",
        en: "The homemade pasta was unreal—seriously, thanks for having me!",
        zh: "你親手做的義大利麵也太好吃了吧——真的謝謝你邀我來！",
      },
      {
        speaker: "B",
        en: "Anytime! I'm so glad you could come by.",
        zh: "別客氣啦！超開心你能過來玩。",
      },
    ],
    nuanceZh: "作客告辭或上 Podcast 節目結尾時必講的道地客套話，比 Thank you for inviting me 自然非常多。",
  },
  {
    id: "all-peopled-out",
    packId: "social",
    line: "I'm all peopled out.",
    zh: "我社交電量耗盡了／今天見太多人累癱了。",
    scenarioZh: "連續跑了兩場聚會跟飯局，朋友又問晚上要不要續攤，你想委婉說自己已經社交過載",
    dialogue: [
      {
        speaker: "A",
        en: "Are you coming to trivia night after this?",
        zh: "等等結束後你要不要一起去酒吧益智問答之夜？",
      },
      {
        speaker: "B",
        en: "Honestly, I'm all peopled out—I just need my couch and silence.",
        zh: "老實說我社交電量已經歸零了，現在只想癱在沙發上放空。",
      },
    ],
    nuanceZh: "把名詞 people 當動詞用，all peopled out 是 2020 年代 I 人（內向者）超愛用的現代口語，指「跟人互動到沒電了」。",
  },
  {
    id: "text-me-when-you-get-home",
    packId: "social",
    line: "Text me when you get home.",
    zh: "到家傳個訊息給我喔。",
    scenarioZh: "晚上跟朋友聚完散場各自搭車回家，你想叮嚀對方安全到家報個平安",
    dialogue: [
      {
        speaker: "A",
        en: "My ride's here—see you next week!",
        zh: "我叫的車到了，下週見！",
      },
      {
        speaker: "B",
        en: "Get home safe, and text me when you get home!",
        zh: "路上小心，到家記得傳訊跟我說一聲喔！",
      },
    ],
    nuanceZh: "歐美朋友間最經典的「報平安」表達方式，簡短又暖心，常搭配 Get home safe. 一起說。",
  },
  {
    id: "lets-wing-it",
    packId: "social",
    line: "Let's wing it.",
    zh: "我們就隨機應變／走一步算一步吧。",
    scenarioZh: "週末臨時起意要去海邊或逛街，完全沒排行程，你想帥氣提議「別規劃了，直接即興發揮」",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, did anyone actually make dinner reservations for tonight?",
        zh: "等等，今晚的晚餐有人先訂位嗎？",
      },
      {
        speaker: "B",
        en: "Nope! Let's just wing it and see what looks good downtown.",
        zh: "完全沒有！我們就隨興走吧，到市區看哪家順眼就吃哪家。",
      },
    ],
    nuanceZh: "wing it 原指舞台劇演員沒背熟台詞、在側台（wings）臨時臨場發揮，口語用來指「不做準備直接即興上陣」。",
  },
  {
    id: "youre-a-lifesaver",
    packId: "social",
    line: "You're a lifesaver!",
    zh: "你真是我的救星！",
    scenarioZh: "派對前夕你忘記買冰塊或手機沒電快崩潰，朋友剛好伸出援手，你想超浮誇道謝",
    dialogue: [
      {
        speaker: "A",
        en: "Hey, I brought an extra portable charger and some ice for the drinks.",
        zh: "欸，我多帶了一顆行動電源，還順便買了飲料要用的冰塊。",
      },
      {
        speaker: "B",
        en: "Oh my gosh, you're a lifesaver! I completely forgot both.",
        zh: "天啊你簡直是我的救星！這兩樣我都忘得一乾二淨。",
      },
    ],
    nuanceZh: "比 Thank you so much 更有情緒張力，對方幫了你一個燃眉之急的小忙時用這句超討喜。",
  },

  // ======================== 6. 曖昧戀愛 (DATING - 25) ========================
  {
    id: "we-just-clicked",
    packId: "dating",
    line: "We just clicked.",
    zh: "我們一拍即合／超合拍的。",
    scenarioZh: "剛跟交友軟體配對的對象第一次約會完，閨蜜逼問感覺如何，你笑著說「我們超有話聊、一拍即合」",
    dialogue: [
      {
        speaker: "A",
        en: "So how was the first date? Was it awkward at all?",
        zh: "所以第一次約會怎麼樣？會不會很尷尬？",
      },
      {
        speaker: "B",
        en: "Not at all—we talked for four hours straight. We just clicked.",
        zh: "完全不會！我們一口氣聊了四小時，整個一拍即合。",
      },
    ],
    nuanceZh: "click 就像兩塊拼圖「喀擦」一聲完美扣上，形容第一次見面就頻率超對、自然投緣。",
  },
  {
    id: "huge-red-flag",
    packId: "dating",
    line: "That's a huge red flag.",
    zh: "這根本超大警訊／超雷的扣分點。",
    scenarioZh: "朋友說約會對象對餐廳服務生超沒禮貌，還一直講前任壞話，你立刻拉警報勸他快逃",
    dialogue: [
      {
        speaker: "A",
        en: "He snapped his fingers at the waiter and joked about never tipping.",
        zh: "他居然對服務生彈手指，還開玩笑說自己從來不給小費。",
      },
      {
        speaker: "B",
        en: "Yikes, run. That's a huge red flag.",
        zh: "天啊快逃，這根本超大警訊好嗎。",
      },
    ],
    nuanceZh: "現代戀愛文化最高頻詞！red flag 指對象身上暗示未來會很雷的危險訊號，也能形容各種人事物的警訊。",
  },
  {
    id: "total-green-flag",
    packId: "dating",
    line: "Total green flag.",
    zh: "超級加分項／根本優質好對象。",
    scenarioZh: "朋友分享曖昧對象不只記得她對堅果過敏，還主動把車門邊積水那側留給自己，你狂讚超加分",
    dialogue: [
      {
        speaker: "A",
        en: "He remembered I hate cilantro and asked the chef to leave it off.",
        zh: "他居然記得我不吃香菜，還主動請廚房不要加。",
      },
      {
        speaker: "B",
        en: "Aw, okay, total green flag. Keep him!",
        zh: "天啊好暖，這根本超大加分項，快收編！",
      },
    ],
    nuanceZh: "跟 red flag 相對，green flag 是 2020 年代社群與戀愛 Podcast 超夯詞，用來稱讚讓人安心的貼心特質。",
  },
  {
    id: "he-ghosted-me",
    packId: "dating",
    line: "He ghosted me.",
    zh: "他搞消失了／人間蒸發直接不回訊。",
    scenarioZh: "原本跟對方每天甜言蜜語聊不停，結果約會完隔天他突然音訊全無，你氣噗噗跟朋友抱怨",
    dialogue: [
      {
        speaker: "A",
        en: "Did you ever hear back from that guy from Hinge?",
        zh: "後來那個在 Hinge 上認識的男生有回你嗎？",
      },
      {
        speaker: "B",
        en: "Nope, he completely ghosted me after our third date.",
        zh: "沒有，第三次約會完他就徹底搞消失了。",
      },
    ],
    nuanceZh: "ghost 當動詞指「像鬼一樣突然消失、完全斷聯不讀不回」，現代交友必學詞，被搞消失就說 I got ghosted.",
  },
  {
    id: "are-we-exclusive",
    packId: "dating",
    line: "Are we exclusive?",
    zh: "我們現在是專一交往了嗎？（只跟彼此約會嗎？）",
    scenarioZh: "跟曖昧對象密集約會快兩個月，你想鼓起勇氣確認雙方是不是已經刪掉交友軟體、只跟彼此發展",
    dialogue: [
      {
        speaker: "A",
        en: "I really like where this is heading, so I gotta ask—are we exclusive?",
        zh: "我真的很喜歡我們現在的相處，所以我得問清楚——我們現在算專一對象了嗎？",
      },
      {
        speaker: "B",
        en: "Honestly, I deleted the apps weeks ago. I'm only seeing you.",
        zh: "老實說我幾週前就把交友軟體刪了，我現在只跟你約會。",
      },
    ],
    nuanceZh: "歐美約會文化在正式確認交往前會先談 exclusivity（排他性／只約彼此），問這句就是進入穩定關係的關鍵一步。",
  },
  {
    id: "catching-feelings",
    packId: "dating",
    line: "I'm catching feelings.",
    zh: "我好像暈船了／開始動真情了。",
    scenarioZh: "本來講好只是輕鬆約會不認真，結果你發現自己整天都在想對方，忍不住跟好友坦承自己暈了",
    dialogue: [
      {
        speaker: "A",
        en: "I thought you said you were keeping things super casual with him?",
        zh: "你之前不是說跟他只是輕鬆玩玩、不走心嗎？",
      },
      {
        speaker: "B",
        en: "I know, I know… but I think I'm catching feelings.",
        zh: "我知道啦……但我好像真的開始暈船了。",
      },
    ],
    nuanceZh: "catch feelings 字面像「染上感冒一樣沾上感情」，超傳神形容「不知不覺動心、開始暈船」。",
  },
  {
    id: "were-just-talking",
    packId: "dating",
    line: "We're just talking.",
    zh: "我們只是在聊天認識中（曖昧初期）。",
    scenarioZh: "朋友看你最近一直抱著手機偷笑，起鬨問是不是脫單了，你笑著解釋還在剛開始聊天的階段",
    dialogue: [
      {
        speaker: "A",
        en: "Ooh, who are you smiling at? Is that your new boyfriend?",
        zh: "喔～你在對誰笑這麼甜？是新男友嗎？",
      },
      {
        speaker: "B",
        en: "Relax, we're just talking! We haven't even gone on a real date yet.",
        zh: "冷靜好嗎，我們才剛在聊而已！連正式約會都還沒去呢。",
      },
    ],
    nuanceZh: "現代戀愛裡的「talking stage（聊天曖昧期）」——還沒正式交往，但已經明顯互有好感、每天傳訊互動。",
  },
  {
    id: "out-of-my-league",
    packId: "dating",
    line: "He's way out of my league.",
    zh: "他跟我完全不在同一個檔次／我高攀不起啦。",
    scenarioZh: "朋友鼓吹你去跟咖啡廳裡超帥又有氣質的對象搭訕，你自嘲「他條件太好了吧，我哪配得上」",
    dialogue: [
      {
        speaker: "A",
        en: "Just go say hi to him! You've been staring for ten minutes.",
        zh: "就過去打個招呼啊！你都偷看人家十分鐘了。",
      },
      {
        speaker: "B",
        en: "Are you kidding? He's way out of my league.",
        zh: "開什麼玩笑？他根本天菜等級，我高攀不起啦。",
      },
    ],
    nuanceZh: "league 原指職業運動聯盟分級，out of someone's league 形容對方條件太頂、覺得自己配不上；加 way 更道地。",
  },
  {
    id: "not-ready-to-settle-down",
    packId: "dating",
    line: "I'm not ready to settle down.",
    zh: "我還沒準備好定下來。",
    scenarioZh: "聊到未來感情規劃，你想坦白自己現在重心在事業和探索世界，還沒打算這麼快步入穩定或婚姻",
    dialogue: [
      {
        speaker: "A",
        en: "Do you see yourself moving in with someone anytime soon?",
        zh: "你最近有打算跟另一半同居或穩定下來嗎？",
      },
      {
        speaker: "B",
        en: "Honestly, I'm still figuring out my career—I'm not ready to settle down yet.",
        zh: "老實說我事業還在摸索期，還沒準備好這麼快定下來。",
      },
    ],
    nuanceZh: "settle down 在感情語境裡專指「收心定下來、進入長期穩定關係或結婚生子」。",
  },
  {
    id: "taking-things-slow",
    packId: "dating",
    line: "We're taking things slow.",
    zh: "我們慢慢來，不急著推進關係。",
    scenarioZh: "剛走出上一段戀情不久又遇到很不錯的新對象，你想跟朋友說這次不想衝太快、想穩紮穩打",
    dialogue: [
      {
        speaker: "A",
        en: "You two look super cute together—have you met his friends yet?",
        zh: "你們兩個看起來超配的！你見過他朋友了嗎？",
      },
      {
        speaker: "B",
        en: "Not yet, we're taking things slow and just enjoying getting to know each other.",
        zh: "還沒啦，我們打算慢慢來，先好好享受互相認識的過程。",
      },
    ],
    nuanceZh: "現代戀愛很常用 take things slow / take it slow 來表達「不急著確認名分或進展太快，照舒服的步調走」。",
  },
  {
    id: "see-where-this-goes",
    packId: "dating",
    line: "Let's see where this goes.",
    zh: "我們順其自然，看看會怎麼發展吧。",
    scenarioZh: "剛開始約會幾次氣氛很好，兩人都還不想給關係貼太死板的標籤，想先輕鬆相處看看",
    dialogue: [
      {
        speaker: "A",
        en: "I had an amazing time tonight, even if I'm moving in six months.",
        zh: "今晚我超開心的，雖然我半年後可能就要搬家了。",
      },
      {
        speaker: "B",
        en: "Don't overthink it—let's just see where this goes.",
        zh: "別想那麼多啦，我們先順其自然看看會怎麼發展。",
      },
    ],
    nuanceZh: "既浪漫又留有空間的一句話，但在某些情境下也可能是對方暫時不想承諾的委婉訊號，看語境判斷！",
  },
  {
    id: "definitely-a-spark",
    packId: "dating",
    line: "There's definitely a spark.",
    zh: "我們之間絕對有火花／超來電的。",
    scenarioZh: "跟曖昧對象並肩散步時不小心碰到手，整個人心跳加速，回家立刻跟閨蜜尖叫報告",
    dialogue: [
      {
        speaker: "A",
        en: "So? Friend vibes, or did you actually feel something?",
        zh: "所以呢？純朋友的感覺，還是真的有來電？",
      },
      {
        speaker: "B",
        en: "Oh, there's definitely a spark. I couldn't stop grinning the whole way home.",
        zh: "喔，絕對超有火花！我一路回家嘴角完全壓不下來。",
      },
    ],
    nuanceZh: "spark 指兩人之間的曖昧電流與心動感；反之如果完全沒感覺，就會說 I didn't feel a spark.",
  },
  {
    id: "got-the-ick",
    packId: "dating",
    line: "I got the ick.",
    zh: "我瞬間冷掉了／突然大解嗨。",
    scenarioZh: "原本對曖昧對象超有好感，結果看他做了一個莫名尷尬的小動作後，濾鏡瞬間碎滿地、再也心動不起來",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, weren't you obsessed with him last week? What happened?",
        zh: "等等，你上週不是還迷他迷得要死嗎？發生什麼事了？",
      },
      {
        speaker: "B",
        en: "He clapped when the plane landed and I instantly got the ick.",
        zh: "他飛機降落的時候竟然跟著拍手，我瞬間整個大冷掉。",
      },
    ],
    nuanceZh: "2020 年代 TikTok 與英美戀愛實境秀（如 Love Island）爆紅詞！the ick 專指原本很喜歡，卻因某個微不足道的小瞬間突然滅火解嗨。",
  },
  {
    id: "sending-mixed-signals",
    packId: "dating",
    line: "She's sending mixed signals.",
    zh: "她忽冷忽熱的／給的訊號讓人摸不透。",
    scenarioZh: "對方一下主動約吃飯狂丟球，隔兩天又愛理不理像陌生人，你一頭霧水跟兄弟求救",
    dialogue: [
      {
        speaker: "A",
        en: "Why haven't you asked her out again?",
        zh: "你怎麼還沒再約她出去？",
      },
      {
        speaker: "B",
        en: "I can't tell if she's into me—she's been sending mixed signals all week.",
        zh: "我完全搞不懂她對我有沒有意思，她這整週都忽冷忽熱的。",
      },
    ],
    nuanceZh: "mixed signals 直譯是「混雜的訊號」，在曖昧期指對方舉動前後矛盾，讓你猜不透到底是喜歡還是沒興趣。",
  },
  {
    id: "dont-lead-him-on",
    packId: "dating",
    line: "Don't lead him on.",
    zh: "別吊著人家胃口／別給他假希望。",
    scenarioZh: "朋友明明對某個追求者沒興趣，卻又繼續享受對方的貼心接送，你忍不住提醒他該說清楚",
    dialogue: [
      {
        speaker: "A",
        en: "I don't really see myself dating him, but it's nice having him around.",
        zh: "我其實沒打算跟他交往，但身邊有他陪著感覺還不錯啦。",
      },
      {
        speaker: "B",
        en: "Hey, be honest with him—don't lead him on.",
        zh: "欸，老實跟人家講清楚吧，別這樣吊著人家給假希望。",
      },
    ],
    nuanceZh: "lead someone on 指明知自己沒意思，卻故意保持曖昧讓對方以為有機會（台語說的「吊胃口／養魚」）。",
  },
  {
    id: "over-the-situationship",
    packId: "dating",
    line: "I'm over the situationship.",
    zh: "我受夠這種友達以上、戀人未滿的模糊關係了。",
    scenarioZh: "跟對方像情侶一樣相處了大半年卻始終沒名分，你決定清醒斬斷這段不上不下的關係",
    dialogue: [
      {
        speaker: "A",
        en: "So you finally told him you needed clarity?",
        zh: "所以你終於跟他攤牌說你需要一個明確交代了？",
      },
      {
        speaker: "B",
        en: "Yep. I'm so over the situationship—either we're dating or we're done.",
        zh: "對，我真的受夠這種沒名分的曖昧關係了，要就在一起、不然就拉倒。",
      },
    ],
    nuanceZh: "situationship（situation + relationship）是 2020 年代最火的戀愛新詞，專指「像情侶般親密卻沒有正式承諾與名分」的模糊關係。",
  },
  {
    id: "swept-me-off-my-feet",
    packId: "dating",
    line: "He swept me off my feet.",
    zh: "他把我迷得神魂顛倒／讓我徹底淪陷。",
    scenarioZh: "你原本鐵齒說自己絕不輕易戀愛，結果新對象浪漫又真誠，直接讓你心跳失控徹底淪陷",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, you're flying to Rome with him already?!",
        zh: "等等，你這麼快就要跟他一起飛羅馬了喔？！",
      },
      {
        speaker: "B",
        en: "I didn't plan on falling this fast, okay? He literally swept me off my feet.",
        zh: "我也沒打算陷這麼快好嗎？他真的讓我整個徹底淪陷了。",
      },
    ],
    nuanceZh: "sweep someone off their feet 畫面感十足，就像浪漫愛情片裡把人一把抱起來轉圈，形容令人招架不住的浪漫心動。",
  },
  {
    id: "were-on-a-break",
    packId: "dating",
    line: "We're on a break.",
    zh: "我們現在暫時分開冷靜一下。",
    scenarioZh: "跟另一半最近常為了小事磨擦，兩人決定先給彼此一點空間冷靜思考，但還沒正式分手",
    dialogue: [
      {
        speaker: "A",
        en: "Hey, is Sam coming to Maya's birthday tonight?",
        zh: "欸，Sam 今晚會來參加 Maya 的生日派對嗎？",
      },
      {
        speaker: "B",
        en: "Actually, we're on a break right now—we both needed a little space.",
        zh: "其實我們現在暫時分開冷靜中，彼此都需要一點空間。",
      },
    ],
    nuanceZh: "美劇《六人行》經典名句！be on a break 指還沒徹底分手（break up），只是先按暫停鍵冷靜一下。",
  },
  {
    id: "massive-crush",
    packId: "dating",
    line: "I have a massive crush on him.",
    zh: "我超暗戀他的／我超迷他！",
    scenarioZh: "新同事又溫柔又幽默，每次他走過你座位你都小鹿亂撞，忍不住偷偷跟茶水間好友招供",
    dialogue: [
      {
        speaker: "A",
        en: "Why did you suddenly volunteer to help the design team?",
        zh: "你怎麼突然自願去幫設計團隊的忙？",
      },
      {
        speaker: "B",
        en: "Okay, don't laugh—I have a massive crush on their lead designer.",
        zh: "好啦不准笑——我超暗戀他們的首席設計師的。",
      },
    ],
    nuanceZh: "have a crush on someone 是「暗戀、心動迷戀」，前面加 massive / huge 更有少女／少年心事大爆發的感覺。",
  },
  {
    id: "she-stood-me-up",
    packId: "dating",
    line: "She stood me up.",
    zh: "她放我鴿子了。",
    scenarioZh: "你精心打扮提早到餐廳等約會對象，結果苦等四十分鐘對方根本沒出現也沒傳訊，你氣炸找朋友訴苦",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, why are you back home so early? Didn't you have a date?",
        zh: "等等，你怎麼這麼早就回家了？今天不是有約會嗎？",
      },
      {
        speaker: "B",
        en: "She stood me up! I sat at the bar for forty minutes by myself.",
        zh: "她放我鴿子！我一個人在吧台乾坐了四十分鐘。",
      },
    ],
    nuanceZh: "stand someone up 專指「約好見面（特別是約會）卻爽約沒出現」，讓對方乾等。",
  },
  {
    id: "make-it-official",
    packId: "dating",
    line: "Let's make it official.",
    zh: "我們正式在一起吧／官宣吧！",
    scenarioZh: "曖昧互動已經像熱戀情侶了，終於等到絕佳時機，你想深情又大方地提出「正式交往吧」",
    dialogue: [
      {
        speaker: "A",
        en: "Everyone already thinks we're together anyway.",
        zh: "反正身邊的人早就都以為我們在一起了。",
      },
      {
        speaker: "B",
        en: "Then let's make it official. Will you be my girlfriend?",
        zh: "那我們就正式在一起吧。你願意當我女朋友嗎？",
      },
    ],
    nuanceZh: "現代歐美告白超自然的說法！不一定要講很八股的情話，一句 Let's make it official. 就代表正式確立男女朋友關係。",
  },
  {
    id: "you-deserve-better",
    packId: "dating",
    line: "You deserve better.",
    zh: "你值得更好的人。",
    scenarioZh: "好朋友一直委屈自己配合那個冷暴力又自私的對象，你心疼地拍拍他肩膀勸他醒醒",
    dialogue: [
      {
        speaker: "A",
        en: "Maybe he just forgot my birthday because work has been crazy?",
        zh: "說不定他只是工作太忙，才會忘記我生日吧？",
      },
      {
        speaker: "B",
        en: "Stop making excuses for him—seriously, you deserve better.",
        zh: "別再幫他找藉口了，說真的，你值得更好的人。",
      },
    ],
    nuanceZh: "愛情片與閨蜜談心必備金句，語氣既溫柔又堅定，提醒對方別在錯的人身上委屈自己。",
  },
  {
    id: "we-drifted-apart",
    packId: "dating",
    line: "We drifted apart.",
    zh: "我們漸行漸遠了。",
    scenarioZh: "朋友問起你跟前任（或大學好友）為什麼沒聯絡了，其實沒有大吵大鬧，只是生活步調不同自然淡了",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, what happened with you and Jake? Did something go down?",
        zh: "等等，你跟 Jake 後來怎麼了？有發生什麼事嗎？",
      },
      {
        speaker: "B",
        en: "Nothing dramatic—once we moved to different cities, we just drifted apart.",
        zh: "沒什麼八點檔劇情啦，搬到不同城市之後我們就自然漸行漸遠了。",
      },
    ],
    nuanceZh: "drift 原指船隨水流漂離，drift apart 精準描繪沒有爭執、卻不知不覺越走越遠的無奈感。",
  },
  {
    id: "playing-it-cool",
    packId: "dating",
    line: "I'm playing it cool.",
    zh: "我在裝淡定／故作鎮定。",
    scenarioZh: "心儀對象剛傳訊息來，你內心狂尖叫但不想顯得太急著秒回，故意先放下手機裝沒事",
    dialogue: [
      {
        speaker: "A",
        en: "He texted you ten minutes ago—why aren't you replying?",
        zh: "他十分鐘前就傳訊給你了，你怎麼還不回？",
      },
      {
        speaker: "B",
        en: "I'm playing it cool! I don't wanna look like I was staring at my phone.",
        zh: "我在裝淡定啦！我才不想看起來像一直在死盯著手機。",
      },
    ],
    nuanceZh: "play it cool 指明明心裡很在意、很緊張或超興奮，表面上卻硬要裝作雲淡風輕、沒什麼大不了。",
  },
  {
    id: "totally-my-type",
    packId: "dating",
    line: "He's totally my type.",
    zh: "他完全是我的菜！",
    scenarioZh: "滑交友軟體或在咖啡廳看到一個外型跟氣質都精準戳中你審美的人，你立刻小聲跟朋友說",
    dialogue: [
      {
        speaker: "A",
        en: "See the guy in the vintage denim jacket by the window?",
        zh: "看到窗邊那個穿復古牛仔外套的男生了嗎？",
      },
      {
        speaker: "B",
        en: "Oh wow, yeah—he's totally my type.",
        zh: "喔天啊有欸——他完全是我的菜！",
      },
    ],
    nuanceZh: "my type 就是中文的「我的菜、理想型」；如果不是自己的菜，母語者會說 He's not really my type.",
  },

  // ======================== 7. 生活突發 (DAILY - 10) ========================
  {
    id: "battery-about-to-die",
    packId: "daily",
    line: "My battery's about to die.",
    zh: "我手機快沒電了！",
    scenarioZh: "在外面找朋友碰面結果手機只剩 2% 電量，你想趕快在自動關機前先知會對方一聲",
    dialogue: [
      {
        speaker: "A",
        en: "I'm outside Exit 3—my battery's about to die, so meet me by the bookstore!",
        zh: "我在三號出口外面，我手機快沒電了，我們直接約書店門口碰面！",
      },
      {
        speaker: "B",
        en: "Got it, running over right now!",
        zh: "收到，我現在馬上衝過去！",
      },
    ],
    nuanceZh: "英文說手機沒電用 die（My phone died / My battery's about to die），比說 no electricity 道地一百倍！",
  },
  {
    id: "wifi-acting-up",
    packId: "daily",
    line: "The Wi-Fi is acting up.",
    zh: "Wi-Fi 又在鬧脾氣了／網路訊號怪怪的。",
    scenarioZh: "視訊會議到一半畫面瘋狂卡頓轉圈圈，你想跟同事或室友無奈抱怨網路又出包",
    dialogue: [
      {
        speaker: "A",
        en: "Hey, you froze for a second—can you still hear me?",
        zh: "欸你剛畫面整個定格了，還聽得到我聲音嗎？",
      },
      {
        speaker: "B",
        en: "Sorry, the Wi-Fi is acting up again. Let me switch to my hotspot.",
        zh: "抱歉，Wi-Fi 又在耍脾氣了，我切手機熱點連一下。",
      },
    ],
    nuanceZh: "act up 原指小孩調皮搗蛋，日常超常用來形容電器、網路、車子甚至舊傷「又發作、出毛病」。",
  },
  {
    id: "running-on-fumes",
    packId: "daily",
    line: "I'm running on fumes.",
    zh: "我快油盡燈枯了／純靠意志力在撐。",
    scenarioZh: "昨晚熬夜趕案子只睡三小時，今天下午眼皮快撐不住，同事問你還好嗎，你苦笑回答",
    dialogue: [
      {
        speaker: "A",
        en: "You look exhausted—did you get any sleep last night?",
        zh: "你看起來累壞了，昨晚到底有沒有睡啊？",
      },
      {
        speaker: "B",
        en: "Barely three hours. I'm literally running on fumes and iced coffee.",
        zh: "勉強睡三小時而已，我現在完全是靠油氣跟冰咖啡在硬撐。",
      },
    ],
    nuanceZh: "原指汽車油箱見底、只剩最後一點油氣（fumes）在運轉，生動形容人累到極限、能量條見底。",
  },
  {
    id: "thats-a-rip-off",
    packId: "daily",
    line: "That's a rip-off.",
    zh: "這根本搶錢吧／超盤的！",
    scenarioZh: "觀光區買一杯普通冰拿鐵竟然要價台幣三百塊，你看到結帳金額忍不住吐槽根本坑人",
    dialogue: [
      {
        speaker: "A",
        en: "They charged twelve dollars for a tiny bottle of water at the stadium.",
        zh: "球場裡一小瓶礦泉水竟然賣十二塊美金。",
      },
      {
        speaker: "B",
        en: "Twelve bucks?! That's such a rip-off.",
        zh: "十二塊美金？！這根本搶錢吧也太盤了。",
      },
    ],
    nuanceZh: "名詞 a rip-off 指「貴得離譜的坑錢貨」，被店家坑了也可以用動詞被動說 I got ripped off.",
  },
  {
    id: "pouring-outside",
    packId: "daily",
    line: "It's pouring outside.",
    zh: "外面下大雨了／雨用倒的。",
    scenarioZh: "正準備出門吃飯，一拉開窗簾發現外面傾盆大雨，你立刻回頭提醒室友帶傘穿防水鞋",
    dialogue: [
      {
        speaker: "A",
        en: "Should I wear sneakers or boots today?",
        zh: "我今天要穿球鞋還是靴子好？",
      },
      {
        speaker: "B",
        en: "Definitely boots—it's pouring outside right now.",
        zh: "絕對穿靴子，外面現在雨根本用倒的。",
      },
    ],
    nuanceZh: "現代母語者說下傾盆大雨幾乎都用 It's pouring.（沒人在講教科書那句 raining cats and dogs 了！）。",
  },
  {
    id: "im-locked-out",
    packId: "daily",
    line: "I'm locked out.",
    zh: "我被鎖在門外了！",
    scenarioZh: "下樓拿個外送結果大門砰一聲關上，鑰匙跟門禁卡全躺在屋內桌上，你只好急叩室友救命",
    dialogue: [
      {
        speaker: "A",
        en: "Hey, are you close to the apartment? I ran down to grab takeout and I'm locked out.",
        zh: "欸你離家近嗎？我剛下樓拿外送，結果把自己鎖在門外了。",
      },
      {
        speaker: "B",
        en: "Oh no! Sit tight, I'm like ten minutes away.",
        zh: "慘了！你先原地等我，我大概十分鐘就到。",
      },
    ],
    nuanceZh: "被鎖在門外或帳號登不進去都能用 locked out（例如 I got locked out of my email.）。",
  },
  {
    id: "check-my-calendar",
    packId: "daily",
    line: "Let me check my calendar.",
    zh: "我先看一下我的行事曆。",
    scenarioZh: "朋友或牙醫診所問你下週四下午有沒有空，你不想亂答應怕撞期，掏出手機確認行程",
    dialogue: [
      {
        speaker: "A",
        en: "Are you free next Thursday evening for dinner?",
        zh: "你下週四晚上有空吃個飯嗎？",
      },
      {
        speaker: "B",
        en: "Hold on, let me check my calendar so I don't double-book myself.",
        zh: "等一下，我先查一下行事曆，免得不小心撞期。",
      },
    ],
    nuanceZh: "日常跟職場都超實用的緩衝句；double-book（不小心同時約了兩件事撞期）也是超高頻搭配詞。",
  },
  {
    id: "im-starving",
    packId: "daily",
    line: "I'm starving.",
    zh: "我快餓扁了／餓到快昏倒。",
    scenarioZh: "忙了一整天連午餐都沒吃，好不容易撐到下班，你摸著咕嚕叫的肚子跟同行朋友喊餓",
    dialogue: [
      {
        speaker: "A",
        en: "Want to walk around a bit before we find somewhere to eat?",
        zh: "我們要不要先逛一下再找吃的？",
      },
      {
        speaker: "B",
        en: "Please no—I skipped lunch and I'm literally starving.",
        zh: "拜託不要——我午餐沒吃，現在真的快餓扁了。",
      },
    ],
    nuanceZh: "日常口語幾乎不會只說 I'm very hungry，用 I'm starving! 才夠自然有戲劇感。",
  },
  {
    id: "hits-the-spot",
    packId: "daily",
    line: "That hits the spot!",
    zh: "太過癮了！／正中紅心、超解渴（解饞）！",
    scenarioZh: "大熱天滿頭大汗喝到第一口冰涼氣泡水，或寒流天喝到熱湯，你滿足地嘆氣讚嘆「太爽了」",
    dialogue: [
      {
        speaker: "A",
        en: "How's the spicy noodle soup?",
        zh: "這碗辣湯麵喝起來怎麼樣？",
      },
      {
        speaker: "B",
        en: "Oh man, on a rainy day like this? That totally hits the spot!",
        zh: "天啊，這種下雨天喝一口？簡直太過癮、超暖胃的！",
      },
    ],
    nuanceZh: "hit the spot 形容吃喝到當下最渴望的食物或飲品，那種「剛剛好戳中爽點」的極致滿足感。",
  },
  {
    id: "take-it-to-go",
    packId: "daily",
    line: "I'll take it to go.",
    zh: "我要外帶。",
    scenarioZh: "在咖啡廳或早午餐店點完餐，店員問內用還外帶，你想俐落自然地回「外帶就好」",
    dialogue: [
      {
        speaker: "A",
        en: "One iced matcha latte and a croissant—for here or to go?",
        zh: "一杯冰抹茶拿鐵跟一個可頌，請問內用還是外帶？",
      },
      {
        speaker: "B",
        en: "I'll take it to go, thanks!",
        zh: "我要外帶，謝謝！",
      },
    ],
    nuanceZh: "北美點餐用 for here（內用）和 to go（外帶），不要說成 take out（外帶動作／外賣餐點）；英國則常聽見 eat in or takeaway。",
  },
];
