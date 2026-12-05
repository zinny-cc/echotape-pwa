import type { NativeExpression } from "@/data/nativeLines";

export const EXPRESSIONS_BATCH_2: NativeExpression[] = [
  // ======================== 職場高情商 (WORKPLACE - 5) ========================
  {
    id: "lets-wrap-this-up",
    packId: "workplace",
    line: "Let's wrap this up.",
    zh: "我們來收個尾吧／會議先到這吧。",
    scenarioZh: "線上會議只剩兩分鐘大家還在聊細節，你想俐落收尾讓大家準時下線",
    dialogue: [
      {
        speaker: "A",
        en: "We've got two minutes left before the next stand-up.",
        zh: "離下一場站會只剩兩分鐘了。",
      },
      {
        speaker: "B",
        en: "Good catch—let's wrap this up and drop the action items in Slack.",
        zh: "提醒得好，我們先收尾，待辦事項待會貼在 Slack 上。",
      },
    ],
    nuanceZh: "wrap up 原指「打包收好」，在職場開會或結束專案時超常用，比 finish 自然又有掌控感。",
  },
  {
    id: "i-owe-you-one",
    packId: "workplace",
    line: "I owe you one.",
    zh: "欠你一次人情／這攤算我欠你的。",
    scenarioZh: "下班前系統突然出包，同事義氣留下來幫你一起救火，你想真誠又帥氣地表達感謝",
    dialogue: [
      {
        speaker: "A",
        en: "Just pushed the hotfix—everything's back up and running.",
        zh: "緊急修復推上去了，系統都恢復正常囉。",
      },
      {
        speaker: "B",
        en: "You're a lifesaver. Seriously, I owe you one.",
        zh: "你真是救命恩人，這個人情我記住了，改天一定請你。",
      },
    ],
    nuanceZh: "比單純說 Thank you 更有溫度與交情，表示「下次換我幫你／請你喝杯咖啡」。如果欠超大可以說 I owe you big time.",
  },
  {
    id: "cutting-it-close",
    packId: "workplace",
    line: "We're cutting it close.",
    zh: "時間壓超緊／差一點就來不及了。",
    scenarioZh: "提案截止前十分鐘才把簡報改完送出，你捏一把冷汗跟搭檔說「真的壓線驚險過關」",
    dialogue: [
      {
        speaker: "A",
        en: "The client portal closes at 5:00, and the export is still at 80%.",
        zh: "客戶系統五點關閉，檔案匯出現在才跑到八十趴。",
      },
      {
        speaker: "B",
        en: "Oof, we're really cutting it close on this one.",
        zh: "哎呀，我們這次時間真的抓太緊了。",
      },
    ],
    nuanceZh: "cut it close 指把時間或餘裕「切得非常貼邊」，趕飛機、趕死線都能用，超有臨場感。",
  },
  {
    id: "keep-it-brief",
    packId: "workplace",
    line: "Let's keep it brief.",
    zh: "我們長話短說／精簡一點吧。",
    scenarioZh: "週五下午臨時加開一場對齊會議，大家都很累，你一開場就安撫大家「只講重點很快結束」",
    dialogue: [
      {
        speaker: "A",
        en: "Thanks for jumping on—I know everyone's calendar is packed.",
        zh: "感謝大家抽空上線，我知道各位行程都滿檔。",
      },
      {
        speaker: "B",
        en: "No worries, let's keep it brief. What's the main blocker?",
        zh: "沒事，我們長話短說，目前最主要的卡點是什麼？",
      },
    ],
    nuanceZh: "職場高情商開會神句，展現你尊重別人的時間；口語也常聽到 I'll keep it short and sweet.",
  },
  {
    id: "keep-an-eye-on-it",
    packId: "workplace",
    line: "I'll keep an eye on it.",
    zh: "我會幫你盯著／隨時留意狀況。",
    scenarioZh: "新功能剛上線流量正在爬升，你讓準備休假的同事放心交給你持續追蹤數據",
    dialogue: [
      {
        speaker: "A",
        en: "The server load looks stable now, though traffic might spike tonight.",
        zh: "伺服器負載目前看起來穩了，但今晚流量可能會暴衝。",
      },
      {
        speaker: "B",
        en: "Go enjoy your weekend—I'll keep an eye on it and ping you if anything looks off.",
        zh: "你放心去過週末吧，我會幫忙盯著，有異狀再敲你。",
      },
    ],
    nuanceZh: "字面是「放一隻眼睛在上面」，表示持續留意但不用死盯著；請人幫忙顧東西也常說 Can you keep an eye on my laptop?",
  },

  // ======================== 情緒人際 (FEELINGS - 15) ========================
  {
    id: "losing-my-mind",
    packId: "feelings",
    line: "I'm losing my mind.",
    zh: "我快瘋了／理智線快斷了。",
    scenarioZh: "找了一整天的鑰匙或修了一整晚的 bug 還是無解，你崩潰跟朋友哀號「我真的要瘋了」",
    dialogue: [
      {
        speaker: "A",
        en: "Still fighting with the airline customer support?",
        zh: "還在跟航空公司客服奮戰喔？",
      },
      {
        speaker: "B",
        en: "I've been on hold for 90 minutes with the same elevator music. I'm losing my mind.",
        zh: "同一首等待音樂我聽了九十分鐘，我真的快瘋掉了。",
      },
    ],
    nuanceZh: "現代美劇最常見的情緒崩潰誇飾句，遇到抓狂、荒謬或過度疲勞的事都能用，語氣真實又不失幽默。",
  },
  {
    id: "hit-close-to-home",
    packId: "feelings",
    line: "That hit close to home.",
    zh: "這句戳到我心坎裡了／太寫實太扎心。",
    scenarioZh: "聽 Podcast 或看影集時，台詞剛好講中你最近心裡最在意的煩惱，你忍不住嘆氣「這也太中肯了吧」",
    dialogue: [
      {
        speaker: "A",
        en: "Did you see that clip about people who say yes to everything just to avoid conflict?",
        zh: "你有看到那段講「為了避免衝突而什麼都說好」的影片嗎？",
      },
      {
        speaker: "B",
        en: "Ugh, don't remind me—that hit way too close to home.",
        zh: "唉，別提了，那段真的太寫實太扎心了。",
      },
    ],
    nuanceZh: "「打到離家很近的地方」，形容某句話或某個劇情太貼近自身痛點、讓人瞬間被戳中。常搭配 too / way too 加強語氣。",
  },
  {
    id: "im-burnt-out",
    packId: "feelings",
    line: "I'm burnt out.",
    zh: "我燃燒殆盡了／整個人心累到爆。",
    scenarioZh: "連續加班好幾週，週末連滑手機跟朋友聊天都提不起勁，你坦承自己已經「職業倦怠、電量歸零」",
    dialogue: [
      {
        speaker: "A",
        en: "You've been super quiet in the group chat lately—everything okay?",
        zh: "你最近在群組超安靜耶，還好嗎？",
      },
      {
        speaker: "B",
        en: "Honestly, I'm just burnt out. I need a few days completely off the grid.",
        zh: "老實說我整個燃燒殆盡了，好需要徹底失聯休息幾天。",
      },
    ],
    nuanceZh: "2020 年代超高頻關鍵詞！不只是身體累（tired），更強調心理與精力長期透支後的空虛與疲乏。美式也常拼作 burned out。",
  },
  {
    id: "mixed-feelings",
    packId: "feelings",
    line: "I've got mixed feelings.",
    zh: "我心情滿複雜的／喜憂參半。",
    scenarioZh: "拿到夢寐以求的外商 offer 但要搬去別的城市，開心又捨不得，想表達「說不上全開心」的糾結",
    dialogue: [
      {
        speaker: "A",
        en: "Congrats on the new role! You must be thrilled, right?",
        zh: "恭喜拿到新職位！你一定超開心的吧？",
      },
      {
        speaker: "B",
        en: "Thanks! I've got mixed feelings though—I'm really gonna miss this team.",
        zh: "謝啦！但我其實心情滿複雜的，我會很想念這個團隊。",
      },
    ],
    nuanceZh: "同時有期待、不捨或猶豫等正反情緒時超好用，後面可接 about + 事情（mixed feelings about moving）。",
  },
  {
    id: "im-stressing-out",
    packId: "feelings",
    line: "I'm stressing out.",
    zh: "我壓力爆表／焦慮到不行。",
    scenarioZh: "下週要搬家同時還要交大報告，事情全部撞在一起，你跟閨蜜吐苦水說自己快被焦慮淹沒",
    dialogue: [
      {
        speaker: "A",
        en: "How's the apartment hunt going?",
        zh: "找房子的進度怎麼樣了？",
      },
      {
        speaker: "B",
        en: "Terrible. My lease ends in ten days and I'm seriously stressing out.",
        zh: "超慘的，我租約十天後就到期，我現在真的焦慮爆表。",
      },
    ],
    nuanceZh: "stress out 當動詞用比 I have a lot of stress 口語太多了；安慰別人別焦慮則說 Don't stress out! 或 Don't stress about it.",
  },
  {
    id: "dont-beat-yourself-up",
    packId: "feelings",
    line: "Don't beat yourself up.",
    zh: "別太自責了／別一直苛責自己。",
    scenarioZh: "朋友面試有一題沒答好一直在懊惱檢討，你想溫柔地叫他放過自己",
    dialogue: [
      {
        speaker: "A",
        en: "I totally blanked on the easiest question in the interview. I'm such an idiot.",
        zh: "面試最簡單那題我居然整個腦袋空白，我真是笨死了。",
      },
      {
        speaker: "B",
        en: "Hey, don't beat yourself up over it. Anyone would be nervous in that room.",
        zh: "喂，別這樣苛責自己啦，換作是誰在那個場合都會緊張的。",
      },
    ],
    nuanceZh: "字面是「別自己揍自己」，常用 Don't beat yourself up over/about it，是非常暖心又道地的安慰金句。",
  },
  {
    id: "im-so-relieved",
    packId: "feelings",
    line: "I'm so relieved.",
    zh: "我真的鬆了一大口氣！",
    scenarioZh: "原本以為健檢報告或簽證會出狀況，剛收到通知一切順利通過，你長吐一口氣說「好險！」",
    dialogue: [
      {
        speaker: "A",
        en: "Good news—the vet said your dog's blood work came back completely normal.",
        zh: "好消息，獸醫說你家狗狗的抽血報告完全正常。",
      },
      {
        speaker: "B",
        en: "Oh thank goodness, I'm so relieved! I barely slept last night.",
        zh: "謝天謝地，我整個鬆了一大口氣！我昨晚幾乎沒睡。",
      },
    ],
    nuanceZh: "relieved 是形容「懸著的心終於放下」的精準字眼，口語常搭配 What a relief!（真是鬆了口氣！）一起使用。",
  },
  {
    id: "weight-off-my-shoulders",
    packId: "feelings",
    line: "That's a weight off my shoulders.",
    zh: "終於放下心中一塊大石！",
    scenarioZh: "拖了好幾個月最棘手的報稅或牙醫療程終於全部搞定，整個人瞬間輕飄飄超爽快",
    dialogue: [
      {
        speaker: "A",
        en: "Did you finally file your taxes before midnight?",
        zh: "你終於在午夜前把稅報完了嗎？",
      },
      {
        speaker: "B",
        en: "Done and submitted. Seriously, that's such a huge weight off my shoulders.",
        zh: "搞定送出了，真的像放下心中一塊超級大石頭。",
      },
    ],
    nuanceZh: "比喻肩膀上扛的重擔終於卸下來，常在前面加 huge 強化爽快感：a huge weight off my shoulders。",
  },
  {
    id: "im-freaking-out",
    packId: "feelings",
    line: "I'm freaking out.",
    zh: "我整個慌爆／快嚇死了（也可用來指興奮到炸）！",
    scenarioZh: "上台演講前五分鐘發現麥克風沒聲音，或者抽中夢幻演唱會門票，情緒瞬間炸裂",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, why are you pacing around the hallway?",
        zh: "等等，你怎麼在走廊走來走去？",
      },
      {
        speaker: "B",
        en: "I just saw my ex walk into the exact same coffee shop—I'm freaking out!",
        zh: "我剛看到前任走進同一間咖啡廳，我現在整個慌爆了！",
      },
    ],
    nuanceZh: "美劇出場率極高！既可以是負面的「驚慌失措、崩潰」，也能是正面的「激動尖叫」（I'm freaking out, I got front-row tickets!）。",
  },
  {
    id: "not-in-the-mood",
    packId: "feelings",
    line: "I'm not in the mood.",
    zh: "我現在沒那個心情／提不起勁。",
    scenarioZh: "剛下班累到爆，室友還想拉你去吵雜的酒吧狂歡，你坦白表達現在只想放空",
    dialogue: [
      {
        speaker: "A",
        en: "Wanna hit that new rooftop club downtown tonight?",
        zh: "今晚要不要去市區新開的那間高空夜店？",
      },
      {
        speaker: "B",
        en: "Honestly, I'm not really in the mood for crowds tonight—maybe just takeout and Netflix?",
        zh: "老實說我今晚沒什麼心情人擠人，不如叫外送配 Netflix？",
      },
    ],
    nuanceZh: "後面常接 for + 名詞或 to + 動詞（not in the mood for small talk / to argue），禮貌又直接地畫出情緒界線。",
  },
  {
    id: "youre-overthinking-it",
    packId: "feelings",
    line: "You're overthinking it.",
    zh: "你想太多了／別自己嚇自己。",
    scenarioZh: "朋友因為曖昧對象已讀兩小時沒回就開始演一百集內心小劇場，你拍拍他叫他冷靜",
    dialogue: [
      {
        speaker: "A",
        en: "He replied with a period instead of an exclamation mark—is he mad at me?",
        zh: "他回訊息用句號而不是驚嘆號，他是不是在生我的氣？",
      },
      {
        speaker: "B",
        en: "Breathe. You're totally overthinking it—he was probably just busy.",
        zh: "深呼吸，你完全想太多了，他可能只是剛好在忙而已。",
      },
    ],
    nuanceZh: "overthink 是現代英語超常用動詞，專門形容腦補過度、鑽牛角尖；也常自嘲說 Sorry, I'm such an overthinker.",
  },
  {
    id: "hang-in-there",
    packId: "feelings",
    line: "Hang in there.",
    zh: "撐住啊！再堅持一下。",
    scenarioZh: "朋友正熬過期末考地獄週或剛換新工作適應不良，你想給他一句簡短有力的鼓勵",
    dialogue: [
      {
        speaker: "A",
        en: "Three deadlines left and my brain is running on pure iced coffee.",
        zh: "還剩三個死線，我現在全靠冰美式在撐著腦袋。",
      },
      {
        speaker: "B",
        en: "Hang in there! Friday's almost here—drinks are on me once you survive.",
        zh: "撐住啊！星期五就快到了，撐過去我請你喝一杯。",
      },
    ],
    nuanceZh: "畫面感像「抓緊別鬆手」，比 Don't give up 更自然溫暖，傳訊息或當面加油都超好用。",
  },
  {
    id: "rooting-for-you",
    packId: "feelings",
    line: "I'm rooting for you.",
    zh: "我挺你到底／幫你加油打氣！",
    scenarioZh: "好友要參加決賽、創業簡報或申請夢幻學校，你想真誠告訴他「我永遠站你這邊替你加油」",
    dialogue: [
      {
        speaker: "A",
        en: "Final round interview is tomorrow morning. Wish me luck!",
        zh: "明天早上就是終面了，祝我好運！",
      },
      {
        speaker: "B",
        en: "You've got this! I'm rooting for you all the way.",
        zh: "你一定可以的！我全程幫你加油打氣。",
      },
    ],
    nuanceZh: "root for someone 原指幫支持的球隊吶喊助威，用在朋友人生重要關卡時，比 Good luck 更有「我是你最強後盾」的感染力。",
  },
  {
    id: "caught-me-off-guard",
    packId: "feelings",
    line: "It caught me off guard.",
    zh: "這讓我完全措手不及／嚇我一跳。",
    scenarioZh: "平常很安靜的同事突然宣布要辭職去環遊世界，或被問到一個超意外的問題愣住",
    dialogue: [
      {
        speaker: "A",
        en: "Were you expecting Maya to announce she's moving to Tokyo?",
        zh: "你有料到 Maya 會突然宣布要搬去東京嗎？",
      },
      {
        speaker: "B",
        en: "Not at all—that totally caught me off guard.",
        zh: "完全沒有，那個消息真的讓我措手不及。",
      },
    ],
    nuanceZh: "off guard 是「卸下防備」，被打了個措手不及的意思，語氣自然且適用驚喜或驚嚇各種突發狀況。",
  },
  {
    id: "fed-up-with-this",
    packId: "feelings",
    line: "I'm fed up with this.",
    zh: "我真的受夠這一切了！",
    scenarioZh: "家裡網路三天兩頭斷線、客服還一直鬼打牆，你耐心徹底歸零忍不住爆發",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, did the Wi-Fi just drop again mid-call?",
        zh: "等等，Wi-Fi 剛才在通話中途又斷線了嗎？",
      },
      {
        speaker: "B",
        en: "Yep, third time today. I'm completely fed up with this provider.",
        zh: "對，今天第三次了，我真的徹底受夠這家電信商了。",
      },
    ],
    nuanceZh: "fed up 字面是「被餵到撐爆」，引申為忍無可忍、受夠了。比 I'm angry 更強調「累積已久的煩躁」。",
  },

  // ======================== 社交聚會 (SOCIAL - 20) ========================
  {
    id: "catch-up-soon",
    packId: "social",
    line: "Let's catch up soon.",
    zh: "我們找時間敘敘舊／聊個近況吧！",
    scenarioZh: "在路上巧遇好久不見的大學同學，雙方趕時間沒法久聊，道別前約好改天好好更新近況",
    dialogue: [
      {
        speaker: "A",
        en: "I've gotta run to a meeting, but it was so good seeing you!",
        zh: "我得趕去開會了，但今天遇到你超開心！",
      },
      {
        speaker: "B",
        en: "Same! Text me when you're free—let's catch up soon over coffee.",
        zh: "我也是！有空傳訊給我，我們很快找時間喝咖啡敘敘舊。",
      },
    ],
    nuanceZh: "catch up 指「補齊這段時間錯過的進度」，對朋友就是更新彼此近況，後面常加 over coffee / over dinner。",
  },
  {
    id: "gonna-bail-tonight",
    packId: "social",
    line: "I'm gonna bail tonight.",
    zh: "我今晚可能要放鳥／先缺席了。",
    scenarioZh: "週五原本答應去參加續攤派對，結果工作到九點整個人電力歸零，傳訊息跟熟朋友自首今晚不去了",
    dialogue: [
      {
        speaker: "A",
        en: "Hey, are you still coming to Jake's place around ten?",
        zh: "欸，你十點左右還會來 Jake 家嗎？",
      },
      {
        speaker: "B",
        en: "Sorry dude, I'm gonna bail tonight—my social battery is at zero.",
        zh: "拍謝兄弟，我今晚要放鳥了，我社交電量已經完全歸零。",
      },
    ],
    nuanceZh: "bail (on someone/something) 是美式口語超常用的「臨時抽身、放鳥」，對熟朋友坦白講很自然，對不熟的人則改用 take a rain check 較禮貌。",
  },
  {
    id: "dont-be-a-stranger",
    packId: "social",
    line: "Don't be a stranger.",
    zh: "別搞失蹤／記得常聯絡啊！",
    scenarioZh: "朋友換了新工作或搬到別區，散場擁抱道別時叮嚀他別從此音訊全無",
    dialogue: [
      {
        speaker: "A",
        en: "Thanks for hosting tonight—I'll definitely swing by again next month.",
        zh: "謝謝你今晚揪局，我下個月一定再來串門子。",
      },
      {
        speaker: "B",
        en: "You better! Seriously, don't be a stranger.",
        zh: "一定要喔！真的別搞失蹤、記得常聯絡啊。",
      },
    ],
    nuanceZh: "道別時超暖心的一句叮嚀，字面是「別變得像陌生人」，意思就是「要常約、別消失喔」。",
  },
  {
    id: "mind-if-i-tag-along",
    packId: "social",
    line: "Mind if I tag along?",
    zh: "介意我順便跟去嗎？",
    scenarioZh: "看到幾個同事準備走去巷口買手搖飲或吃拉麵，你想輕鬆問能不能順便一起跟團",
    dialogue: [
      {
        speaker: "A",
        en: "We're heading over to that new taco truck down the street.",
        zh: "我們正要去街口那台新開的塔可餐車。",
      },
      {
        speaker: "B",
        en: "Ooh, I'm starving—mind if I tag along?",
        zh: "喔我超餓的，介意我順便跟去嗎？",
      },
    ],
    nuanceZh: "tag along 像小跟班一樣「順路跟著去」，語氣輕鬆自然、不會讓人覺得唐突；回答不介意通常說 Not at all, come on!",
  },
  {
    id: "grab-a-bite",
    packId: "social",
    line: "Let's grab a bite.",
    zh: "我們去隨便吃點東西吧。",
    scenarioZh: "剛看完電影或逛完展肚子有點餓，不想吃太拘束的大餐，想找朋友隨性找間小店墊個胃",
    dialogue: [
      {
        speaker: "A",
        en: "That exhibition was awesome, though my feet are killing me.",
        zh: "剛剛那個展超讚，但我腳快斷了。",
      },
      {
        speaker: "B",
        en: "Same—let's grab a bite somewhere nearby and sit down.",
        zh: "我也是，我們在附近隨便找間店吃點東西順便坐一下吧。",
      },
    ],
    nuanceZh: "完整說法是 grab a bite to eat，口語直接省略成 grab a bite，比 Let's have dinner 輕鬆無壓力超多。",
  },
  {
    id: "running-a-bit-behind",
    packId: "social",
    line: "I'm running a bit behind.",
    zh: "我會小遲到一下／稍微晚點到。",
    scenarioZh: "出門前剛好錯過一班捷運或遇上小塞車，趕快傳訊息通知已經在餐廳的朋友",
    dialogue: [
      {
        speaker: "A",
        en: "Just grabbed a table by the window! How far out are you?",
        zh: "我搶到窗邊的位子囉！你大概還要多久？",
      },
      {
        speaker: "B",
        en: "So sorry, I'm running a bit behind—traffic's brutal. Be there in ten!",
        zh: "超抱歉我會小遲到一下，外面塞爆了，十分鐘內到！",
      },
    ],
    nuanceZh: "比直接說 I'm late 聽起來更禮貌也更道地，不管約會、聚餐還是線上會議都萬用。",
  },
  {
    id: "take-a-rain-check",
    packId: "social",
    line: "I'll take a rain check.",
    zh: "這次先欠著／改天再約吧。",
    scenarioZh: "朋友臨時約你今晚吃火鍋，但你剛好有事去不了，想高情商婉拒同時表達「下次一定赴約」",
    dialogue: [
      {
        speaker: "A",
        en: "A bunch of us are getting ramen after work—wanna join?",
        zh: "我們幾個下班要去吃拉麵，要一起嗎？",
      },
      {
        speaker: "B",
        en: "Ugh, I have a dentist appointment. Can I take a rain check for next week?",
        zh: "哎呀我剛好約了牙醫，這攤先欠著、下週再補約可以嗎？",
      },
    ],
    nuanceZh: "源於美國棒球賽因雨延賽發的補票（rain check），用來禮貌婉拒邀約並保留下次機會，情商滿分！",
  },
  {
    id: "keep-it-low-key",
    packId: "social",
    line: "Let's keep it low-key.",
    zh: "我們低調一點／簡單聚就好。",
    scenarioZh: "今年生日不想大張旗鼓辦派對，只想找三五好友吃頓好料聊聊天",
    dialogue: [
      {
        speaker: "A",
        en: "So what's the big plan for your birthday this Saturday?",
        zh: "這週六你生日有什麼盛大計畫嗎？",
      },
      {
        speaker: "B",
        en: "Honestly, let's keep it low-key—just wine, pizza, and close friends at my place.",
        zh: "老實說簡單聚就好，就幾個熟朋友來我家喝點酒吃披薩。",
      },
    ],
    nuanceZh: "low-key 是 2020 年代超級核心的口語字：當形容詞指「低調、簡單放鬆」；當副詞（I low-key love this song）則是「其實默默地、有點」。",
  },
  {
    id: "make-yourself-at-home",
    packId: "social",
    line: "Make yourself at home.",
    zh: "別拘束，當自己家就好！",
    scenarioZh: "朋友第一次來你新租的公寓作客，站在玄關有點不好意思，你熱情招呼他隨便坐",
    dialogue: [
      {
        speaker: "A",
        en: "Whoa, your new apartment is so cozy! Should I leave my shoes here?",
        zh: "哇你新家也太溫馨了吧！鞋子放這邊就好嗎？",
      },
      {
        speaker: "B",
        en: "Yep, right there! Make yourself at home—there's sparkling water in the fridge.",
        zh: "對，放那邊就好！別拘束當自己家，冰箱裡有氣泡水自己拿。",
      },
    ],
    nuanceZh: "招待客人進門的第一名招呼語，自然流露出主人的親切大方。",
  },
  {
    id: "what-have-you-been-up-to",
    packId: "social",
    line: "What have you been up to?",
    zh: "你最近都在忙些什麼呀？",
    scenarioZh: "跟好幾個月沒見的朋友終於約成早午餐，坐下來點完餐後最自然的破冰開場",
    dialogue: [
      {
        speaker: "A",
        en: "It feels like forever since we last hung out! What have you been up to?",
        zh: "感覺我們超久沒出來玩了！你最近都在忙些什麼呀？",
      },
      {
        speaker: "B",
        en: "Mostly work and training for a half marathon—how about you?",
        zh: "大部分都在上班跟練半馬，你呢？",
      },
    ],
    nuanceZh: "比教科書式的 How have you been? 更有聊天感，母語者見面或傳訊息超常簡寫／連音唸成 What've you been up to?",
  },
  {
    id: "long-time-no-see",
    packId: "social",
    line: "Long time no see!",
    zh: "好久不見啦！",
    scenarioZh: "走進咖啡廳或聚會現場，迎面撞見大半年沒碰面的老友，開心打招呼",
    dialogue: [
      {
        speaker: "A",
        en: "Wait—Sam?! Long time no see! When did you move back?",
        zh: "等等，Sam？！好久不見啦！你什麼時候搬回來的？",
      },
      {
        speaker: "B",
        en: "Just last week! I was literally about to text you.",
        zh: "上週才剛回來！我正準備傳訊息給你呢。",
      },
    ],
    nuanceZh: "雖然不符合標準英文文法，但已經完全融入英美日常口語，見面脫口而出超親切自然。",
  },
  {
    id: "crash-the-party",
    packId: "social",
    line: "Sorry to crash the party.",
    zh: "不好意思不請自來／突然跑來湊熱鬧。",
    scenarioZh: "沒事先報名卻被朋友臨時拉來參加聚餐，或突然加入別人正在進行的小圈圈聊天，自嘲化解尷尬",
    dialogue: [
      {
        speaker: "A",
        en: "Hey everyone, sorry to crash the party—Mia told me you guys were here!",
        zh: "嗨大家，不好意思突然跑來湊熱鬧，Mia 跟我說你們在這邊！",
      },
      {
        speaker: "B",
        en: "Are you kidding? The more the merrier—pull up a chair!",
        zh: "開什麼玩笑，人多才好玩，快拉張椅子坐！",
      },
    ],
    nuanceZh: "crash a party 原指「不請自來闖進派對」，在輕鬆社交場合常帶點幽默自嘲使用；當名詞 party crasher 指不速之客。",
  },
  {
    id: "call-an-uber",
    packId: "social",
    line: "Let's call an Uber.",
    zh: "我們叫台 Uber 吧。",
    scenarioZh: "聚會結束已經深夜又飄起小雨，大家都懶得走去搭公車，你提議一起叫車回家",
    dialogue: [
      {
        speaker: "A",
        en: "Ugh, it's pouring outside and the next bus isn't for 25 minutes.",
        zh: "天啊外面下大雨，下一班公車還要等二十五分鐘。",
      },
      {
        speaker: "B",
        en: "Forget it, let's just call an Uber and split it.",
        zh: "算了別等了，我們直接叫台 Uber 平分車錢吧。",
      },
    ],
    nuanceZh: "現代日常最真實的叫車說法，也可以直接說 grab an Uber 或 order an Uber；如果要共乘分攤車資就接 and split it。",
  },
  {
    id: "up-for-whatever",
    packId: "social",
    line: "I'm up for whatever.",
    zh: "我都行／看你們想幹嘛我都奉陪。",
    scenarioZh: "朋友問你晚餐想吃什麼、週末要去哪裡玩，你完全沒意見想表現隨和好揪",
    dialogue: [
      {
        speaker: "A",
        en: "Are you feeling Korean BBQ, sushi, or that new pasta spot tonight?",
        zh: "你今晚比較想吃韓式烤肉、壽司，還是那間新開的義大利麵？",
      },
      {
        speaker: "B",
        en: "Honestly, I'm up for whatever—you pick!",
        zh: "老實說我都行，你挑就好！",
      },
    ],
    nuanceZh: "be up for sth / be down for sth 都是母語者最愛的「我願意、我都奉陪」，比 Anything is fine 生動隨性得多。",
  },
  {
    id: "lets-head-out",
    packId: "social",
    line: "Let's head out.",
    zh: "我們差不多該出發／閃人囉。",
    scenarioZh: "在咖啡廳坐了整個下午天色已暗，或是準備從家裡出門趕電影，招呼同伴動身",
    dialogue: [
      {
        speaker: "A",
        en: "The movie starts in thirty minutes—you ready?",
        zh: "電影再三十分鐘就開場了，你準備好了嗎？",
      },
      {
        speaker: "B",
        en: "Yep, got my keys. Let's head out!",
        zh: "好囉，鑰匙拿了，我們出發吧！",
      },
    ],
    nuanceZh: "head out 既能指「出發去某地」，也能指聚會快結束時「準備閃人離開」，比 Let's leave / Let's go 更有母語感。",
  },
  {
    id: "save-me-a-seat",
    packId: "social",
    line: "Save me a seat.",
    zh: "幫我佔個位子！",
    scenarioZh: "跟朋友約在超熱門早午餐店或電影院，你還在排隊買爆米花或找停車位，先拜託對方幫你留位置",
    dialogue: [
      {
        speaker: "A",
        en: "We're heading into the theater now—it's filling up fast.",
        zh: "我們先進影廳囉，裡面位子快坐滿了。",
      },
      {
        speaker: "B",
        en: "Grabbing popcorn right now—save me a seat in the middle!",
        zh: "我現在在買爆米花，幫我在中間佔個位子！",
      },
    ],
    nuanceZh: "佔位子英文就是用 save（保留）而不是 take！也可以說 Can you hold my spot?（幫我顧一下位子）。",
  },
  {
    id: "ill-be-right-there",
    packId: "social",
    line: "I'll be right there.",
    zh: "我馬上到／這就過去！",
    scenarioZh: "朋友打電話說他已經到樓下或店門口了，你剛穿好鞋正在鎖門，立刻回覆「馬上就到」",
    dialogue: [
      {
        speaker: "A",
        en: "Hey, I just pulled up out front—hazard lights are on.",
        zh: "欸我剛停在門口了，有打雙黃燈。",
      },
      {
        speaker: "B",
        en: "Awesome, stepping into the elevator now—I'll be right there!",
        zh: "太棒了，我正走進電梯，馬上就到！",
      },
    ],
    nuanceZh: "超常用短句！注意英文會站在對方的角度用 there（馬上到你那邊），而不是直譯中文的 I'm coming right here。",
  },
  {
    id: "split-the-check",
    packId: "social",
    line: "Let's split the check.",
    zh: "我們平分帳單／AA 吧。",
    scenarioZh: "一群朋友吃完聚餐服務生送上帳單，大家自然提議均分費用",
    dialogue: [
      {
        speaker: "A",
        en: "Everyone had basically the same amount of food and drinks, right?",
        zh: "大家吃的跟喝的份量應該都差不多對吧？",
      },
      {
        speaker: "B",
        en: "Yeah, let's just split the check evenly—I'll Venmo you my share.",
        zh: "對呀，我們直接平分帳單就好，我待會轉帳給你。",
      },
    ],
    nuanceZh: "美式常用 split the check，英式與日常也常說 split the bill。別再只用中式英文 AA 了，老外聽不懂 AA 喔！",
  },
  {
    id: "its-on-me-tonight",
    packId: "social",
    line: "It's on me tonight.",
    zh: "今晚算我的／這攤我請客！",
    scenarioZh: "你剛升職加薪或慶祝好友生日，搶先把帳單拿過來帥氣宣布今晚你買單",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, let me grab my wallet—how much do I owe you for dinner?",
        zh: "等等我拿錢包，這頓晚餐我要給你多少？",
      },
      {
        speaker: "B",
        en: "Put it away! It's on me tonight—happy birthday!",
        zh: "收起來啦！今晚這攤我請客，生日快樂！",
      },
    ],
    nuanceZh: "「算在我頭上」，比 I will pay for you 瀟灑自然一百倍！請喝咖啡常說 Coffee's on me.",
  },
  {
    id: "hang-out-sometime",
    packId: "social",
    line: "Let's hang out sometime.",
    zh: "改天有空出來晃晃／約一波吧！",
    scenarioZh: "剛認識的新朋友或投緣的同事聊得很開心，散場時自然拋出下次再約的友善邀約",
    dialogue: [
      {
        speaker: "A",
        en: "Wait, you're into bouldering too? I go to that gym on 5th Street.",
        zh: "等等，你也有在玩抱石喔？我都去第五街那間岩館。",
      },
      {
        speaker: "B",
        en: "No way! We should totally hang out sometime and climb together.",
        zh: "真的假的！我們改天一定要約一波一起去爬。",
      },
    ],
    nuanceZh: "hang out 是歐美社交最萬用的「出來玩、聚聚」，沒有約會壓力也不拘形式，加上 sometime 語氣更輕鬆不強迫。",
  },
];
