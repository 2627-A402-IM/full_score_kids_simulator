import eraData from '../data/eraData.json'
import dilemmas from '../data/dilemmas.json'
import { shocks, t } from '../i18n/translations'

export const statKeys = ['finances', 'career', 'health', 'mental', 'bond']
export const focusKeys = ['grind', 'study', 'save', 'family', 'rest']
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

export function newRun(region, ownBirth) {
  const birth = ownBirth === 1965 ? 2000 : 1965
  return {
    region, ownBirth, birth, age: 16, stats: [50, 45, 70, 65, 60],
    focus: { grind: 1, study: 1, save: 0, family: 0, rest: 1 },
    log: [], owned: false, careYears: 0, lowestMental: 65, burnoutYear: birth + 16,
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
  if (run.pending || run.milestone || run.finished) return run
  const age = run.age + 1
  const year = run.birth + age
  const metrics = metricsAt(run.region, year)
  let stats = [...run.stats]
  for (const key of focusKeys) {
    stats = applyDelta(stats, focusEffects[key].map(value => value * run.focus[key]))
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
    const chance = option.homeChance * Math.min(1.3, (stats[0] + stats[1]) / 100) * (10 / metrics.priceIncome.value)
    owned = random() < chance
    log.unshift({ year: run.birth + run.age, text: owned ? t.homeSuccess : t.homeFail })
  }
  return recordLow({ ...run, stats, owned, log, careYears: run.careYears + (option.care && !run.focus.family ? 1 : 0), pending: null })
}
