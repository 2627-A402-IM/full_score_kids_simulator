import eraData from '../data/eraData.json'
import dilemmas from '../data/dilemmas.json'
import originData from '../data/originData.json'
import { shocks, t } from '../i18n/translations'

export const statKeys = ['finances', 'career', 'health', 'mental', 'bond']
export const focusKeys = ['grind', 'study', 'save', 'family', 'rest']
export const originKeys = ['economy', 'structure', 'parenting', 'belief']

const focusEffects = {
  grind: [2, 1, -1.5, -2, -0.5],
  study: [-1, 2, -0.5, -1.5, 0],
  save: [1.5, 0, 0, -0.5, -0.5],
  family: [-1, -0.5, -0.5, -0.5, 2],
  rest: [-0.5, -0.5, 2, 2, 0.5]
}
const clamp = value => Math.max(0, Math.min(100, value))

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
  return {
    region, ownBirth, birth, age: 0, stats, origin, originRevealed: false,
    traits: [], scheduledEvents: [], choicesHistory: [],
    focus: { grind: 0, study: 1, save: 0, family: 1, rest: 1 },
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
  return { annualDelta, rentMult: Math.max(0.25, Math.min(1.5, rentMult)), uniBonus, securityBonus, homeBonus }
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

  for (const key of focusKeys) {
    stats = applyDelta(stats, focusEffects[key].map(value => value * run.focus[key] * scale))
  }
  // Family background (出身) exerts a persistent, subtle structural nudge each year.
  if (run.origin) {
    const { annualDelta } = originEffects(run.region, run.birth, run.origin)
    stats = applyDelta(stats, annualDelta.map(v => v * (isChild ? 0.65 : 1)))
  }
  // Active traits from past choices shape annual growth, rent burden, and job security.
  const mods = traitModifiers({ ...run, age, traits })
  stats = applyDelta(stats, mods.annualDelta)

  let log = [...run.log]

  if (age === 16) {
    log.unshift({ year, text: t.comingOfAge })
  }

  // Adult living costs, rent, filial allowance, and job insecurity start at age 16.
  if (!isChild) {
    const effectiveRent = metrics.rentWage.value * mods.rentMult
    stats = applyDelta(stats, [1.5 - effectiveRent / 20 - metrics.filial.value / 30, 0, age > 50 ? -1 : 0, -0.5, 0])
  }

  // Fire any delayed consequences from earlier choices.
  const dueEvents = scheduledEvents.filter(ev => ev.triggerAge === age)
  if (dueEvents.length) {
    scheduledEvents = scheduledEvents.filter(ev => ev.triggerAge !== age)
    for (const ev of dueEvents) {
      stats = applyDelta(stats, ev.delta)
      log.unshift({ year, text: ev.text, echo: true })
    }
  }

  if (!isChild && random() * 100 > Math.min(96, metrics.security.value + stats[1] / 5 + mods.securityBonus)) {
    stats = applyDelta(stats, [-3, -1, 0, -1, 0])
    log.unshift({ year, text: t.jobLoss })
  }
  if (age === 18) {
    const uniChance = Math.max(5, Math.min(95, metrics.university.value * (0.7 + stats[1] / 100) + run.focus.study * 4 + mods.uniBonus))
    const admitted = random() * 100 < uniChance
    stats = applyDelta(stats, admitted ? [-3, 5, 0, -2, 0] : [1, -1, 0, -2, 0])
    log.unshift({ year, text: admitted ? t.admitted : t.notAdmitted })
    if (admitted) {
      traits = [
        ...traits,
        {
          id: 'university_grad',
          label: { 'zh-HK': '大學學歷紅利', en: 'University graduate' },
          effectText: { 'zh-HK': '長期提升事業與工作保障', en: 'Long-term career & +8 job security' },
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
  const pending = card ? { type: 'dilemma', card } : [25, 40, 50, 60].includes(age) ? { type: 'remark' } : null
  return recordLow({
    ...run, age, stats, traits, scheduledEvents, log, pending, milestone: [25, 35, 50].includes(age),
    careYears: run.careYears + (run.focus.family > 0 ? 1 : 0),
    finished: age >= 65 && !pending && ![25, 35, 50].includes(age)
  })
}

export function choose(run, option, random = Math.random) {
  let stats = applyDelta(run.stats, option.delta)
  let owned = run.owned
  let log = [{ year: run.birth + run.age, text: option.label }, ...run.log]
  let traits = [...(run.traits || [])]
  let scheduledEvents = [...(run.scheduledEvents || [])]
  let choicesHistory = [...(run.choicesHistory || [])]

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
    const { homeBonus: traitHomeBonus } = traitModifiers({ ...run, traits })
    const baseChance = option.homeChance * Math.min(1.3, (stats[0] + stats[1]) / 100) * (10 / metrics.priceIncome.value)
    const chance = Math.max(0.05, Math.min(0.95, baseChance + originHomeBonus + traitHomeBonus))
    owned = random() < chance
    log.unshift({ year: run.birth + run.age, text: owned ? t.homeSuccess : t.homeFail })
    if (owned) {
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
  return recordLow({ ...run, stats, owned, traits, scheduledEvents, choicesHistory, log, careYears: run.careYears + (option.care && !run.focus.family ? 1 : 0), pending: null })
}
