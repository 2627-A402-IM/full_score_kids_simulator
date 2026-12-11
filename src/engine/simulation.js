import eraData from '../data/eraData.json'
import dilemmas from '../data/dilemmas.json'
import originData from '../data/originData.json'
import { ASSET_STRATEGIES, getJobById } from '../data/careerData'
import { HISTORICAL_EVENTS } from '../data/historicalEvents'
import { shocks, t } from '../i18n/translations'

export const statKeys = ['finances', 'career', 'health', 'mental', 'bond']
export const focusKeys = ['grind', 'study', 'save', 'family', 'rest']
export const originKeys = ['economy', 'structure', 'parenting', 'belief']

export function childFocusKeys(birth) {
  return birth === 1965 ? ['study', 'play', 'help'] : ['study', 'play']
}

const childFocusEffects = {
  study: [0, 1.1, -0.2, -0.45, 0],
  play: [0, -0.2, 0.85, 0.95, 0.45],
  help: [0.85, -0.2, -0.3, -0.3, 0.75],
}

const focusEffects = {
  grind: [2, 1, -1.5, -2, -0.5],
  study: [-1, 2, -0.5, -1.5, 0],
  save: [1.5, 0, 0, -0.5, -0.5],
  family: [-1, -0.5, -0.5, -0.5, 2],
  rest: [-0.5, -0.5, 2, 2, 0.5]
}
const clamp = value => Math.max(0, Math.min(100, value))
const round1 = value => Math.round(value * 10) / 10

const STARTING_CASH = { grassroots: 1, working: 4, middle: 12, affluent: 35 }
const CRASH_YEARS = [1997, 2008, 2021]

export function metricsAt(region, year) {
  const index = Math.max(0, eraData.years.findLastIndex(y => y <= year))
  return Object.fromEntries(Object.entries(eraData[region].metrics).map(([key, metric]) => [key, { ...metric, value: metric.values[index] }]))
}

function pickWeighted(options, cohortKey, random) {
  const total = options.reduce((sum, item) => sum + (item.weights[cohortKey] || 0), 0)
  let roll = random() * total
  for (const item of options) {
    roll -= item.weights[cohortKey] || 0
    if (roll <= 0) return item.id
  }
  return options[options.length - 1].id
}

export function rollOrigin(region, birth, random = Math.random) {
  const cohortKey = `${region}_${birth}`
  return Object.fromEntries(
    originKeys.map(key => [key, pickWeighted(originData.dimensions[key].options, cohortKey, random)])
  )
}

export function resolveOrigin(region, birth, origin) {
  if (!origin) return null
  const cohortKey = `${region}_${birth}`
  return originKeys.map(key => {
    const dim = originData.dimensions[key]
    const option = dim.options.find(item => item.id === origin[key]) || dim.options[0]
    return {
      key,
      dimLabel: dim.label,
      option,
      prob: option.weights[cohortKey] || 0,
    }
  })
}

export function originEffects(region, birth, origin) {
  const resolved = resolveOrigin(region, birth, origin)
  const initDelta = [0, 0, 0, 0, 0]
  const annualDelta = [0, 0, 0, 0, 0]
  let homeBonus = 0
  if (!resolved) return { initDelta, annualDelta, homeBonus }
  for (const { option } of resolved) {
    for (let i = 0; i < 5; i++) {
      initDelta[i] += option.initDelta[i] || 0
      annualDelta[i] += option.annualDelta[i] || 0
    }
    homeBonus += option.homeBonus || 0
  }
  return { initDelta, annualDelta, homeBonus }
}

