import { ASSET_STRATEGIES, getJobById } from '../data/careerData'
import { netWorth } from '../engine/simulation'

export function AssetsPanel({
  run,
  lang,
  label,
  text,
  onInvest,
  onWithdraw,
  onStrategy,
  onUpskill,
}) {
  const unit = run.region === 'hk'
    ? (lang === 'zh-HK' ? '萬 HKD' : '×10k HKD')
    : (lang === 'zh-HK' ? '萬 RMB' : '×10k RMB')
  const job = getJobById(run.job)
  const total = netWorth(run)
  const cash = run.cash ?? 0
  const investments = run.investments ?? 0
  const property = run.propertyValue ?? 0
  const canPlan = run.age >= 16

  return (
    <section className="panel assets-panel">
      <div className="section-title">
        <h2>{label('assetsPanel')}</h2>
        <span>{total} {unit}</span>
      </div>

      <div className="career-meta">
        <div>
          <span>{label('educationLabel')}</span>
          <strong>{label(run.education === 'university' ? 'eduUni' : 'eduSec')}</strong>
        </div>
        <div>
          <span>{label('jobLabel')}</span>
          <strong>
            {job ? text(job.label) : label(run.age < 19 ? 'jobStudent' : 'jobUnassigned')}
          </strong>
        </div>
      </div>

      <div className="assets-grid">
        <div className="asset-box">
          <span>{label('liquidAssets')}</span>
          <strong>{cash} <small>{unit}</small></strong>
        </div>
        <div className="asset-box">
          <span>{label('investAssets')}</span>
          <strong>{investments} <small>{unit}</small></strong>
        </div>
        <div className="asset-box">
          <span>{label('propertyAssets')}</span>
          <strong>{property} <small>{unit}</small></strong>
        </div>
      </div>

      {canPlan ? (
        <div className="asset-planner">
          <div className="asset-strategy-row">
            {ASSET_STRATEGIES.map(s => (
              <button
                key={s.id}
                className={(run.assetStrategy || 'deposit') === s.id ? 'active' : ''}
                onClick={() => onStrategy(s.id)}
                title={text(s.desc)}
              >
                {text(s.label)}
              </button>
            ))}
          </div>
          <div className="asset-actions">
            <button onClick={() => onInvest(5)} disabled={cash < 5}>
              {label('invest5')}
            </button>
            <button onClick={() => onWithdraw(5)} disabled={investments < 5}>
              {label('withdraw5')}
            </button>
            <button onClick={onUpskill} disabled={cash < 4}>
              {label('upskillBtn')}
            </button>
          </div>
          <p className="hint asset-hint">
            {text((ASSET_STRATEGIES.find(s => s.id === (run.assetStrategy || 'deposit')) || ASSET_STRATEGIES[0]).desc)}
          </p>
        </div>
      ) : (
        <p className="hint asset-hint">{label('assetsChildHint')}</p>
      )}
    </section>
  )
}
