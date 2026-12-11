import { useEffect, useRef } from 'react'
import { PixelCanvas } from './PixelCanvas'
import { drawLifeScene, isShockYear } from '../pixel/scenes'
import { getDominantFocus, getLifeStage, getMood } from '../pixel/sprites'

export function LifeStage({ run, lang, label, text }) {
  const year = run.birth + run.age
  const stage = getLifeStage(run.age)
  const isChild = run.age < 16
  const childMode = run.childFocus || 'play'
  const activity = isChild
    ? (childMode === 'study' ? 'study' : childMode === 'help' ? 'family' : 'rest')
    : getDominantFocus(run.focus)
  const mood = getMood(run.stats)
  const shock = isShockYear(run.region, year)

  // Floating stat-change particles stored in a ref so canvas renders at zero React re-render cost
  const particlesRef = useRef([])
  const prevStatsRef = useRef(run.stats)
  const prevOwnedRef = useRef(run.owned)

  useEffect(() => {
    const prev = prevStatsRef.current
    const next = run.stats
    const spawned = []
    if (next[0] - prev[0] >= 1.5) spawned.push({ icon: 'coin', x: 74, y: 46, vy: -0.6, ttl: 16 })
    if (next[1] - prev[1] >= 1.5) spawned.push({ icon: 'book', x: 84, y: 44, vy: -0.55, ttl: 16 })
    if (next[3] - prev[3] >= 1.5) spawned.push({ icon: 'star', x: 68, y: 42, vy: -0.5, ttl: 16 })
    if (next[4] - prev[4] >= 1.5) spawned.push({ icon: 'heart', x: 88, y: 42, vy: -0.55, ttl: 16 })
    if (next[2] - prev[2] <= -2 || next[3] - prev[3] <= -2.5) {
      spawned.push({ icon: 'bolt', x: 78, y: 38, vy: -0.45, ttl: 14 })
    }
    if (run.owned && !prevOwnedRef.current) {
      spawned.push({ icon: 'house', x: 24, y: 34, vy: -0.5, ttl: 24 })
    }
    if (spawned.length) {
      particlesRef.current = [...particlesRef.current, ...spawned].slice(-8)
    }
    prevStatsRef.current = next
    prevOwnedRef.current = run.owned
  }, [run.stats, run.owned, run.age])

  // Trigger live redraw only on major life stage transitions, ownership change, or shock years
  const drawKey = `${run.region}-${run.birth}-${stage}-${run.owned ? 'own' : 'rent'}-${shock ? year : 'calm'}`
  const latestLog = run.log[0]
  const activeFocusForScene = isChild
    ? { grind: 0, study: childMode === 'study' ? 1 : 0, save: 0, family: childMode === 'help' ? 1 : 0, rest: childMode === 'play' ? 1 : 0 }
    : run.focus

  return (
    <section className="panel stage-panel">
      <div className="section-title">
        <h2>{label('liveScene')}</h2>
        <span className="stage-year-tag">
          {year} · {label(`stage_${stage}`)}
        </span>
      </div>

      <div className={`stage-frame ${shock ? 'is-shock' : ''}`}>
        <PixelCanvas
          width={160}
          height={84}
          drawKey={drawKey}
          fps={8}
          ariaLabel={`${year} ${label(`stage_${stage}`)}`}
          draw={(ctx, frame) => {
            // Advance particle positions smoothly
            particlesRef.current = particlesRef.current
              .map(pt => ({ ...pt, y: pt.y + pt.vy, ttl: pt.ttl - 1 }))
              .filter(pt => pt.ttl > 0)

            drawLifeScene(
              ctx,
              {
                region: run.region,
                age: run.age,
                year,
                stats: run.stats,
                focus: activeFocusForScene,
                owned: run.owned,
                particles: particlesRef.current,
              },
              frame
            )
          }}
        />
        <div className="stage-badges">
          <span className="badge">{isChild ? label(`child_${childMode}`) : label(activity)}</span>
          <span className={`badge mood-${mood}`}>{label(`mood_${mood}`)}</span>
          <span className={`badge ${run.owned ? 'badge-owned' : ''}`}>
            {label(run.owned ? 'housingOwned' : 'housingRent')}
          </span>
          {shock && <span className="badge badge-shock">{label('eraShock')}</span>}
          {run.inJailUntilAge > 0 && run.age < run.inJailUntilAge && (
            <span className="badge badge-shock">{label('jailedBadge')}</span>
          )}
          {run.medicalLeaveUntilAge > 0 && run.age < run.medicalLeaveUntilAge && (
            <span className="badge badge-shock">{label('medicalLeaveBadge')}</span>
          )}
        </div>
      </div>

      {latestLog ? (
        <div className="stage-ticker">
          <time>{latestLog.year}</time>
          <p>{text(latestLog.text)}</p>
        </div>
      ) : (
        <p className="hint stage-caption">{label('sceneHint')}</p>
      )}
    </section>
  )
}