export function newRun(region, birth, customOrigin = null, random = Math.random) {
  const ownBirth = birth === 1965 ? 2000 : 1965
  const origin = customOrigin || rollOrigin(region, birth, random)
  const { initDelta } = originEffects(region, birth, origin)
  const stats = applyDelta([50, 45, 70, 65, 60], initDelta)
  const cash = STARTING_CASH[origin.economy] ?? 4
  return {
    region, ownBirth, birth, age: 0, stats, origin, originRevealed: false,
    education: 'secondary', job: null, emigrated: false,
    streetCount: 0, streetOpportunities: 0, isPoliticalLeader: false, inJailUntilAge: 0,
    medicalLeaveUntilAge: 0, disabledRetired: false, burnoutCount: 0, endingType: null,
    metLove: false, metBestFriend: false,
    cash, investments: 0, propertyValue: 0, assetStrategy: 'deposit',
    traits: [], scheduledEvents: [], choicesHistory: [], triggeredEvents: [],
    childFocus: 'play',
    focus: { grind: 1, study: 1, save: 0, family: 0, rest: 1 },
    log: [{ year: birth, text: t.bornLog }], owned: false, careYears: 0, lowestMental: stats[3], burnoutYear: birth,
    pending: null, milestone: false, finished: false
  }
}

export function activeTraits(run) {
  return (run?.traits || []).filter(tr => !tr.expiresAge || run.age < tr.expiresAge)
}

export function traitModifiers(run) {
  const active = activeTraits(run)
  const annualDelta = [0, 0, 0, 0, 0]
  let rentMult = run?.owned ? 0.4 : 1
  let uniBonus = 0
  let securityBonus = 0
  let homeBonus = 0

  for (const tr of active) {
    if (tr.annualDelta) {
      for (let i = 0; i < 5; i++) annualDelta[i] += tr.annualDelta[i] || 0
    }
    if (tr.rentMult) rentMult *= tr.rentMult
    if (tr.uniBonus) uniBonus += tr.uniBonus
    if (tr.securityBonus) securityBonus += tr.securityBonus
    if (tr.homeBonus) homeBonus += tr.homeBonus
  }
  const job = getJobById(run?.job)
  if (job) {
    securityBonus += job.security || 0
    for (let i = 0; i < 5; i++) annualDelta[i] += job.annualDelta[i] || 0
  }
  return { annualDelta, rentMult: Math.max(0.25, Math.min(1.5, rentMult)), uniBonus, securityBonus, homeBonus }
}

export function netWorth(run) {
  return round1((run?.cash || 0) + (run?.investments || 0) + (run?.propertyValue || 0))
}

export function moveLiquidToInvest(run, amount) {
  const amt = Math.min(amount, run.cash || 0)
  if (amt <= 0) return run
  return { ...run, cash: round1((run.cash || 0) - amt), investments: round1((run.investments || 0) + amt) }
}

export function withdrawToLiquid(run, amount) {
  const amt = Math.min(amount, run.investments || 0)
  if (amt <= 0) return run
  return { ...run, investments: round1((run.investments || 0) - amt), cash: round1((run.cash || 0) + amt) }
}

export function setAssetStrategy(run, strategyId) {
  return { ...run, assetStrategy: strategyId }
}

export function spendCashToUpskill(run) {
  if ((run.cash || 0) < 4) return run
  const stats = applyDelta(run.stats, [0, 5, 0, -1, 0])
  const log = [{ year: run.birth + run.age, text: t.upskillSpent }, ...run.log]
  return recordLow({ ...run, cash: round1((run.cash || 0) - 4), stats, log })
}

export function selectJob(run, jobId) {
  const job = getJobById(jobId)
  if (!job) return run
  const log = [{ year: run.birth + run.age, text: { 'zh-HK': `你選擇了職業方向：${job.label['zh-HK']}。`, en: `You entered a new career: ${job.label.en}.` } }, ...run.log]
  const choicesHistory = [
    ...(run.choicesHistory || []),
    { year: run.birth + run.age, age: run.age, label: job.label, traitLabel: { 'zh-HK': '職業選擇', en: 'Career path' } },
  ]
  return { ...run, job: job.id, log, choicesHistory, pending: null }
}

function applyDelta(stats, delta) {
  return stats.map((value, i) => clamp(value + (delta[i] || 0)))
}

