import { useState } from 'react'
import { ArrowRight, Dices } from 'lucide-react'
import originData from '../data/originData.json'
import { originEffects, resolveOrigin, statKeys } from '../engine/simulation'
import { PixelCanvas } from './PixelCanvas'
import { drawEventScene } from '../pixel/scenes'

function formatDelta(val) {
  return val > 0 ? `+${val}` : `${val}`
}

export function OriginRevealModal({ run, label, text, onReroll, onAccept }) {
  const resolved = resolveOrigin(run.region, run.birth, run.origin)
  if (!resolved) return null
  const { initDelta, homeBonus } = originEffects(run.region, run.birth, run.origin)
  const sources = originData.sources[run.region] || []
  const originKey = Object.values(run.origin).join('-')

  return (
    <div className="overlay">
      <div className="modal origin-modal" role="dialog" aria-modal="true" aria-labelledby="origin-title">
        <p className="eyebrow">
          {label('originEyebrow')} / {label(run.region)} · {run.birth}
        </p>
        <div className="modal-art">
          <PixelCanvas
            width={128}
            height={56}
            drawKey={`origin-${run.region}-${run.birth}-${originKey}`}
            fps={8}
            ariaLabel={label('originTitle')}
            draw={(ctx, frame) =>
              drawEventScene(
                ctx,
                'origin',
                { region: run.region, year: run.birth + 16, age: 16, birth: run.birth, origin: run.origin },
                frame
              )
            }
          />
        </div>
        <h2 id="origin-title">{label('originTitle')}</h2>
        <p className="origin-intro">{label('originIntro')}</p>

        <div className="origin-grid">
          {resolved.map(({ key, dimLabel, option, prob }) => (
            <div className="origin-item" key={key}>
              <div className="origin-item-head">
                <span>{text(dimLabel)}</span>
                <em title={label('originProbTip')}>{prob}%</em>
              </div>
              <strong>{text(option.label)}</strong>
              <p>{text(option.desc)}</p>
            </div>
          ))}
        </div>

        <div className="origin-impacts">
          <span className="origin-impact-label">{label('originImpact')}</span>
          <div className="origin-chips">
            {statKeys.map((k, i) =>
              initDelta[i] !== 0 ? (
                <span key={k} className={`chip ${initDelta[i] > 0 ? 'pos' : 'neg'}`}>
                  {label(k)} {formatDelta(initDelta[i])}
                </span>
              ) : null
            )}
            {homeBonus !== 0 && (
              <span className={`chip ${homeBonus > 0 ? 'pos' : 'neg'}`}>
                {label('homeSupport')} {homeBonus > 0 ? `+${Math.round(homeBonus * 100)}%` : `${Math.round(homeBonus * 100)}%`}
              </span>
            )}
          </div>
        </div>

        <div className="origin-actions">
          <button className="secondary" onClick={onReroll}>
            <Dices size={16} /> {label('originReroll')}
          </button>
          <button className="primary" onClick={onAccept}>
            {label('originAccept')} <ArrowRight size={16} />
          </button>
        </div>

        <details className="origin-sources">
          <summary>{label('originSourcesToggle')}</summary>
          <p className="hint">{text(originData.note)}</p>
          <ul>
            {sources.map((src, i) => (
              <li key={i}>
                <a href={src.url} target="_blank" rel="noreferrer">
                  {text(src.label)} ↗
                </a>
              </li>
            ))}
          </ul>
        </details>
      </div>
    </div>
  )
}

export function OriginPanel({ run, label, text }) {
  const [showSources, setShowSources] = useState(false)
  const resolved = resolveOrigin(run.region, run.birth, run.origin)
  if (!resolved) return null
  const sources = originData.sources[run.region] || []

  return (
    <section className="panel origin-panel">
      <div className="section-title">
        <h2>{label('originPanel')}</h2>
        <span>00</span>
      </div>
      <div className="origin-list">
        {resolved.map(({ key, dimLabel, option, prob }) => (
          <div className="origin-row" key={key}>
            <span>{text(dimLabel)}</span>
            <strong>
              {text(option.label)} <small>({prob}%)</small>
            </strong>
          </div>
        ))}
      </div>
      <button className="text-button origin-ref-btn" onClick={() => setShowSources(v => !v)}>
        {showSources ? label('hideOriginRef') : label('showOriginRef')}
      </button>
      {showSources && (
        <div className="origin-ref-box">
          <p className="hint">{text(originData.note)}</p>
          <div className="origin-ref-links">
            {sources.map((src, i) => (
              <a key={i} href={src.url} target="_blank" rel="noreferrer">
                {text(src.label)} ↗
              </a>
            ))}
          </div>
        </div>
      )}
    </section>
  )
}
