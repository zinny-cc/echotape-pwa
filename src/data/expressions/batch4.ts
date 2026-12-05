import type { NativeExpression } from "@/data/nativeLines";

export const EXPRESSIONS_BATCH_4: NativeExpression[] = [
  // ======================== 7. 生活突發 (DAILY) ========================
  {
    id: "broke-till-payday",
    packId: "daily",
    line: "I'm broke till payday.",
    zh: "發薪日前我徹底吃土了。",
    scenarioZh: "月底朋友揪去吃高級燒肉，你看看帳戶餘額苦笑說「發薪日前我都得吃土」",
    dialogue: [
      {
        speaker: "A",
        en: "Want to try that new omakase place downtown tonight?",
        zh: "今晚要不要去吃市中心那間新開的無菜單日料？",
      },
      {
        speaker: "B",
        en: "I wish, man—I'm broke till payday. How about tacos instead?",
        zh: "我也想啊老兄，但發薪日前我徹底吃土了。改吃塔可好不好？",
      },
    ],
    nuanceZh: "broke 是口語「手頭緊、沒錢了」（不是東西壞掉），月底婉拒高消費飯局超自然。",
  },
  {
    id: "its-a-steal",
    packId: "daily",
    line: "It's a steal!",
    zh: "根本撿到寶！／划算到像用搶的！",
    scenarioZh: "你在二手市集或特賣會用三折買到超質感大衣，興奮跟朋友炫耀「超划算！」",
    dialogue: [
      {
        speaker: "A",
        en: "No way you got that vintage leather jacket for forty bucks.",
        zh: "不會吧，你只花四十美金就買到那件復古皮衣？",
      },
      {
        speaker: "B",
        en: "Right? Honestly, it's a steal!",
        zh: "對吧？老實說根本撿到寶！",
      },
    ],
    nuanceZh: "便宜到彷彿「偷來的」一樣划算！比 It's very cheap 更有驚喜感，網購開箱或聊機票價格必用。",
  },
  {
    id: "slept-through-my-alarm",
    packId: "daily",
    line: "I slept through my alarm.",
    zh: "我鬧鐘響完全沒聽到（睡死過去了）。",
    scenarioZh: "你早上設了五個鬧鐘結果還是睡到中午，急忙傳訊跟朋友解釋自己整個睡過頭",
    dialogue: [
      {
        speaker: "A",
        en: "Whoa, you're just getting here? Everything okay?",
        zh: "哇，你現在才到喔？還好嗎？",
      },
      {
        speaker: "B",
        en: "Ugh, I completely slept through my alarm and jumped out of bed in a panic.",
        zh: "唉，我鬧鐘響完全沒聽到，整個嚇醒直接彈下床。",
      },
    ],
    nuanceZh: "sleep through sth 是「在……期間一路睡過去」，像是鬧鐘、雷雨或整趟航班都可以用。",
  },
  {
    id: "flight-got-delayed",
    packId: "daily",
    line: "My flight got delayed.",
    zh: "我的班機延誤了。",
    scenarioZh: "你在登機門看到螢幕突然跳出班機改時，趕緊傳語音跟來接機的家人報備",
    dialogue: [
      {
        speaker: "A",
        en: "Just left for the airport—should I meet you at arrivals?",
        zh: "剛出發去機場，我等一下在入境大廳接你嗎？",
      },
      {
        speaker: "B",
        en: "Hold off for a bit, my flight got delayed by two hours.",
        zh: "先緩一下，我的班機延誤了兩個小時。",
      },
    ],
    nuanceZh: "口語用 got delayed 比 was delayed 更自然有突發感；被取消則是 got canceled。",
  },
  {
    id: "stuck-in-traffic",
    packId: "daily",
    line: "I'm stuck in traffic.",
    zh: "我卡在車陣裡動彈不得。",
    scenarioZh: "下班尖峰時段高架橋全線塞爆，你打電話通知聚餐的朋友會晚點到",
    dialogue: [
      {
        speaker: "A",
        en: "Hey, we just got seated—what's your ETA?",
        zh: "欸我們剛入座了，你大概還要多久到？",
      },
      {
        speaker: "B",
        en: "So sorry, I'm stuck in traffic on the bridge. Give me twenty minutes.",
        zh: "超抱歉，我在橋上塞到動彈不得，給我二十分鐘。",
      },
    ],
    nuanceZh: "超實用的日常報備句！塞到完全不會動還可以加強成 bumper-to-bumper traffic（車尾貼車頭）。",
  },
  {
    id: "pay-by-tap",
    packId: "daily",
    line: "Can I pay by tap?",
    zh: "可以用感應支付嗎？（Apple Pay / 悠遊卡等）",
    scenarioZh: "在咖啡廳或小店結帳時忘記帶現金，想問店員能不能用手機或信用卡感應付款",
    dialogue: [
      {
        speaker: "A",
        en: "That'll be six-fifty for the iced matcha.",
        zh: "冰抹茶一共六塊五。",
      },
      {
        speaker: "B",
        en: "Awesome—can I pay by tap?",
        zh: "太好了，我可以用感應支付嗎？",
      },
    ],
    nuanceZh: "2020 年代歐美結帳最高頻說法！在北美常說 tap / tap to pay，在英國也常說 contactless。",
  },
  {
    id: "sold-out-everywhere",
    packId: "daily",
    line: "It's sold out everywhere.",
    zh: "到處都賣光了／全通路缺貨。",
    scenarioZh: "限量聯名球鞋或超紅演唱會門票一開賣就被秒殺，你跟朋友哀嚎完全搶不到",
    dialogue: [
      {
        speaker: "A",
        en: "Did you manage to snag that new matcha powder everyone's posting about?",
        zh: "你有搶到大家都在發的那款新抹茶粉嗎？",
      },
      {
        speaker: "B",
        en: "Not a chance—it's sold out everywhere online and in stores.",
        zh: "完全沒機會，網路跟門市到處都賣光了。",
      },
    ],
    nuanceZh: "sold out 指全數售罄；如果是店家暫時缺貨補貨中，也可以說 out of stock。",
  },
  {
    id: "coming-down-with-something",
    packId: "daily",
    line: "I'm coming down with something.",
    zh: "我好像快感冒了／身體開始不太對勁。",
    scenarioZh: "喉嚨有點癢、頭重重的，還沒真的病倒但感覺快中標了，想跟同事提前說一聲",
    dialogue: [
      {
        speaker: "A",
        en: "You sound a little raspy today—are you alright?",
        zh: "你今天聲音聽起來有點沙啞，還好嗎？",
      },
      {
        speaker: "B",
        en: "I think I'm coming down with something, so I might work from home tomorrow.",
        zh: "我覺得我好像快感冒了，明天可能會在家上班。",
      },
    ],
    nuanceZh: "come down with + 病症／something，是母語者表達「剛開始發病、快感冒」最道地的動詞片語。",
  },
  {
    id: "need-a-caffeine-fix",
    packId: "daily",
    line: "I need a caffeine fix.",
    zh: "我急需補充咖啡因！",
    scenarioZh: "下午三點開完會眼皮狂打架，你拉著同事衝去樓下買冰美式續命",
    dialogue: [
      {
        speaker: "A",
        en: "Why are you staring blankly at your screen?",
        zh: "你怎麼對著螢幕放空？",
      },
      {
        speaker: "B",
        en: "Zero brain cells left—I desperately need a caffeine fix.",
        zh: "腦細胞歸零了，我急需補充咖啡因。",
      },
    ],
    nuanceZh: "口語中的 fix 指「過癮的一劑、急需的補給」，像是 a sugar fix（補充糖分）也超常用。",
  },
  {
    id: "right-around-the-corner",
    packId: "daily",
    line: "It's right around the corner.",
    zh: "就在轉角而已（超近）／馬上就要到了。",
    scenarioZh: "朋友怕餐廳走很遠腳會痠，你指著前面路口安撫說「轉個彎就到了！」",
    dialogue: [
      {
        speaker: "A",
        en: "How much farther is that ramen shop? My feet are killing me.",
        zh: "那間拉麵店還要走多遠？我腳快斷了。",
      },
      {
        speaker: "B",
        en: "Hang in there, it's literally right around the corner.",
        zh: "撐一下，真的就在前面轉角而已。",
      },
    ],
    nuanceZh: "除了指地理位置「就在轉角」，也能用來形容時間逼近，例如 Summer is right around the corner.（夏天轉眼就到了）。",
  },
  {
    id: "running-errands",
    packId: "daily",
    line: "I'm running errands.",
    zh: "我在外面辦點雜事（跑腿採買）。",
    scenarioZh: "週末要去寄包裹、拿乾洗衣物順便補貨日用品，朋友問你在忙什麼時可以這樣回",
    dialogue: [
      {
        speaker: "A",
        en: "Hey, are you free for a quick call right now?",
        zh: "欸你現在方便講一下電話嗎？",
      },
      {
        speaker: "B",
        en: "I'm out running errands—can I call you back in an hour?",
        zh: "我人在外面辦點雜事，一小時後回撥給你行嗎？",
      },
    ],
    nuanceZh: "errands 涵蓋所有生活瑣碎差事（領貨、跑銀行、買日用品等），固定搭配動詞 run，不能說 do errands 喔！",
  },
  {
    id: "call-it-even",
    packId: "daily",
    line: "Let's call it even.",
    zh: "那我們就兩清啦／扯平了。",
    scenarioZh: "上次朋友請你喝飲料，這次你順手幫他付了停車費，不想算零頭就笑說「扯平吧」",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, I still owe you five bucks for the parking, right?",
        zh: "等等，我還欠你五塊停車費對吧？",
      },
      {
        speaker: "B",
        en: "You got my coffee yesterday—let's just call it even.",
        zh: "你昨天才請我喝咖啡，我們就兩清啦。",
      },
    ],
    nuanceZh: "even 在這裡是「打平、不相欠」，不想跟朋友為了小錢算太細時講這句超大方自在。",
  },
  {
    id: "slipped-through-the-cracks",
    packId: "daily",
    line: "It totally slipped through the cracks.",
    zh: "這件事完全被漏掉了（一時疏忽沒注意到）。",
    scenarioZh: "帳單信件被淹沒在收件匣，或是代辦清單漏掉一件小事，你想誠實承認是無心疏漏",
    dialogue: [
      {
        speaker: "A",
        en: "Hey, did you ever send in the form for the gym refund?",
        zh: "欸，你後來有送出健身房退費表單嗎？",
      },
      {
        speaker: "B",
        en: "Oh shoot, it totally slipped through the cracks this week. Doing it right now!",
        zh: "天啊，這週忙到整個漏掉這件事了。我馬上處理！",
      },
    ],
    nuanceZh: "字面是「從縫隙裡掉下去了」，生活跟職場都超好用，承認疏漏又不會聽起來像故意擺爛。",
  },
  {
    id: "worth-every-penny",
    packId: "daily",
    line: "Worth every penny.",
    zh: "每一分錢都花得超值！",
    scenarioZh: "你狠下心買了貴桑桑的降噪耳機或人體工學椅，用過之後大讚「貴但完全值得！」",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, you actually dropped three hundred dollars on a pillow?",
        zh: "等等，你真的砸了三百美金買一顆枕頭？",
      },
      {
        speaker: "B",
        en: "Best sleep I've had in years—worth every penny.",
        zh: "這幾年睡得最好的一覺，每一分錢都超值。",
      },
    ],
    nuanceZh: "前面常省略 It was / It's，直接帥氣收尾 Worth every penny.，開箱心得與旅遊推薦必備！",
  },
  {
    id: "running-low-on-coffee",
    packId: "daily",
    line: "I'm running low on coffee.",
    zh: "我家咖啡快見底了。",
    scenarioZh: "早上倒咖啡豆發現罐子快空了，順口提醒室友或另一半等下去超市記得補貨",
    dialogue: [
      {
        speaker: "A",
        en: "I'm heading to Trader Joe's—need me to grab anything?",
        zh: "我要去超市了，有需要我順便買什麼嗎？",
      },
      {
        speaker: "B",
        en: "Yes please! We're running low on coffee and oat milk.",
        zh: "拜託！我們咖啡跟燕麥奶都快見底了。",
      },
    ],
    nuanceZh: "run low on + 物品＝「快用完了」（還剩一點點）；如果已經徹底用光，則是 run out of。",
  },

  // ======================== 8. 觀點辯論 (OPINIONS) ========================
  {
    id: "heres-my-hot-take",
    packId: "opinions",
    line: "Here's my hot take.",
    zh: "來聽聽我的逆風觀點／爭議見解。",
    scenarioZh: "跟朋友聊熱門影集或美食，你準備拋出一個跟大眾不太一樣的大膽看法",
    dialogue: [
      {
        speaker: "A",
        en: "Everyone's obsessed with that new sci-fi series—what did you think?",
        zh: "大家都在瘋那部新的科幻影集，你覺得怎樣？",
      },
      {
        speaker: "B",
        en: "Here's my hot take: the first season was way better without all the CGI.",
        zh: "我來個逆風觀點：第一季沒有塞一堆特效的時候明明好看多了。",
      },
    ],
    nuanceZh: "Podcast、YouTube 與社群媒體 2020 年代超級熱詞！hot take 指有點挑釁、容易引起討論的鮮明觀點。",
  },
  {
    id: "to-be-brutally-honest",
    packId: "opinions",
    line: "To be brutally honest…",
    zh: "講句最直接不客氣的實話……",
    scenarioZh: "朋友問你他新剪的髮型或提案到底行不行，並要求你別客套、直接講真話",
    dialogue: [
      {
        speaker: "A",
        en: "Don't sugarcoat it—do you think this podcast intro is too long?",
        zh: "別美化了，你覺得這段 Podcast 開場是不是太長？",
      },
      {
        speaker: "B",
        en: "To be brutally honest, I'd cut the first two minutes completely.",
        zh: "講句最直接的實話，我會把前兩分鐘整個剪掉。",
      },
    ],
    nuanceZh: "比 To be honest (TBH) 更進一階，先打預防針表示「接下來這句可能會刺耳，但我是為你好」。",
  },
  {
    id: "see-where-youre-coming-from",
    packId: "opinions",
    line: "I see where you're coming from.",
    zh: "我懂你的出發點／我理解你為什麼這樣想。",
    scenarioZh: "跟同事或朋友意見不同時，想先肯定對方的立場再提出自己的看法，避免硬碰硬",
    dialogue: [
      {
        speaker: "A",
        en: "I just feel like remote work makes it harder for new hires to bond.",
        zh: "我只是覺得遠距工作會讓新人比較難融入團隊。",
      },
      {
        speaker: "B",
        en: "I see where you're coming from, though saving two hours of commuting is huge.",
        zh: "我懂你的出發點，不過每天省下兩小時通勤真的差很多。",
      },
    ],
    nuanceZh: "高情商辯論必備緩衝句！不代表你完全同意，但能讓對方感受到被尊重和理解。",
  },
  {
    id: "thats-a-stretch",
    packId: "opinions",
    line: "That's a stretch.",
    zh: "這也太牽強了吧／扯太遠了。",
    scenarioZh: "朋友硬把一件普通小事吹成陰謀論或過度解讀電影彩蛋，你想笑著吐槽太硬凹",
    dialogue: [
      {
        speaker: "A",
        en: "Basically, eating avocado toast is just like having a full salad, right?",
        zh: "基本上吃酪梨吐司就等於吃了一整盤沙拉吧？",
      },
      {
        speaker: "B",
        en: "Haha, okay, that's a bit of a stretch.",
        zh: "哈哈好喔，這說法也太牽強了吧。",
      },
    ],
    nuanceZh: "stretch 是「硬拉長」，用來吐槽某個推論或比喻太勉強。加上 a bit of 會聽起來更輕鬆幽默。",
  },
  {
    id: "agree-to-disagree",
    packId: "opinions",
    line: "Let's agree to disagree.",
    zh: "我們就各自保留意見吧（別吵這個了）。",
    scenarioZh: "跟朋友為了披薩該不該加鳳梨辯論了二十分鐘，誰也說服不了誰，想和平收尾",
    dialogue: [
      {
        speaker: "A",
        en: "I'm telling you, pineapple on pizza is a culinary crime!",
        zh: "我跟你說，披薩上面放鳳梨根本是料理界犯罪！",
      },
      {
        speaker: "B",
        en: "Yeah, we're never settling this—let's agree to disagree.",
        zh: "好啦我們這輩子不會有共識的，各自保留意見吧。",
      },
    ],
    nuanceZh: "「同意彼此不同意」，非常有風度的辯論休戰台詞，Podcast 主持人超常用來轉場。",
  },
  {
    id: "youve-got-a-point",
    packId: "opinions",
    line: "You've got a point.",
    zh: "你說的滿有道理的。",
    scenarioZh: "原本你很堅持自己的想法，但對方突然拋出一個你沒想過的盲點，你點頭認同",
    dialogue: [
      {
        speaker: "A",
        en: "If we fly out Thursday night instead, hotels are literally half the price.",
        zh: "如果我們改週四晚上飛，飯店直接便宜一半耶。",
      },
      {
        speaker: "B",
        en: "Hmm, actually, you've got a point. Let me check flights.",
        zh: "嗯，你說的還真有道理。我來查一下機票。",
      },
    ],
    nuanceZh: "口語也常說 Good point! 或 Fair point.，承認對方論點有力時大方又自然。",
  },
  {
    id: "dont-get-me-wrong",
    packId: "opinions",
    line: "Don't get me wrong…",
    zh: "別誤會我的意思……",
    scenarioZh: "你想批評一部大家都很愛的電影或一間名店，怕對方以為你在唱反調，先做個前提說明",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, you didn't like Tokyo? I thought you loved Japan!",
        zh: "等等，你不喜歡東京喔？我以為你超愛日本！",
      },
      {
        speaker: "B",
        en: "Don't get me wrong, the food is incredible—I just prefer quieter cities.",
        zh: "別誤會，那裡食物超神，我只是比較喜歡步調慢一點的城市。",
      },
    ],
    nuanceZh: "發表保留意見或反面看法前的防禦神句，先肯定優點再講「但是」，溝通瞬間順暢很多。",
  },
  {
    id: "its-overrated-honestly",
    packId: "opinions",
    line: "It's overrated, honestly.",
    zh: "老實說，這有點被過譽了。",
    scenarioZh: "你排了一小時隊吃網紅甜點，吃完覺得其實普普通通，跟朋友實話實說",
    dialogue: [
      {
        speaker: "A",
        en: "Was that viral croissant spot worth the 45-minute wait?",
        zh: "那間爆紅可頌店值得排四十五分鐘嗎？",
      },
      {
        speaker: "B",
        en: "It's overrated, honestly. Good, sure, but not life-changing.",
        zh: "老實說有點過譽了。是不錯吃，但沒到驚為天人。",
      },
    ],
    nuanceZh: "overrated＝名過其實、被吹太高；反義是 underrated（被低估的寶藏）。現代影評與美食評論必用！",
  },
  {
    id: "lives-up-to-the-hype",
    packId: "opinions",
    line: "It lives up to the hype.",
    zh: "完全名符其實，沒有吹過頭！",
    scenarioZh: "你原本對一部全網狂推的電影抱持懷疑，結果看完超驚豔，大推給朋友",
    dialogue: [
      {
        speaker: "A",
        en: "Everyone on TikTok is raving about that new Korean BBQ place—is it actually good?",
        zh: "TikTok 上每個人都在狂推那間新開的韓式烤肉，真的有那麼好吃嗎？",
      },
      {
        speaker: "B",
        en: "One hundred percent. It totally lives up to the hype.",
        zh: "百分之百！完全名符其實，沒在吹牛。",
      },
    ],
    nuanceZh: "hype 指網路上的炒作熱度；live up to the hype 就是「實力配得上熱度」，反之是 doesn't live up to the hype（雷聲大雨點小）。",
  },
  {
    id: "thats-beside-the-point",
    packId: "opinions",
    line: "That's beside the point.",
    zh: "這不是重點吧！／你離題了。",
    scenarioZh: "討論事情時對方突然抓著無關緊要的小細節猛打，你想把焦點拉回核心問題",
    dialogue: [
      {
        speaker: "A",
        en: "Well, technically I only used your car for twenty minutes!",
        zh: "好啦，嚴格來說我才借你的車開了二十分鐘耶！",
      },
      {
        speaker: "B",
        en: "That's beside the point—you didn't even ask me first.",
        zh: "這不是重點吧！重點是你根本沒先問過我。",
      },
    ],
    nuanceZh: "注意是 beside（在旁邊），不是 besides（此外）！字面就是「落在重點旁邊」，用來抓回討論主軸超俐落。",
  },
  {
    id: "play-devils-advocate",
    packId: "opinions",
    line: "Let me play devil's advocate here…",
    zh: "先讓我唱個反調／從反面角度幫對方說句話……",
    scenarioZh: "團隊或朋友圈一面倒贊成某個想法時，你想故意提一個反面假設來幫大家檢查盲點",
    dialogue: [
      {
        speaker: "A",
        en: "I think we should launch the app next week—everyone loves the prototype.",
        zh: "我覺得下週就直接讓 App 上線吧，大家都很喜歡原型。",
      },
      {
        speaker: "B",
        en: "Let me play devil's advocate here: what if the servers crash on day one?",
        zh: "先讓我唱個反調：如果第一天伺服器就掛掉怎麼辦？",
      },
    ],
    nuanceZh: "play devil's advocate 是歐美討論與 Podcast 經典表達，表示「我不是真的反對，只是為了讓討論更周全而故意扮黑臉」。",
  },
  {
    id: "double-edged-sword",
    packId: "opinions",
    line: "It's a double-edged sword.",
    zh: "這是一把雙面刃（有利也有弊）。",
    scenarioZh: "聊到 AI 工具或社群演算法帶來的影響，你想客觀指出它既帶來便利也藏著隱憂",
    dialogue: [
      {
        speaker: "A",
        en: "Having AI summarize all my emails saves me so much time.",
        zh: "讓 AI 幫我整理所有信件真的省下超多時間。",
      },
      {
        speaker: "B",
        en: "True, though it's a double-edged sword—you can miss subtle details.",
        zh: "沒錯，但這也是把雙面刃，有時候會漏掉藏在細節裡的重點。",
      },
    ],
    nuanceZh: "中文的「雙面刃」正好和英文一模一樣，在辯論科技、遠距工作或爆紅流量時超級順口。",
  },
  {
    id: "easier-said-than-done",
    packId: "opinions",
    line: "Easier said than done.",
    zh: "說得倒容易，做起來超難。",
    scenarioZh: "朋友輕鬆叫你「下班就別看工作訊息啦」，你無奈笑回「講起來簡單，哪有那麼容易」",
    dialogue: [
      {
        speaker: "A",
        en: "Just stop checking Slack after six and switch off!",
        zh: "六點以後就別看 Slack，直接切換下班模式就好啦！",
      },
      {
        speaker: "B",
        en: "Haha, easier said than done when your clients are in three time zones.",
        zh: "哈哈，說得倒容易，當你的客戶橫跨三個時區就知道多難了。",
      },
    ],
    nuanceZh: "口語常直接簡短回一句 Easier said than done.，帶點幽默自嘲，完全不顯得尖銳。",
  },
  {
    id: "at-the-end-of-the-day",
    packId: "opinions",
    line: "At the end of the day…",
    zh: "說到底……／歸根究柢……",
    scenarioZh: "聊了一大堆細節和顧慮之後，你想做個總結、點出最關鍵的核心事實",
    dialogue: [
      {
        speaker: "A",
        en: "The new job pays slightly less, so I'm still debating whether to take it.",
        zh: "新工作薪水少一點，所以我還在猶豫要不要接。",
      },
      {
        speaker: "B",
        en: "At the end of the day, your mental health is worth way more.",
        zh: "說到底，你的身心健康比那點薪水重要多了。",
      },
    ],
    nuanceZh: "不是指「傍晚下班時」，而是 Podcast 與專訪裡出現率爆表的總結語，等同中文的「講白了、歸根究柢」。",
  },
  {
    id: "jurys-still-out",
    packId: "opinions",
    line: "The jury's still out.",
    zh: "目前還很難說／尚無定論。",
    scenarioZh: "朋友問你某個新政策或新產品到底好不好用，你覺得還需要多觀察一段時間再下結論",
    dialogue: [
      {
        speaker: "A",
        en: "So, do you think the four-day workweek actually boosts productivity?",
        zh: "所以你覺得週休三日真的能提升生產力嗎？",
      },
      {
        speaker: "B",
        en: "Honestly, the jury's still out—it depends a lot on the industry.",
        zh: "老實說還很難說，這很看產業性質。",
      },
    ],
    nuanceZh: "源於法庭「陪審團還在商議、還沒宣判」，用來表達「還不能太早下定論」超有質感！",
  },
  {
    id: "thats-a-game-changer",
    packId: "opinions",
    line: "That's a game changer.",
    zh: "這根本顛覆遊戲規則！／超神改變體驗！",
    scenarioZh: "朋友分享一個讓你效率翻倍的 App 或超好用的廚房小物，你驚嘆它徹底改變你的日常",
    dialogue: [
      {
        speaker: "A",
        en: "I finally started meal-prepping on Sundays so I don't cook on weekdays.",
        zh: "我終於開始在週日備餐，平日就不用開火了。",
      },
      {
        speaker: "B",
        en: "Seriously, that's a total game changer for busy weeks.",
        zh: "真的，忙碌的時候這招根本救星級大改變。",
      },
    ],
    nuanceZh: "不只限於科技大新聞！現代口語連買到氣炸鍋、換成無線滑鼠都能誇 That's a game changer.",
  },
  {
    id: "its-a-no-brainer",
    packId: "opinions",
    line: "It's a no-brainer.",
    zh: "這根本不用想（閉著眼睛都該選）。",
    scenarioZh: "兩個方案一比，其中一個條件壓倒性划算，你力勸朋友別再糾結直接選下去",
    dialogue: [
      {
        speaker: "A",
        en: "The annual pass is only ten dollars more than buying two single tickets.",
        zh: "年票只比買兩張單次票多十塊美金耶。",
      },
      {
        speaker: "B",
        en: "Oh, then it's a no-brainer. Grab the annual pass!",
        zh: "喔，那根本不用想啊，直接買年票！",
      },
    ],
    nuanceZh: "「連腦袋都不用動」就能做的決定！討論買東西、跳槽或選方案時超有說服力。",
  },
  {
    id: "take-it-with-a-grain-of-salt",
    packId: "opinions",
    line: "Take it with a grain of salt.",
    zh: "聽聽就好（別全信／打個折來看）。",
    scenarioZh: "朋友看到網路上的匿名爆料或誇張評價，你提醒他保持懷疑、不要照單全收",
    dialogue: [
      {
        speaker: "A",
        en: "Some guy on Reddit claims the new phone battery lasts four full days.",
        zh: "Reddit 上有個人說這支新手機電量可以撐整整四天。",
      },
      {
        speaker: "B",
        en: "Yeah, I'd take that with a grain of salt until real reviews drop.",
        zh: "嗯，真正實測出來之前我會先聽聽就好。",
      },
    ],
    nuanceZh: "美式常用 a grain of salt，英式則常說 a pinch of salt，都是提醒對方「保留一點懷疑空間」。",
  },
  {
    id: "thats-a-deal-breaker",
    packId: "opinions",
    line: "That's a deal breaker.",
    zh: "這踩到我的底線了（絕對不行／直接出局）。",
    scenarioZh: "看租屋處原本什麼都滿意，結果發現沒有洗衣機或隔音超差，你果斷決定放棄",
    dialogue: [
      {
        speaker: "A",
        en: "The apartment is gorgeous, except there's no elevator and it's on the fifth floor.",
        zh: "那間公寓超美，只是沒電梯而且在五樓。",
      },
      {
        speaker: "B",
        en: "Oof, yeah, that's a deal breaker for me.",
        zh: "噢，那對我來說直接出局了。",
      },
    ],
    nuanceZh: "租房、找工作、甚至聊約會擇偶條件（dating deal breakers）都超級高頻，指「只要有這一點就免談」。",
  },
  {
    id: "im-on-the-fence",
    packId: "opinions",
    line: "I'm on the fence.",
    zh: "我還在觀望中（搖擺不定、沒拿定主意）。",
    scenarioZh: "朋友問你今年要不要換新手機或報名馬拉松，你兩邊都有考量、還在猶豫中",
    dialogue: [
      {
        speaker: "A",
        en: "Are you upgrading your laptop this year or waiting?",
        zh: "你今年打算升級筆電，還是先等等看？",
      },
      {
        speaker: "B",
        en: "I'm still on the fence—mine runs fine, just a bit slow.",
        zh: "我還在觀望中，我這台還跑得動，只是稍微慢了點。",
      },
    ],
    nuanceZh: "字面是「騎在圍牆上」，還沒決定要跳向哪一邊，後面常接 about sth（對某事猶豫不決）。",
  },
  {
    id: "hands-down-the-best",
    packId: "opinions",
    line: "Hands down the best.",
    zh: "毫無懸念第一名／完勝！",
    scenarioZh: "聊到心目中最強的拉麵店或年度神作電影，你想斬釘截鐵給出最高評價",
    dialogue: [
      {
        speaker: "A",
        en: "Which café in this neighborhood makes the best iced latte?",
        zh: "這附近哪一間咖啡廳的冰拿鐵最好喝？",
      },
      {
        speaker: "B",
        en: "The little roastery by the station—hands down the best.",
        zh: "車站旁邊那間小烘豆店，毫無懸念第一名。",
      },
    ],
    nuanceZh: "源於賽馬騎師大幅領先、輕鬆「放下雙手」衝線，用來強調「無可爭議、直接完勝」。",
  },
  {
    id: "its-hit-or-miss",
    packId: "opinions",
    line: "It's hit or miss.",
    zh: "品質很飄／很看運氣（有時很神有時踩雷）。",
    scenarioZh: "朋友問你某間外送餐廳或網拍推不推，你想提醒他這家水準不穩、有時會踩雷",
    dialogue: [
      {
        speaker: "A",
        en: "Should we order sushi from that place down the street?",
        zh: "我們要不要叫街尾那間的壽司外送？",
      },
      {
        speaker: "B",
        en: "Honestly, it's pretty hit or miss—amazing on Fridays, kinda mid on weekdays.",
        zh: "老實說品質滿看運氣的，週五超好吃，平日就有點普。",
      },
    ],
    nuanceZh: "hit 是「命中、很讚」，miss 是「落空、踩雷」，描述餐廳、天氣或網購衣服品質不穩時超傳神。",
  },
  {
    id: "lets-face-it",
    packId: "opinions",
    line: "Let's face it…",
    zh: "面對現實吧……／說白了……",
    scenarioZh: "大家嘴上說要省錢或早睡，卻都知道根本做不到，你一針見血點破現實",
    dialogue: [
      {
        speaker: "A",
        en: "Maybe I'll start waking up at 5 a.m. to work out every day.",
        zh: "說不定我開始每天早上五點起床運動好了。",
      },
      {
        speaker: "B",
        en: "Let's face it, neither of us is a morning person.",
        zh: "面對現實吧，我們兩個都不是早起型的人。",
      },
    ],
    nuanceZh: "Podcast 和脫口秀超愛的真相暴擊開場白，用來帶出一個大家心知肚明但不太想承認的事實。",
  },
  {
    id: "not-rocket-science",
    packId: "opinions",
    line: "It's not rocket science.",
    zh: "這又不是什麼高深學問（沒那麼難啦）。",
    scenarioZh: "有人把一件很簡單的操作或觀念搞得超複雜，你輕鬆鼓勵或微吐槽「沒那麼難吧」",
    dialogue: [
      {
        speaker: "A",
        en: "I'm terrified I'll mess up assembling this IKEA shelf.",
        zh: "我超怕把這個 IKEA 架子組壞。",
      },
      {
        speaker: "B",
        en: "Relax, it's not rocket science—just follow the pictures step by step.",
        zh: "放輕鬆啦，這又不是火箭科學，照著圖一步一步來就好。",
      },
    ],
    nuanceZh: "語氣溫暖時是安慰「沒那麼難別怕」，語氣帶點無奈時則是吐槽「這麼簡單怎麼還不懂」。",
  },
  {
    id: "call-me-crazy-but",
    packId: "opinions",
    line: "Call me crazy, but…",
    zh: "你可以笑我瘋了，不過……",
    scenarioZh: "你有一個聽起來很反常、可能被大家吐槽的怪癖或大膽點子，想先自我解嘲一下",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, you actually enjoy sitting in the middle seat on flights?",
        zh: "等等，搭飛機你竟然喜歡坐中間位？",
      },
      {
        speaker: "B",
        en: "Call me crazy, but getting both armrests makes it totally worth it.",
        zh: "你可以笑我瘋了，不過兩邊扶手都歸我超爽的啊。",
      },
    ],
    nuanceZh: "拋出反主流想法或搞笑怪癖的絕佳開場！先自嘲「笑我瘋吧」，聽眾反而會好奇你接下來要說什麼。",
  },
];