function recordLow(run) {
  if (run.stats[3] < run.lowestMental) {
    run.lowestMental = run.stats[3]
    run.burnoutYear = run.birth + run.age
  }
  return run
}

export function advance(run, random = Math.random) {
  if (run.pending || run.milestone || run.finished || run.originRevealed === false) return run
  const age = run.age + 1
  const year = run.birth + age
  const metrics = metricsAt(run.region, year)
  const isChild = age < 16
  const scale = isChild ? 0.45 : 1
  let stats = [...run.stats]
  let traits = (run.traits || []).filter(tr => !tr.expiresAge || age < tr.expiresAge)
  let scheduledEvents = [...(run.scheduledEvents || [])]
  let triggeredEvents = [...(run.triggeredEvents || [])]
  let cash = run.cash ?? 4
  let investments = run.investments ?? 0
  let propertyValue = run.propertyValue ?? 0
  let education = run.education || 'secondary'
  let jobId = run.job || null
  let isPoliticalLeader = run.isPoliticalLeader || false
  let inJailUntilAge = run.inJailUntilAge || 0
  let medicalLeaveUntilAge = run.medicalLeaveUntilAge || 0
  let disabledRetired = run.disabledRetired || false
  let burnoutCount = run.burnoutCount || 0
  let endingType = run.endingType || null
  let focus = { ...run.focus }
  const inJail = inJailUntilAge > 0 && age < inJailUntilAge
  const onMedicalLeave = medicalLeaveUntilAge > 0 && age < medicalLeaveUntilAge

  if (isChild) {
    const cFocus = run.childFocus && childFocusKeys(run.birth).includes(run.childFocus) ? run.childFocus : 'play'
    stats = applyDelta(stats, childFocusEffects[cFocus])
    if (cFocus === 'help') {
      cash = round1(cash + 0.25)
    }
  } else {
    for (const key of focusKeys) {
      const pts = (onMedicalLeave || disabledRetired) && key === 'grind' ? 0 : focus[key]
      stats = applyDelta(stats, focusEffects[key].map(value => value * pts))
    }
  }
  if (run.origin) {
    const { annualDelta } = originEffects(run.region, run.birth, run.origin)
    stats = applyDelta(stats, annualDelta.map(v => v * (isChild ? 0.65 : 1)))
  }
  const mods = traitModifiers({ ...run, age, traits, job: jobId })
  stats = applyDelta(stats, mods.annualDelta)

  let log = [...run.log]

  if (age === 16) {
    log.unshift({ year, text: t.comingOfAge })
  }

  // Adult living costs, salary into liquid assets, and investment returns
  if (!isChild) {
    const effectiveRent = metrics.rentWage.value * mods.rentMult
    stats = applyDelta(stats, [1.5 - effectiveRent / 20 - metrics.filial.value / 30, 0, age > 50 ? -1 : 0, -0.5, 0])

    if (inJail) {
      stats = applyDelta(stats, [0, 0, -0.5, -0.8, 0])
    } else if (onMedicalLeave) {
      // Forced medical leave: no salary, slow physical/mental recovery
      stats = applyDelta(stats, [-0.5, -0.5, 3.5, 2.5, 0])
    } else if (age >= 18) {
      // Annual liquid cash income & expenses once working (age >= 18)
      const job = getJobById(jobId)
      const leaderBonus = isPoliticalLeader ? 2.8 : 0
      const baseSal = ((job ? job.baseSalary + (education === 'university' ? job.uniSalaryBonus : 0) : 1.5) + leaderBonus) * (disabledRetired ? 0.45 : 1)
      const eraScale = Math.max(0.45, metrics.wageIndex.value / 65)
      const grossIncome = baseSal * eraScale * (0.75 + stats[1] / 140 + focus.grind * 0.14)
      const livingDrain = grossIncome * Math.min(0.92, (effectiveRent + metrics.filial.value + 25) / 100)
      const saveBoost = focus.save * 0.6
      cash = Math.max(0, round1(cash + grossIncome - livingDrain + saveBoost))
    }

    // Investment & property growth + financial crash exposure
    const strat = ASSET_STRATEGIES.find(s => s.id === (run.assetStrategy || 'deposit')) || ASSET_STRATEGIES[0]
    if (investments > 0) {
      if (CRASH_YEARS.includes(year) && strat.crashHit > 0) {
        investments = round1(investments * (1 - strat.crashHit))
        log.unshift({ year, text: t.investCrashHit, echo: true })
      } else {
        investments = round1(investments * (1 + strat.annualReturn))
      }
    }
    if (run.owned && propertyValue > 0) {
      const propGrowth = CRASH_YEARS.includes(year) ? -0.1 : 0.045
      propertyValue = Math.max(10, round1(propertyValue * (1 + propGrowth)))
    }
  }

  // Severe childhood/youth burnout consequence (higher vulnerability in 2000 cohort)
  if (age >= 9 && age <= 18) {
    const threshold = run.birth === 2000 ? 22 : 12
    if (stats[3] <= threshold) {
      const risk = run.birth === 2000
        ? Math.min(0.75, 0.28 + (threshold - stats[3]) * 0.04)
        : Math.min(0.35, 0.12 + (threshold - stats[3]) * 0.025)
      if (random() < risk) {
        endingType = 'youth_crisis'
        log.unshift({ year, text: t.youthCrisisLog, echo: true })
        return recordLow({
          ...run, age, stats, education, job: jobId, isPoliticalLeader, inJailUntilAge,
          medicalLeaveUntilAge, disabledRetired, burnoutCount, endingType, focus,
          cash, investments, propertyValue,
          traits, scheduledEvents, triggeredEvents, log, pending: null, milestone: false,
          finished: true
        })
      }
    }
  }

  // Adult severe burnout consequence: forced to stop working due to health/mental breakdown
  if (age >= 19 && !onMedicalLeave && !inJail && (stats[2] <= 20 || stats[3] <= 15)) {
    burnoutCount += 1
    medicalLeaveUntilAge = age + 2
    cash = Math.max(0, round1(cash - 6))
    stats = applyDelta(stats, [-4, -3, 8, 6, 0])
    // Shift energy out of grind into rest during forced recovery
    if (focus.grind > 0) {
      focus = { ...focus, rest: Math.min(3, focus.rest + focus.grind), grind: 0 }
    }
    if (burnoutCount >= 2 && !disabledRetired) {
      disabledRetired = true
      traits = [
        ...traits,
        {
          id: 'chronic_burnout',
          label: { 'zh-HK': '長期過勞・無法全職工作', en: 'Chronic burnout (reduced capacity)' },
          effectText: { 'zh-HK': '身體留下長期勞損，無法再拼命加班，收入上限大幅下降', en: 'Lasting health toll—cannot work overtime; income reduced' },
          annualDelta: [-0.5, -0.3, -0.2, 0, 0],
          expiresAge: null,
        },
      ]
      log.unshift({ year, text: t.adultBurnoutChronic, echo: true })
    } else {
      traits = [
        ...traits.filter(tr => tr.id !== 'medical_leave'),
        {
          id: 'medical_leave',
          label: { 'zh-HK': '過勞被迫停工休養', en: 'Forced medical leave' },
          effectText: { 'zh-HK': '因身心亮紅燈須停工兩年休養，期間沒有薪水並需支付醫療費', en: 'Forced off work for 2 yrs with medical bills and no salary' },
          annualDelta: [-0.3, -0.2, 1.5, 1.0, 0],
          expiresAge: age + 2,
        },
      ]
      log.unshift({ year, text: t.adultBurnoutStop, echo: true })
    }
  }

  // 2020 National Security Law consequence for players who rose as political leaders
  if (run.region === 'hk' && year === 2020 && isPoliticalLeader) {
    isPoliticalLeader = false
    traits = traits.filter(tr => tr.id !== 'political_leader')
    if (random() < 0.65) {
      inJailUntilAge = age + 3
      cash = Math.max(0, round1(cash - 10))
      jobId = 'service_gig'
      stats = applyDelta(stats, [-6, -12, -8, -10, -4])
      traits = [
        ...traits,
        {
          id: 'jailed_nsl',
          label: { 'zh-HK': '國安法下入獄服刑', en: 'Imprisoned under NSL' },
          effectText: { 'zh-HK': '服刑期間失去收入，出獄後須重新適應社會', en: 'No income during 3-year sentence; must rebuild afterward' },
          annualDelta: [-0.4, -0.4, -0.4, -0.5, 0],
          expiresAge: age + 3,
        },
      ]
      log.unshift({ year, text: t.nslJailed, echo: true })
    } else {
      stats = applyDelta(stats, [-3, -4, 0, -5, 0])
      log.unshift({ year, text: t.nslNarrowEscape, echo: true })
    }
  }

  // Fire any delayed consequences from earlier choices.
  const dueEvents = scheduledEvents.filter(ev => ev.triggerAge === age)
  if (dueEvents.length) {
    scheduledEvents = scheduledEvents.filter(ev => ev.triggerAge !== age)
    for (const ev of dueEvents) {
      stats = applyDelta(stats, ev.delta)
      if (ev.cashDelta) cash = Math.max(0, round1(cash + ev.cashDelta))
      log.unshift({ year, text: ev.text, echo: true })
    }
  }

  if (!isChild && !onMedicalLeave && !inJail && random() * 100 > Math.min(96, metrics.security.value + stats[1] / 5 + mods.securityBonus)) {
    stats = applyDelta(stats, [-3, -1, 0, -1, 0])
    cash = Math.max(0, round1(cash - 1.5))
    log.unshift({ year, text: t.jobLoss })
  }
  if (age === 18) {
    const uniChance = Math.max(5, Math.min(95, metrics.university.value * (0.7 + stats[1] / 100) + focus.study * 4 + mods.uniBonus))
    const admitted = random() * 100 < uniChance
    stats = applyDelta(stats, admitted ? [-3, 5, 0, -2, 0] : [1, -1, 0, -2, 0])
    log.unshift({ year, text: admitted ? t.admitted : t.notAdmitted })
    if (admitted) {
      education = 'university'
      traits = [
        ...traits,
        {
          id: 'university_grad',
          label: { 'zh-HK': '大學學歷紅利', en: 'University graduate' },
          effectText: { 'zh-HK': '解鎖高薪專業職位，長期提升事業與工作保障', en: 'Unlocks professional jobs; +career & +8 job security' },
          annualDelta: [0.35, 0.45, 0, 0, 0],
          securityBonus: 8,
          expiresAge: 46,
        },
      ]
    }
  }
  const shock = shocks.find(item => item.region === run.region && item.year === year)
  if (shock) {
    stats = applyDelta(stats, shock.delta)
    log.unshift({ year, text: shock.text })
  }

  const card = dilemmas.find(item => item.region === run.region && item.birth === run.birth && item.age === age)
  const histEvent = !card
    ? HISTORICAL_EVENTS.find(
        ev => ev.year === year && ev.regions.includes(run.region) && age >= ev.minAge && !triggeredEvents.includes(ev.id)
      )
    : null
  const needJobChoice =
    !card &&
    !histEvent &&
    !jobId &&
    age >= (education === 'university' ? 23 : 19)

  let pending = null
  if (card) {
    pending = { type: 'dilemma', card }
  } else if (histEvent) {
    triggeredEvents.push(histEvent.id)
    pending = { type: 'historical', event: histEvent }
  } else if (needJobChoice) {
    pending = { type: 'jobChoice' }
  } else if ([25, 40, 50, 60].includes(age)) {
    pending = { type: 'remark' }
  }

  return recordLow({
    ...run, age, stats, education, job: jobId, isPoliticalLeader, inJailUntilAge,
    medicalLeaveUntilAge, disabledRetired, burnoutCount, endingType, focus,
    cash, investments, propertyValue,
    traits, scheduledEvents, triggeredEvents, log, pending, milestone: [25, 35, 50].includes(age),
    careYears: run.careYears + (focus.family > 0 ? 1 : 0),
    finished: age >= 65 && !pending && ![25, 35, 50].includes(age)
  })
}

