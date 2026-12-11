// Real historical events that interact with the player's job (e.g. civil servant), liquid assets, and family background.

export const HISTORICAL_EVENTS = [
  {
    id: 'hist_1989',
    year: 1989,
    regions: ['hk', 'cn_urban'],
    minAge: 16,
    isStreetEvent: true,
    scene: 'street',
    title: { 'zh-HK': '一九八九年春夏', en: 'Spring 1989' },
    text: {
      'zh-HK': '電視畫面與街頭人潮牽動全城情緒。你要走上街頭表達立場，還是留在室內保持低調？',
      en: 'Broadcasts and crowded streets grip the city. Do you join the crowd outside, or stay indoors and keep a low profile?',
    },
    options: [
      {
        label: { 'zh-HK': '上街表態', en: 'Take to the streets' },
        delta: [-2, -2, -2, 4, -2],
        isStreetEvent: true,
        streetProtest: true,
        civilServantFireChance: 0.55,
        trait: {
          id: 'hist_1989_street',
          label: { 'zh-HK': '八九年走上街頭', en: 'Marched in 1989' },
          effectText: { 'zh-HK': '可能遇見摯愛或摯友；若每次均上街日後或成政治領袖（公務員有失業風險）', en: 'May meet love or a best friend; marching every time can lead to political leadership (risks civil-service job)' },
          annualDelta: [0, -0.1, 0, 0.25, -0.1],
          duration: 6,
        },
      },
      {
        label: { 'zh-HK': '不上街，保持低調', en: 'Stay indoors & keep low profile' },
        delta: [1, 1, 0, -4, 1],
        isStreetEvent: true,
        trait: {
          id: 'hist_1989_quiet',
          label: { 'zh-HK': '八九年選擇低調', en: 'Kept quiet in 1989' },
          effectText: { 'zh-HK': '保住現有工作與安穩，但內心留下複雜情緒', en: 'Protects job stability, leaves lingering inner tension' },
          annualDelta: [0.1, 0.1, 0, -0.2, 0.1],
          duration: 6,
        },
      },
    ],
  },
  {
    id: 'hist_1997_emigrate',
    year: 1996,
    regions: ['hk'],
    minAge: 18,
    scene: 'emigrate',
    title: { 'zh-HK': '九七前夕：移民還是留守', en: 'Eve of 1997: Emigrate or Stay' },
    text: {
      'zh-HK': '九七回歸臨近，身邊不少人賣樓套現、辦移民飛往溫哥華或倫敦；但到了異地，資歷未必獲承認，也要先燒掉一大筆流動資產。',
      en: 'Before the 1997 handover, many sell up to emigrate overseas—spending heavy liquid savings and risking starting over without a matching job.',
    },
    options: [
      {
        label: { 'zh-HK': '動用流動資產移民海外', en: 'Spend liquid assets to emigrate' },
        delta: [-10, -6, 1, 5, -3],
        cashDelta: -18,
        emigrateRisk: 0.55,
        trait: {
          id: 'emigrated_1997',
          label: { 'zh-HK': '九七移民異鄉重新開始', en: 'Emigrated before 1997' },
          effectText: { 'zh-HK': '消耗大筆流動資金，海外可能找不到對口工作，但減少本地焦慮', en: 'Drains liquid cash & risks job reset abroad, calmer mind' },
          annualDelta: [-0.3, -0.2, 0.2, 0.4, -0.2],
          duration: 10,
          followup: {
            "afterYears": 5,
            "text": { "zh-HK": "移民五年後，你終於在異地慢慢站穩腳步，只是偶爾仍會想起香港的舊友與機會。", "en": "Five years after emigrating, you slowly find your footing abroad while still missing home." },
            "delta": [3, 2, 1, 3, 0]
          }
        },
      },
      {
        label: { 'zh-HK': '留港打拼，守住人脈與飯碗', en: 'Stay in Hong Kong' },
        delta: [2, 3, 0, -3, 3],
        trait: {
          id: 'stayed_1997',
          label: { 'zh-HK': '九七選擇留港發展', en: 'Stayed in HK through 1997' },
          effectText: { 'zh-HK': '保住本地積蓄、人脈與職位，直接面對九七後的經濟起伏', en: 'Keeps savings, network & job; faces post-1997 market swings' },
          annualDelta: [0.3, 0.3, 0, -0.1, 0.2],
          duration: 8,
        },
      },
    ],
  },
  {
    id: 'hist_2003_sars',
    year: 2003,
    regions: ['cn_urban'],
    minAge: 10,
    scene: 'care',
    title: { 'zh-HK': '二〇〇三年非典（SARS）疫情', en: '2003 SARS Outbreak' },
    text: {
      'zh-HK': '二〇〇三年春天，口罩與消毒水一時斷市，街道冷清，工作與收入驟然停擺。',
      en: 'In spring 2003, masks sell out and city streets empty as SARS disrupts work and daily life.',
    },
    options: [
      {
        label: { 'zh-HK': '戴罩繼續返工保收入', en: 'Keep working through the outbreak' },
        delta: [3, 2, -6, -4, -1],
        cashDelta: 2,
        trait: {
          id: 'sars_2003_work',
          label: { 'zh-HK': '沙士期間堅守崗位', en: 'Worked through SARS' },
          effectText: { 'zh-HK': '保住現金流與年資，但身心承壓甚重', en: 'Preserves cash flow & seniority at a health cost' },
          annualDelta: [0.2, 0.2, -0.3, -0.1, 0],
          duration: 5,
        },
      },
      {
        label: { 'zh-HK': '停工避疫，保護家人健康', en: 'Pause work to protect health' },
        delta: [-5, -2, 3, 2, 4],
        cashDelta: -4,
        trait: {
          id: 'sars_2003_safe',
          label: { 'zh-HK': '沙士期間以健康為先', en: 'Prioritized safety in SARS' },
          effectText: { 'zh-HK': '短期消耗流動積蓄，但守住一家人平安健康', en: 'Short-term cash dip, keeps health & family safe' },
          annualDelta: [-0.2, 0, 0.3, 0.2, 0.3],
          duration: 5,
        },
      },
    ],
  },
  {
    id: 'hist_2008_crisis',
    year: 2008,
    regions: ['hk', 'cn_urban'],
    minAge: 16,
    scene: 'market',
    title: { 'zh-HK': '二〇〇八環球金融海嘯', en: '2008 Global Financial Crisis' },
    text: {
      'zh-HK': '雷曼倒閉引發全球股災與裁員潮，你的投資組合大幅縮水。你要止蝕保現金，還是逆市加倉？',
      en: 'Lehman collapses, triggering layoffs and a steep market crash. Cut losses to cash, or buy the dip?',
    },
    options: [
      {
        label: { 'zh-HK': '止蝕離場，轉為保守存款', en: 'Cut losses & move to safe deposits' },
        delta: [-3, -1, 0, 3, 0],
        setStrategy: 'deposit',
        trait: {
          id: 'gfc_2008_safe',
          label: { 'zh-HK': '海嘯後轉趨保守理財', en: 'Post-2008 conservative saver' },
          effectText: { 'zh-HK': '保住剩餘流動資金與睡眠質素，但錯過其後資產大反彈', en: 'Protects remaining cash & peace of mind, misses rebound' },
          annualDelta: [0.1, 0, 0.1, 0.3, 0],
          duration: 6,
        },
      },
      {
        label: { 'zh-HK': '動用流動資金逢低入市', en: 'Deploy liquid cash to buy the dip' },
        delta: [-5, 1, 0, -5, 0],
        cashDelta: -8,
        investDelta: 12,
        setStrategy: 'stocks',
        trait: {
          id: 'gfc_2008_dip',
          label: { 'zh-HK': '二〇〇八逆市抄底', en: 'Bought the 2008 dip' },
          effectText: { 'zh-HK': '短期現金吃緊、心情忐忑，但幾年後資產大幅增值', en: 'Tight cash & stress now, major asset payoff years later' },
          annualDelta: [0.6, 0.1, 0, -0.2, 0],
          duration: 6,
          followup: {
            "afterYears": 4,
            "text": { "zh-HK": "金融海嘯後全球量寬推高資產價格，你當年逢低吸納的投資翻倍回報！", "en": "Post-crisis stimulus lifted asset prices—your 2008 dip investments paid off handsomely." },
            "delta": [8, 0, 0, 4, 0],
            "cashDelta": 14
          }
        },
      },
    ],
  },
  {
    id: 'hist_2012_doomsday',
    year: 2012,
    regions: ['hk', 'cn_urban'],
    minAge: 10,
    scene: 'doomsday',
    title: { 'zh-HK': '二〇一二世界末日論', en: '2012 Doomsday Rumors' },
    text: {
      'zh-HK': '瑪雅曆法「世界末日」傳聞席捲網絡，有人笑稱要花光積蓄環遊世界，也有人當作茶餘飯後的笑談。',
      en: 'Mayan “end of the world” rumors sweep social media—some joke about spending everything to travel before December 21.',
    },
    options: [
      {
        label: { 'zh-HK': '「當真放一次長假！」花錢旅行圓夢', en: 'Treat it as a wake-up call & splurge on travel' },
        delta: [-5, -1, 5, 9, 4],
        cashDelta: -6,
        trait: {
          id: 'doomsday_2012_yolo',
          label: { 'zh-HK': '二〇一二及時行樂', en: 'Lived fully in 2012' },
          effectText: { 'zh-HK': '花掉一筆流動積蓄，但身心徹底充電、留下難忘回憶', en: 'Spent liquid cash, deeply recharged mental health & family joy' },
          annualDelta: [0, 0, 0.3, 0.5, 0.3],
          duration: 4,
        },
      },
      {
        label: { 'zh-HK': '一笑置之，照常讀書返工儲錢', en: 'Laugh it off & keep saving' },
        delta: [3, 2, 0, 0, 0],
        cashDelta: 2,
        trait: {
          id: 'doomsday_2012_steady',
          label: { 'zh-HK': '務實無視末日傳言', en: 'Unfazed pragmatist' },
          effectText: { 'zh-HK': '穩穩守住儲蓄與生活節奏，十二月二十二日如常上班', en: 'Kept savings & pace intact—back to work on Dec 22' },
          annualDelta: [0.3, 0.2, 0, 0, 0],
          duration: 4,
        },
      },
    ],
  },
  {
    id: 'hist_2014_umbrella',
    year: 2014,
    regions: ['hk'],
    minAge: 14,
    isStreetEvent: true,
    scene: 'street',
    title: { 'zh-HK': '二〇一四年雨傘運動', en: '2014 Umbrella Movement' },
    text: {
      'zh-HK': '金鐘、旺角與銅鑼灣出現佔領區，身邊同事、同學與家人意見分歧。你會上街參與，還是保持距離？',
      en: 'Major roads are occupied and opinions divide workplaces and dinner tables. Do you join on the streets, or stay away?',
    },
    options: [
      {
        label: { 'zh-HK': '上街參與', en: 'Go to the streets' },
        delta: [-1, -2, -2, 3, -4],
        isStreetEvent: true,
        streetProtest: true,
        civilServantFireChance: 0.45,
        trait: {
          id: 'hist_2014_street',
          label: { 'zh-HK': '二〇一四走上街頭', en: 'Joined the 2014 streets' },
          effectText: { 'zh-HK': '可能遇見摯愛或摯友；若每次均上街有機會成為政治領袖（公務員有失業風險）', en: 'May meet love or a best friend; marching every time can lead to political leadership (civil-servant risk)' },
          annualDelta: [0, -0.1, 0, 0.2, -0.2],
          duration: 5,
        },
      },
      {
        label: { 'zh-HK': '不上街，專注學業與工作', en: 'Stay away & focus on daily life' },
        delta: [2, 2, 0, -2, 2],
        isStreetEvent: true,
        trait: {
          id: 'hist_2014_stay',
          label: { 'zh-HK': '二〇一四專注日常', en: 'Focused on daily life in 2014' },
          effectText: { 'zh-HK': '避開職場與家庭正面衝突，但內心難免感到撕裂', en: 'Avoids workplace & family conflict, quiet inner friction' },
          annualDelta: [0.2, 0.2, 0, -0.15, 0.1],
          duration: 5,
        },
      },
    ],
  },
  {
    id: 'hist_2019_unrest',
    year: 2019,
    regions: ['hk'],
    minAge: 16,
    isStreetEvent: true,
    scene: 'street',
    title: { 'zh-HK': '二〇一九年社會事件', en: '2019 Social Unrest' },
    text: {
      'zh-HK': '街頭衝突與社會撕裂席捲全港，公私營機構氣氛緊繃，不少家庭亦因立場不同而陷入沉默。',
      en: 'Protests and deep social polarization sweep Hong Kong; workplaces grow tense and families fall silent over politics.',
    },
    options: [
      {
        label: { 'zh-HK': '上街發聲', en: 'Join the protests' },
        delta: [-2, -3, -3, 2, -5],
        isStreetEvent: true,
        streetProtest: true,
        civilServantFireChance: 0.7,
        trait: {
          id: 'hist_2019_street',
          label: { 'zh-HK': '二〇一九上街發聲', en: 'Spoke out in 2019' },
          effectText: { 'zh-HK': '可能遇見摯愛或摯友；若歷次均上街將成政治領袖（疫前高薪，但國安法後可能入獄）', en: 'May meet love/best friend; marching every time makes you a political leader (short-term pay boost, NSL jail risk)' },
          annualDelta: [-0.2, -0.2, 0, 0.1, -0.3],
          duration: 6,
        },
      },
      {
        label: { 'zh-HK': '不上街，低調觀望', en: 'Stay out & keep a low profile' },
        delta: [1, 1, 0, -4, 1],
        isStreetEvent: true,
        trait: {
          id: 'hist_2019_low',
          label: { 'zh-HK': '二〇一九低調守穩', en: 'Kept low profile in 2019' },
          effectText: { 'zh-HK': '保住工作與基本安穩，但壓抑感揮之不去', en: 'Preserves job security, carries quiet emotional weight' },
          annualDelta: [0.2, 0.1, 0, -0.25, 0.1],
          duration: 6,
        },
      },
      {
        label: { 'zh-HK': '動用流動資產規劃離港移民', en: 'Use liquid assets to prepare emigration' },
        delta: [-8, -5, 0, 3, -4],
        isStreetEvent: true,
        cashDelta: -22,
        emigrateRisk: 0.5,
        trait: {
          id: 'hist_2019_emigrate',
          label: { 'zh-HK': '離港移居重新適應', en: 'Relocated abroad after 2019' },
          effectText: { 'zh-HK': '消耗大筆流動資產且可能須轉行重來，但換取新環境', en: 'Costs heavy liquid cash & risks career reset abroad' },
          annualDelta: [-0.4, -0.2, 0.2, 0.35, -0.2],
          duration: 8,
        },
      },
    ],
  },
]
