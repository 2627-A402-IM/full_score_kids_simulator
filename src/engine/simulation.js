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

export function newRun(region, ownBirth, customOrigin = null, random = Math.random) {
  const birth = ownBirth === 1965 ? 2000 : 1965
  const origin = customOrigin || rollOrigin(region, birth, random)
  const { initDelta } = originEffects(region, birth, origin)
  const stats = applyDelta([50, 45, 70, 65, 60], initDelta)
  return {
    region, ownBirth, birth, age: 16, stats, origin, originRevealed: false,
    focus: { grind: 1, study: 1, save: 0, family: 0, rest: 1 },
    log: [], owned: false, careYears: 0, lowestMental: stats[3], burnoutYear: birth + 16,
    pending: null, milestone: false, finished: false
  }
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
  let stats = [...run.stats]
  for (const key of focusKeys) {
    stats = applyDelta(stats, focusEffects[key].map(value => value * run.focus[key]))
  }
  // Family background (出身) exerts a persistent, subtle structural nudge each year.
  if (run.origin) {
    const { annualDelta } = originEffects(run.region, run.birth, run.origin)
    stats = applyDelta(stats, annualDelta)
  }
  // Living costs and insecurity make the same effort yield different outcomes across eras.
  stats = applyDelta(stats, [1.5 - metrics.rentWage.value / 20 - metrics.filial.value / 30, 0, age > 50 ? -1 : 0, -0.5, 0])
  let log = [...run.log]
  if (random() * 100 > metrics.security.value + stats[1] / 5) {
    stats = applyDelta(stats, [-3, -1, 0, -1, 0])
    log.unshift({ year, text: t.jobLoss })
  }
  if (age === 18) {
    const admitted = random() * 100 < Math.min(95, metrics.university.value * (0.7 + stats[1] / 100) + run.focus.study * 4)
    stats = applyDelta(stats, admitted ? [-3, 5, 0, -2, 0] : [1, -1, 0, -2, 0])
    log.unshift({ year, text: admitted ? t.admitted : t.notAdmitted })
  }
  const shock = shocks.find(item => item.region === run.region && item.year === year)
  if (shock) {
    stats = applyDelta(stats, shock.delta)
    log.unshift({ year, text: shock.text })
  }
  const card = dilemmas.find(item => item.region === run.region && item.birth === run.birth && item.age === age)
  const pending = card ? { type: 'dilemma', card } : [25, 40, 50, 60].includes(age) ? { type: 'remark' } : null
  return recordLow({
    ...run, age, stats, log, pending, milestone: [25, 35, 50].includes(age),
    careYears: run.careYears + (run.focus.family > 0 ? 1 : 0),
    finished: age >= 65 && !pending && ![25, 35, 50].includes(age)
  })
}

export function choose(run, option, random = Math.random) {
  let stats = applyDelta(run.stats, option.delta)
  let owned = run.owned
  let log = [{ year: run.birth + run.age, text: option.label }, ...run.log]
  if (option.homeChance && !owned) {
    const metrics = metricsAt(run.region, run.birth + run.age)
    const { homeBonus } = originEffects(run.region, run.birth, run.origin)
    const baseChance = option.homeChance * Math.min(1.3, (stats[0] + stats[1]) / 100) * (10 / metrics.priceIncome.value)
    const chance = Math.max(0.05, Math.min(0.95, baseChance + homeBonus))
    owned = random() < chance
    log.unshift({ year: run.birth + run.age, text: owned ? t.homeSuccess : t.homeFail })
  }
  return recordLow({ ...run, stats, owned, log, careYears: run.careYears + (option.care && !run.focus.family ? 1 : 0), pending: null })
}