export function choose(run, option, random = Math.random) {
  let stats = applyDelta(run.stats, option.delta)
  let owned = run.owned
  let cash = run.cash ?? 4
  let investments = run.investments ?? 0
  let propertyValue = run.propertyValue ?? 0
  let assetStrategy = option.setStrategy || run.assetStrategy || 'deposit'
  let job = run.job || null
  let emigrated = run.emigrated || false
  let streetCount = run.streetCount || 0
  let streetOpportunities = run.streetOpportunities || 0
  let isPoliticalLeader = run.isPoliticalLeader || false
  let metLove = run.metLove || false
  let metBestFriend = run.metBestFriend || false
  let log = [{ year: run.birth + run.age, text: option.label }, ...run.log]
  let traits = [...(run.traits || [])]
  let scheduledEvents = [...(run.scheduledEvents || [])]
  let choicesHistory = [...(run.choicesHistory || [])]

  if (option.cashDelta) {
    cash = Math.max(0, round1(cash + option.cashDelta))
  }
  if (option.investDelta) {
    investments = Math.max(0, round1(investments + option.investDelta))
  }

  // Track street protest choices (1989 / 2014 / 2019)
  if (option.isStreetEvent) {
    streetOpportunities += 1
    if (option.streetProtest) {
      streetCount += 1

      // Chance to meet the love of your life or a lifelong best friend on the streets
      if (!metLove && random() < 0.35) {
        metLove = true
        stats = applyDelta(stats, [0, 0, 1, 6, 8])
        traits = [
          ...traits,
          {
            id: 'street_love',
            label: { 'zh-HK': '街頭相遇的摯愛', en: 'Love of your life' },
            effectText: { 'zh-HK': '彼此扶持，長期提升精神空間與家庭連結', en: 'Lifelong partner boosting mental bandwidth & bond' },
            annualDelta: [0, 0, 0.1, 0.5, 0.6],
            expiresAge: null,
          },
        ]
        log.unshift({ year: run.birth + run.age, text: t.metLoveLog, echo: true })
      } else if (!metBestFriend && random() < 0.45) {
        metBestFriend = true
        stats = applyDelta(stats, [0, 2, 0, 5, 4])
        traits = [
          ...traits,
          {
            id: 'street_best_friend',
            label: { 'zh-HK': '並肩同行的摯友', en: 'Lifelong best friend' },
            effectText: { 'zh-HK': '人生路上多一位互相照應的摯友，提升心境與人脈', en: 'Trusted friend lifting mental resilience & career support' },
            annualDelta: [0, 0.2, 0, 0.4, 0.2],
            expiresAge: null,
          },
        ]
        log.unshift({ year: run.birth + run.age, text: t.metBestFriendLog, echo: true })
      }

      // Become a political leader ONLY if you chose 上街 EVERY time up through 2019
      if (run.region === 'hk' && run.birth + run.age === 2019 && streetCount === streetOpportunities) {
        isPoliticalLeader = true
        cash = round1(cash + 12)
        stats = applyDelta(stats, [6, 8, 0, 4, 0])
        traits = [
          ...traits,
          {
            id: 'political_leader',
            label: { 'zh-HK': '政治領袖（疫前高薪期）', en: 'Political leader (pre-COVID boost)' },
            effectText: { 'zh-HK': '疫情前迎來短暫高薪與影響力，但二〇二〇國安法實施後面極高風險', en: 'Short-term salary & profile boost before COVID; high risk under 2020 NSL' },
            annualDelta: [1.0, 0.5, 0, 0.2, 0],
            expiresAge: run.age + 2,
          },
        ]
        log.unshift({ year: run.birth + run.age, text: t.politicalLeaderRise, echo: true })
      }
    }
  }

  // Civil servant risk when joining street protests (1989 / 2014 / 2019)
  const currentJob = getJobById(job)
  if (option.streetProtest && currentJob?.isCivilServant && option.civilServantFireChance) {
    if (random() < option.civilServantFireChance) {
      job = 'service_gig'
      stats = applyDelta(stats, [-8, -10, 0, -8, 0])
      log.unshift({ year: run.birth + run.age, text: t.civilServantFired, echo: true })
    }
  }

  // Emigration risk (1996/97 or 2019): may fail to secure a matching job overseas
  if (option.emigrateRisk) {
    emigrated = true
    if (random() < option.emigrateRisk) {
      job = 'service_gig'
      stats = applyDelta(stats, [-4, -8, 0, -4, 0])
      log.unshift({ year: run.birth + run.age, text: t.emigrateNoJob, echo: true })
    } else {
      log.unshift({ year: run.birth + run.age, text: t.emigrateFoundJob, echo: true })
    }
  }

  // Attach persistent life-path trait & optional delayed follow-up consequence
  if (option.trait) {
    const tr = {
      id: option.trait.id,
      label: option.trait.label,
      effectText: option.trait.effectText,
      annualDelta: option.trait.annualDelta,
      rentMult: option.trait.rentMult,
      uniBonus: option.trait.uniBonus,
      securityBonus: option.trait.securityBonus,
      homeBonus: option.trait.homeBonus,
      expiresAge: option.trait.duration ? run.age + option.trait.duration : null,
    }
    traits = [...traits.filter(item => item.id !== tr.id), tr]
    if (option.trait.followup) {
      scheduledEvents.push({
        triggerAge: run.age + option.trait.followup.afterYears,
        text: option.trait.followup.text,
        delta: option.trait.followup.delta,
        cashDelta: option.trait.followup.cashDelta || 0,
      })
    }
    choicesHistory.push({
      year: run.birth + run.age,
      age: run.age,
      label: option.label,
      traitLabel: option.trait.label,
    })
  }

  if (option.homeChance && !owned) {
    const metrics = metricsAt(run.region, run.birth + run.age)
    const { homeBonus: originHomeBonus } = originEffects(run.region, run.birth, run.origin)
    const { homeBonus: traitHomeBonus } = traitModifiers({ ...run, traits, job })
    const cashBonus = cash >= 25 ? 0.14 : cash >= 12 ? 0.06 : -0.05
    const baseChance = option.homeChance * Math.min(1.3, (stats[0] + stats[1]) / 100) * (10 / metrics.priceIncome.value)
    const chance = Math.max(0.05, Math.min(0.95, baseChance + originHomeBonus + traitHomeBonus + cashBonus))
    owned = random() < chance
    log.unshift({ year: run.birth + run.age, text: owned ? t.homeSuccess : t.homeFail })
    if (owned) {
      const deposit = Math.min(cash, Math.max(8, round1(metrics.priceIndex.value * 0.25)))
      cash = Math.max(0, round1(cash - deposit))
      propertyValue = Math.max(40, round1(metrics.priceIndex.value * 1.1))
      traits = [
        ...traits.filter(item => item.id !== 'owned_home'),
        {
          id: 'owned_home',
          label: { 'zh-HK': '自置居所（免受加租）', en: 'Homeowner (rent-shielded)' },
          effectText: { 'zh-HK': '大幅減低往後每年的住屋租金壓力', en: 'Cuts ongoing rent drag by 60%' },
          annualDelta: [0, 0, 0, 0.3, 0.2],
          expiresAge: null,
        },
      ]
    }
  }
  return recordLow({
    ...run, stats, owned, cash, investments, propertyValue, assetStrategy, job, emigrated,
    streetCount, streetOpportunities, isPoliticalLeader, metLove, metBestFriend,
    traits, scheduledEvents, choicesHistory, log,
    careYears: run.careYears + (option.care && !run.focus.family ? 1 : 0),
    pending: null
  })
}
