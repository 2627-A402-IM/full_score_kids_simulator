// Career paths unlocked by education level & family background (出身), plus liquid asset strategies.

export const JOBS = [
  {
    id: 'civil_servant',
    isCivilServant: true,
    label: { 'zh-HK': '公務員／公營機構', en: 'Civil servant / public sector' },
    desc: { 'zh-HK': '人工穩步遞增、工作保障極高，但對政治表態與紀律要求嚴格。', en: 'Steady pay progression and high job security, with strict political neutrality and discipline rules.' },
    reqText: { 'zh-HK': '需具備學歷基礎或通過公開考試（大學學歷起薪更高）', en: 'Requires exam qualification (higher entry pay with a degree)' },
    minEdu: 'secondary',
    baseSalary: 2.6, // in 10k HKD/RMB per year (scaled by era wageIndex)
    uniSalaryBonus: 1.0,
    security: 24,
    annualDelta: [0.4, 0.2, 0.1, 0.1, 0.1],
  },
  {
    id: 'finance_prof',
    isCivilServant: false,
    label: { 'zh-HK': '金融／專業人士', en: 'Finance / licensed professional' },
    desc: { 'zh-HK': '高薪與晉升快，但工時長、易受金融危機衝擊。', en: 'High earnings and rapid advancement, but long hours and exposed to financial downturns.' },
    reqText: { 'zh-HK': '需大學學歷（中產或富裕出身較易入行）', en: 'Requires university degree (easier entry with middle/affluent background)' },
    minEdu: 'university',
    baseSalary: 4.2,
    uniSalaryBonus: 0.4,
    security: 4,
    annualDelta: [0.9, 0.6, -0.4, -0.4, -0.1],
  },
  {
    id: 'tech_office',
    isCivilServant: false,
    label: { 'zh-HK': '企業白領／科網', en: 'Corporate office / tech' },
    desc: { 'zh-HK': '收入中高、發展多元，但須持續加班與適應行業轉型。', en: 'Solid salary and mobility, with overtime pressure and industry churn.' },
    reqText: { 'zh-HK': '需大學學歷或進修資格', en: 'Requires university degree or upskilling' },
    minEdu: 'university',
    baseSalary: 3.4,
    uniSalaryBonus: 0.2,
    security: 6,
    annualDelta: [0.6, 0.5, -0.2, -0.3, 0],
  },
  {
    id: 'family_biz',
    isCivilServant: false,
    label: { 'zh-HK': '家族生意／自資創業', en: 'Family business / entrepreneur' },
    desc: { 'zh-HK': '上限高、時間自主，但須承擔盈虧與經濟周期波動。', en: 'High upside and autonomy, carrying full exposure to market cycles.' },
    reqText: { 'zh-HK': '需中產／富裕出身或足夠流動資產起動', en: 'Requires middle/affluent background or startup liquid cash' },
    minEdu: 'secondary',
    requiresCapitalOrBg: true,
    baseSalary: 3.8,
    uniSalaryBonus: 0.3,
    security: -4,
    annualDelta: [0.8, 0.5, -0.2, -0.2, 0.2],
  },
  {
    id: 'skilled_trade',
    isCivilServant: false,
    label: { 'zh-HK': '技術工／專業技師', en: 'Skilled trade / technician' },
    desc: { 'zh-HK': '一技傍身、就業穩健，收入靠體力與經驗累積。', en: 'Reliable demand and steady pay built on hands-on craft and stamina.' },
    reqText: { 'zh-HK': '中學或職訓學歷即可入行', en: 'Open to secondary or vocational graduates' },
    minEdu: 'secondary',
    baseSalary: 2.3,
    uniSalaryBonus: 0.2,
    security: 14,
    annualDelta: [0.3, 0.2, -0.3, 0.1, 0],
  },
  {
    id: 'service_gig',
    isCivilServant: false,
    label: { 'zh-HK': '零售／餐飲／零工', en: 'Retail / hospitality / gig work' },
    desc: { 'zh-HK': '入行門檻低、彈性高，但薪資增長有限且易受疫情或經濟影響。', en: 'Low barrier to entry, but limited pay growth and vulnerable to downturns.' },
    reqText: { 'zh-HK': '不限學歷與背景', en: 'Open to all education and backgrounds' },
    minEdu: 'secondary',
    baseSalary: 1.7,
    uniSalaryBonus: 0.1,
    security: -6,
    annualDelta: [-0.2, -0.1, -0.2, -0.1, 0],
  },
]

export const ASSET_STRATEGIES = [
  {
    id: 'deposit',
    label: { 'zh-HK': '定期存款（穩健）', en: 'Bank deposit (safe)' },
    desc: { 'zh-HK': '年回報約 2%，金融風暴時保本。', en: '~2%/yr return; protected in market crashes.' },
    annualReturn: 0.02,
    crashHit: 0,
  },
  {
    id: 'balanced',
    label: { 'zh-HK': '股債均衡配置', en: 'Balanced portfolio' },
    desc: { 'zh-HK': '年回報約 5%，風暴時溫和回撤。', en: '~5%/yr return; moderate dip in crashes.' },
    annualReturn: 0.05,
    crashHit: 0.15,
  },
  {
    id: 'stocks',
    label: { 'zh-HK': '高風險股票投資', en: 'Aggressive stocks' },
    desc: { 'zh-HK': '年回報約 8%，但金融危機時可能大跌 35%。', en: '~8%/yr return; can drop 35% in financial crises.' },
    annualReturn: 0.08,
    crashHit: 0.35,
  },
]

export function getAvailableJobs(run) {
  const isUni = run.education === 'university'
  const hasBg = ['middle', 'affluent'].includes(run.origin?.economy)
  const hasCash = (run.cash || 0) >= 15
  return JOBS.map(job => {
    const eduOk = job.minEdu === 'secondary' || isUni
    const capOk = !job.requiresCapitalOrBg || hasBg || hasCash
    return {
      ...job,
      unlocked: eduOk && capOk,
    }
  })
}

export function getJobById(id) {
  return JOBS.find(j => j.id === id) || null
}
