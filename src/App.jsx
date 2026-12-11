import { useEffect, useState } from 'react'
import { ArrowRight, Pause, Play, RotateCcw, Minus, Plus, Copy } from 'lucide-react'
import eraData from './data/eraData.json'
import { t, remarks } from './i18n/translations'
import {
  activeTraits, advance, childFocusKeys, choose, focusKeys, metricsAt, moveLiquidToInvest, netWorth,
  newRun, resolveOrigin, selectJob, setAssetStrategy, spendCashToUpskill, statKeys, withdrawToLiquid
} from './engine/simulation'
import { getAvailableJobs } from './data/careerData'
import { PixelCanvas } from './components/PixelCanvas'
import { LifeStage } from './components/LifeStage'
import { OriginPanel, OriginRevealModal } from './components/OriginCard'
import { AssetsPanel } from './components/AssetsPanel'
import { classifyDilemma, drawEventScene, drawOnboardingScene, drawReportScene } from './pixel/scenes'

const STORAGE = 'between-generations-run-v1'
const HISTORY = 'between-generations-previous-v1'
const read = key => {
  try { return JSON.parse(localStorage.getItem(key)) } catch { return null }
}
const write = (key, value) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* Storage is optional. */ }
}

function App() {
  const [lang, setLang] = useState(() => read('between-generations-language') || 'zh-HK')
  const [region, setRegion] = useState('hk')
  const [birth, setBirth] = useState(1965)
  const [run, setRun] = useState(null)
  const [saved, setSaved] = useState(() => read(STORAGE))
  const [previous, setPrevious] = useState(() => read(HISTORY))
  const [playing, setPlaying] = useState(false)
  const [speed, setSpeed] = useState(1)
  const [copied, setCopied] = useState(false)
  const text = value => value?.[lang] || ''
  const label = key => text(t[key])

  useEffect(() => { write('between-generations-language', lang); document.documentElement.lang = lang }, [lang])
  useEffect(() => { if (run) { write(STORAGE, run); setSaved(run) } }, [run])
  useEffect(() => {
    if (!playing || !run || run.pending || run.milestone || run.finished || run.originRevealed === false) return
    const timer = setInterval(() => setRun(current => advance(current)), 1800 / speed)
    return () => clearInterval(timer)
  }, [playing, speed, run?.pending, run?.milestone, run?.finished, run?.originRevealed])
  useEffect(() => { if (run?.pending || run?.milestone || run?.finished || run?.originRevealed === false) setPlaying(false) }, [run?.pending, run?.milestone, run?.finished, run?.originRevealed])
  useEffect(() => {
    if (run?.finished) {
      const old = read(HISTORY)
      if (!old || old.id !== `${run.birth}-${run.region}-${run.burnoutYear}-${run.careYears}`) {
        setPrevious(old)
        write(HISTORY, { id: `${run.birth}-${run.region}-${run.burnoutYear}-${run.careYears}`, region: run.region, birth: run.birth, owned: run.owned, careYears: run.careYears })
      }
    }
  }, [run?.finished])

  const begin = () => { setRun(newRun(region, birth)); setPlaying(false) }
  const rerollOrigin = () => setRun(current => newRun(current.region, current.birth))
  const acceptOrigin = () => setRun(current => ({ ...current, originRevealed: true }))
  const changeFocus = (key, amount) => setRun(current => {
    const used = Object.values(current.focus).reduce((a, b) => a + b, 0)
    if (current.focus[key] + amount < 0 || (amount > 0 && used >= 3)) return current
    return { ...current, focus: { ...current.focus, [key]: current.focus[key] + amount } }
  })
  const completeMilestone = () => setRun(current => ({ ...current, milestone: false, finished: current.age >= 65 }))
  const respond = (labelKey, delta, trait) => setRun(current => choose(current, { label: t[labelKey], delta, trait }))
  const currentMetrics = run && metricsAt(run.region, run.birth + run.age)
  const currentPaths = run ? activeTraits(run) : []
  const resolvedOrigin = run?.origin ? resolveOrigin(run.region, run.birth, run.origin) : null
  const originLine = resolvedOrigin ? `${label('originSummaryLabel')}: ${resolvedOrigin.map(r => text(r.option.label)).join(' · ')}` : ''
  const summary = run && `${label('report')} · ${label(run.region)} · ${run.birth}${originLine ? `\n${originLine}` : ''}\n${label(run.owned ? 'owned' : 'notOwned')} · ${label('burnout')}: ${run.burnoutYear} · ${label('caregiving')}: ${run.careYears}\n${label('priceIncome')}: ${metricsAt(run.region, run.birth + 25).priceIncome.value}× (${label('estimate')})\n${run.region === 'hk' ? 'https://www.rvd.gov.hk/en/publications/' : 'https://www.stats.gov.cn/english/'}\n${label(run.ownBirth === 1965 ? 'askChild' : 'askParent')}`
  const copySummary = async () => {
    try { await navigator.clipboard.writeText(summary); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch { setCopied(false) }
  }

  return <div className="app">
    <header className="topbar"><div className="top-inner"><button className="wordmark" onClick={() => { setRun(null); setPlaying(false) }}>{label('brand')}<span> / 兩代之間</span></button><div className="top-right"><span>{label(run?.region || region)}</span><div className="language-toggle"><button className={lang === 'zh-HK' ? 'active' : ''} onClick={() => setLang('zh-HK')}>繁/廣</button><button className={lang === 'en' ? 'active' : ''} onClick={() => setLang('en')}>EN</button></div></div></div></header>
    {!run ? <main className="onboarding">
      <div className="hero">
        <p className="eyebrow">{label('kicker')}</p>
        <h1>{label('title')}<span>.</span></h1>
        <p className="lead">{label('intro')}</p>
        <div className="hero-diorama">
          <PixelCanvas
            width={160}
            height={64}
            drawKey={`onboard-${region}-${birth}`}
            fps={8}
            ariaLabel={`${label(region)} 1965 - 2000`}
            draw={(ctx, frame) => drawOnboardingScene(ctx, { region, birth }, frame)}
          />
          <p className="hint">{label('dioramaCaption')}</p>
        </div>
        <div className="hero-rule"><span>1965</span><span>↔</span><span>2000</span></div>
      </div>
      <section className="setup">
        <div className="field"><p className="field-label"><span>01</span> {label('language')}</p><div className="choices"><button className={lang === 'zh-HK' ? 'selected' : ''} onClick={() => setLang('zh-HK')}>繁體中文 / 廣東話</button><button className={lang === 'en' ? 'selected' : ''} onClick={() => setLang('en')}>English</button></div></div>
        <div className="field"><p className="field-label"><span>02</span> {label('region')}</p><div className="choices"><button className={region === 'hk' ? 'selected' : ''} onClick={() => setRegion('hk')}>{label('hk')}</button><button className={region === 'cn_urban' ? 'selected' : ''} onClick={() => setRegion('cn_urban')}>{label('cn_urban')}</button></div></div>
        <div className="field"><p className="field-label"><span>03</span> {label('generation')}</p><div className="choices"><button className={birth === 1965 ? 'selected' : ''} onClick={() => setBirth(1965)}>{label('parent')} <small>1965</small></button><button className={birth === 2000 ? 'selected' : ''} onClick={() => setBirth(2000)}>{label('child')} <small>2000</small></button></div><p className="hint">{label('swap')}</p></div>
        <button className="primary wide" onClick={begin}>{label('start')} <ArrowRight size={18}/></button>
        {saved && !saved.finished && <button className="text-button" onClick={() => { setRun(saved); setPlaying(false) }}>{label('resume')} →</button>}
      </section>
    </main> : run.finished && run.endingType === 'youth_crisis' ? <main className="report-page">
      <p className="eyebrow">{label('youthCrisisEyebrow')} / {label(run.region)}</p>
      <h1>{run.birth} — {run.birth + run.age} ({run.age} {label('age')})</h1>
      <p className="lead">{label('youthCrisisLead')}</p>
      {originLine && <p className="report-origin-line">{originLine}</p>}
      <section className="crisis-box">
        <p className="eyebrow">{label('youthCrisisStatsTitle')}</p>
        <div className="crisis-figures">
          <div><span>2024</span><strong>0.9</strong><small>/ 100,000 (6 cases)</small></div>
          <div><span>2025</span><strong>2.9</strong><small>/ 100,000 (15 cases)</small></div>
        </div>
        <p>{label('youthCrisisStatsBody')}</p>
        <div className="crisis-links">
          <a href="https://csrp.hku.hk/" target="_blank" rel="noreferrer">HKU CSRP ↗</a>
          <a href="https://hongkongfp.com/2026/09/11/suicide-rate-among-children-under-15-tripled-last-year-as-reseachers-urge-schools-and-media-to-do-better/" target="_blank" rel="noreferrer">HKFP (2026) ↗</a>
          <a href="https://www.scmp.com/news/hong-kong/health-environment/article/3370055/60-hong-kongs-suspected-student-suicides-involved-children-aged-15-or-below" target="_blank" rel="noreferrer">SCMP ↗</a>
        </div>
      </section>
      <section className="helpline-box">
        <p className="eyebrow">{label('youthCrisisHelplineTitle')}</p>
        <p>{label('youthCrisisHelplineHK')}</p>
        <p>{label('youthCrisisHelplineCN')}</p>
      </section>
      <div className="actions"><button className="primary" onClick={() => { setRun(null); setPlaying(false) }}><RotateCcw size={16}/> {label('restart')}</button></div>
    </main> : run.finished ? <main className="report-page">
      <p className="eyebrow">{label('report')} / {label(run.region)}</p><h1>{run.birth} — {run.birth + 65}</h1><p className="lead">{label('reportIntro')}</p>
      <div className="report-portrait">
        <PixelCanvas
          width={160}
          height={68}
          drawKey={`report-${run.region}-${run.birth}-${run.owned}`}
          fps={8}
          ariaLabel={label('portraitTitle')}
          draw={(ctx, frame) => drawReportScene(ctx, run, frame)}
        />
        <span className="hint">{label('portraitTitle')} · {run.birth + 65}</span>
      </div>
      {originLine && <p className="report-origin-line">{originLine}</p>}
      <div className="report-grid">
        <div><span>01</span><strong>{label(run.owned ? 'owned' : 'notOwned')}</strong><p>{label('netWorthLabel')}: {netWorth(run)} {run.region === 'hk' ? (lang === 'zh-HK' ? '萬 HKD' : '×10k HKD') : (lang === 'zh-HK' ? '萬 RMB' : '×10k RMB')}</p></div>
        <div><span>02</span><strong>{run.burnoutYear}</strong><p>{label('burnout')}</p></div>
        <div><span>03</span><strong>{run.careYears}</strong><p>{label('caregiving')}</p></div>
      </div>
      {run.choicesHistory?.length > 0 && (
        <section className="report-turning-points">
          <p className="eyebrow">{label('turningPoints')}</p>
          <div className="turning-list">
            {run.choicesHistory.map((item, idx) => (
              <div className="turning-row" key={idx}>
                <time>{item.year} ({item.age})</time>
                <div><strong>{text(item.label)}</strong><span>{text(item.traitLabel)}</span></div>
              </div>
            ))}
          </div>
        </section>
      )}
      <section className="report-section"><p className="eyebrow">{label('pressure')}</p><h2>{metricsAt(run.region, run.birth + 25).priceIncome.value}×</h2><p>{label('pressureText')} <span className="muted">{label('estimate')}</span></p><a href={run.region === 'hk' ? 'https://www.rvd.gov.hk/en/publications/' : 'https://www.stats.gov.cn/english/'} target="_blank" rel="noreferrer">{label('source')} ↗</a></section>
      <section className="quote-section"><p className="eyebrow">{label('question')}</p><blockquote>{label(run.ownBirth === 1965 ? 'askChild' : 'askParent')}</blockquote></section>
      {previous && <p className="hint">{label('previous')}: {label(previous.region)} · {previous.birth} · {label(previous.owned ? 'owned' : 'notOwned')} · {label('caregiving')}: {previous.careYears}</p>}
      <div className="actions"><button className="primary" onClick={copySummary}><Copy size={16}/> {label(copied ? 'copied' : 'copy')}</button><button className="secondary" onClick={() => { setRun(null); setPlaying(false) }}><RotateCcw size={16}/> {label('restart')}</button></div>
    </main> : <main className="game">
      <section className="game-heading"><div><p className="eyebrow">{label(run.region)} / {run.birth} {label('born')}</p><h1>{run.birth + run.age}<span className="age"> / {run.age} {label('age')}</span></h1></div><div className="controls"><button className="primary" onClick={() => setPlaying(!playing)} disabled={!!run.pending || run.milestone || run.originRevealed === false}>{playing ? <Pause size={16}/> : <Play size={16}/>} {label(playing ? 'pause' : 'play')}</button><button className="secondary" onClick={() => setRun(current => advance(current))} disabled={!!run.pending || run.milestone || run.originRevealed === false}>{label('next')} →</button><div className="speeds">{[1, 2, 4, 8].map(n => <button key={n} className={speed === n ? 'active' : ''} onClick={() => setSpeed(n)}>{n}×</button>)}</div></div></section>
      <div className="game-grid"><div className="main-column">
        <LifeStage run={run} lang={lang} label={label} text={text} />
        {currentPaths.length > 0 && (
          <section className="panel paths-panel">
            <div className="section-title"><h2>{label('activePaths')}</h2><span>{currentPaths.length}</span></div>
            <div className="paths-list">
              {currentPaths.map(tr => (
                <div className="path-card" key={tr.id}>
                  <div className="path-card-head">
                    <strong>{text(tr.label)}</strong>
                    <em>{tr.expiresAge ? `${tr.expiresAge - run.age} ${label('yearsLeft')}` : label('ongoing')}</em>
                  </div>
                  <p>{text(tr.effectText)}</p>
                </div>
              ))}
            </div>
          </section>
        )}
        {run.age < 16 ? (
          <section className="panel stats">
            <div className="section-title"><h2>{label('childFocusTitle')}</h2><span>01</span></div>
            <p className="hint">{label('childFocusHelp')}</p>
            <div className="child-focus-grid">
              {childFocusKeys(run.birth).map(mode => (
                <button
                  key={mode}
                  className={`child-focus-btn ${(run.childFocus || 'play') === mode ? 'selected' : ''}`}
                  onClick={() => setRun(current => ({ ...current, childFocus: mode }))}
                >
                  <strong>{label(`child_${mode}`)}</strong>
                  <small>{label(`child_${mode}_desc`)}</small>
                </button>
              ))}
            </div>
          </section>
        ) : (
          <section className="panel stats">
            <div className="section-title"><h2>{label('focus')}</h2><span>01</span></div>
            <p className="hint">{(run.disabledRetired || (run.medicalLeaveUntilAge > 0 && run.age < run.medicalLeaveUntilAge)) ? label('grindDisabledHint') : label('focusHelp')}</p>
            <div className="focus-list">{focusKeys.map(key => {
              const grindBlocked = key === 'grind' && (run.disabledRetired || (run.medicalLeaveUntilAge > 0 && run.age < run.medicalLeaveUntilAge))
              return <div className="focus-row" key={key}><span>{label(key)}</span><div><button aria-label={`${label(key)} -`} onClick={() => changeFocus(key, -1)}><Minus size={14}/></button><strong>{grindBlocked ? 0 : run.focus[key]}</strong><button aria-label={`${label(key)} +`} disabled={grindBlocked} onClick={() => changeFocus(key, 1)}><Plus size={14}/></button></div></div>
            })}</div>
          </section>
        )}
        <section className="panel timeline"><div className="section-title"><h2>{label('timeline')}</h2><span>02</span></div>{run.log.length ? run.log.map((entry, index) => <div className={`log-entry ${entry.echo ? 'is-echo' : ''}`} key={index}><time>{entry.year}</time><p>{entry.echo && <span className="echo-pill">{label('echoTag')}</span>}{text(entry.text)}</p></div>) : <p className="hint">{label('timelineEmpty')}</p>}</section>
      </div><aside>
        <AssetsPanel
          run={run}
          lang={lang}
          label={label}
          text={text}
          onInvest={amt => setRun(current => moveLiquidToInvest(current, amt))}
          onWithdraw={amt => setRun(current => withdrawToLiquid(current, amt))}
          onStrategy={id => setRun(current => setAssetStrategy(current, id))}
          onUpskill={() => setRun(current => spendCashToUpskill(current))}
        />
        <OriginPanel run={run} label={label} text={text} />
        <section className="panel stat-panel"><div className="section-title"><h2>{lang === 'zh-HK' ? '生活狀態' : 'Life indicators'}</h2><span>03</span></div>{statKeys.map((key, index) => <div className="stat" key={key}><div><span>{label(key)}</span><b>{Math.round(run.stats[index])}</b></div><div className={`bar ${(index === 2 || index === 3) && run.stats[index] <= 28 ? 'bar-warn' : ''}`}><i style={{ width: `${run.stats[index]}%` }}/></div></div>)}<p className="hint">{label('bandwidth')}</p></section>
        <section className="panel data-panel"><div className="section-title"><h2>{label('context')}</h2><span>04</span></div><p className="hint">{text(eraData.note)}</p><div className="metrics">{Object.entries(currentMetrics).filter(([key]) => !['wageIndex', 'priceIndex'].includes(key)).map(([key, metric]) => <div key={key} title={`${metric.source} · ${metric.confidence}`}><span>{label(key)}</span><strong>{metric.value}{metric.unit}</strong></div>)}</div><p className="hint">{label('estimate')} · {label('source')}: {run.region === 'hk' ? <><a href="https://www.censtatd.gov.hk/en/" target="_blank" rel="noreferrer">C&amp;SD</a> / <a href="https://www.rvd.gov.hk/en/publications/" target="_blank" rel="noreferrer">RVD</a> / <a href="https://www.hkma.gov.hk/" target="_blank" rel="noreferrer">HKMA</a></> : <><a href="https://www.stats.gov.cn/english/" target="_blank" rel="noreferrer">NBS</a> / <a href="https://www.pbc.gov.cn/en/" target="_blank" rel="noreferrer">PBOC</a> / <a href="https://en.moe.gov.cn/" target="_blank" rel="noreferrer">MOE</a></>}</p><p className="hint">{label('officialReference')}: <a href={eraData[run.region].officialReference.source} target="_blank" rel="noreferrer">{text(eraData[run.region].officialReference.label)} · {eraData[run.region].officialReference.value.toLocaleString(lang)}</a></p><Sparkline region={run.region} label={label}/></section>
        <p className="hint">{label('saved')}</p>
      </aside></div>
      {run.origin && run.originRevealed === false && <OriginRevealModal run={run} label={label} text={text} onReroll={rerollOrigin} onAccept={acceptOrigin} />}
      {(run.pending || run.milestone) && <div className="overlay"><div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        {run.pending?.type === 'dilemma' ? <>
          <p className="eyebrow">{label('dilemma')} / {run.birth + run.age}</p>
          <div className="modal-art">
            <PixelCanvas
              width={128}
              height={56}
              drawKey={`dilemma-${run.region}-${run.birth}-${run.age}`}
              fps={8}
              ariaLabel={text(run.pending.card.title)}
              draw={(ctx, frame) => drawEventScene(ctx, classifyDilemma(run.pending.card), { region: run.region, year: run.birth + run.age, age: run.age, birth: run.birth }, frame)}
            />
          </div>
          <h2 id="modal-title">{text(run.pending.card.title)}</h2>
          <p>{text(run.pending.card.text)}</p>
          <div className="modal-options">{run.pending.card.options.map((option, i) => (
            <button key={i} className="option-btn" onClick={() => setRun(current => choose(current, option))}>
              <span>
                <strong>{text(option.label)}</strong>
                {option.trait?.effectText && <small>{text(option.trait.effectText)}</small>}
              </span>
              <ArrowRight size={16}/>
            </button>
          ))}</div>
        </> : run.pending?.type === 'historical' ? <>
          <p className="eyebrow">{label('historicalEyebrow')} / {run.pending.event.year}</p>
          <div className="modal-art">
            <PixelCanvas
              width={128}
              height={56}
              drawKey={`hist-${run.pending.event.id}-${run.region}`}
              fps={8}
              ariaLabel={text(run.pending.event.title)}
              draw={(ctx, frame) => drawEventScene(ctx, run.pending.event.scene || 'work', { region: run.region, year: run.birth + run.age, age: run.age, birth: run.birth }, frame)}
            />
          </div>
          <h2 id="modal-title">{text(run.pending.event.title)}</h2>
          <p>{text(run.pending.event.text)}</p>
          <div className="modal-options">{run.pending.event.options.map((option, i) => (
            <button key={i} className="option-btn" onClick={() => setRun(current => choose(current, option))}>
              <span>
                <strong>{text(option.label)}</strong>
                {option.trait?.effectText && <small>{text(option.trait.effectText)}</small>}
              </span>
              <ArrowRight size={16}/>
            </button>
          ))}</div>
        </> : run.pending?.type === 'jobChoice' ? <>
          <p className="eyebrow">{label('jobChoiceEyebrow')} / {run.birth + run.age}</p>
          <div className="modal-art">
            <PixelCanvas
              width={128}
              height={56}
              drawKey={`job-${run.region}-${run.birth}-${run.age}`}
              fps={8}
              ariaLabel={label('jobChoiceTitle')}
              draw={(ctx, frame) => drawEventScene(ctx, 'work', { region: run.region, year: run.birth + run.age, age: run.age, birth: run.birth }, frame)}
            />
          </div>
          <h2 id="modal-title">{label('jobChoiceTitle')}</h2>
          <p>{label('jobChoiceIntro')}</p>
          <div className="modal-options">{getAvailableJobs(run).map(job => (
            <button
              key={job.id}
              className={`option-btn ${!job.unlocked ? 'is-locked' : ''}`}
              disabled={!job.unlocked}
              onClick={() => setRun(current => selectJob(current, job.id))}
            >
              <span>
                <strong>{text(job.label)}</strong>
                <small>{job.unlocked ? text(job.desc) : `${label('jobLocked')} · ${text(job.reqText)}`}</small>
              </span>
              <ArrowRight size={16}/>
            </button>
          ))}</div>
        </> : run.pending?.type === 'remark' ? <>
          <p className="eyebrow">{label('misunderstanding')}</p>
          <div className="modal-art">
            <PixelCanvas
              width={128}
              height={56}
              drawKey={`remark-${run.region}-${run.birth}-${run.age}`}
              fps={8}
              ariaLabel={label('misunderstanding')}
              draw={(ctx, frame) => drawEventScene(ctx, 'remark', { region: run.region, year: run.birth + run.age, age: run.age, birth: run.birth }, frame)}
            />
          </div>
          <h2 id="modal-title" className="remark">{text(remarks[run.birth])}</h2>
          <div className="modal-options">
            <button className="option-btn" onClick={() => respond('swallow', [0, 0, 0, -4, 1], { id: 'remark_style', label: { 'zh-HK': '隱忍吞聲', en: 'Silent endurance' }, effectText: { 'zh-HK': '維持表面和氣，但未來6年持續累積內耗', en: 'Keeps peace, quietly drains mental space for 6 yrs' }, annualDelta: [0, 0, 0, -0.35, 0.25], duration: 6 })}><span><strong>{label('swallow')}</strong><small>{lang === 'zh-HK' ? '維持表面和氣，但容易累積長期內耗' : 'Keeps surface peace, quietly drains mental space'}</small></span><ArrowRight size={16}/></button>
            <button className="option-btn" onClick={() => respond('argue', [0, 0, 0, -2, -5], { id: 'remark_style', label: { 'zh-HK': '正面據理力爭', en: 'Stood your ground' }, effectText: { 'zh-HK': '守住心理界線，但未來6年家庭關係較疏離', en: 'Protects mental boundaries, cools family bond for 6 yrs' }, annualDelta: [0, 0, 0, 0.25, -0.35], duration: 6 })}><span><strong>{label('argue')}</strong><small>{lang === 'zh-HK' ? '守住心理界線，但未來幾年家庭距離拉遠' : 'Protects boundaries, widens family distance for years'}</small></span><ArrowRight size={16}/></button>
            <button className="option-btn" onClick={() => respond('explain', [0, 0, 0, -3, 3], { id: 'remark_style', label: { 'zh-HK': '耐心跨代溝通', en: 'Patient dialogue' }, effectText: { 'zh-HK': '當下費神，但未來6年持續修復家庭關係', en: 'Tiring now, steadily strengthens family bond for 6 yrs' }, annualDelta: [0, 0, 0, 0.1, 0.4], duration: 6 })}><span><strong>{label('explain')}</strong><small>{lang === 'zh-HK' ? '當下費神，但未來幾年持續修復彼此理解' : 'Tiring now, steadily builds understanding over time'}</small></span><ArrowRight size={16}/></button>
          </div>
        </> : <>
          <p className="eyebrow">{label('reality')} / {run.age} {label('age')}</p>
          <div className="modal-art">
            <PixelCanvas
              width={128}
              height={56}
              drawKey={`milestone-${run.region}-${run.birth}-${run.age}`}
              fps={8}
              ariaLabel={label('reality')}
              draw={(ctx, frame) => drawEventScene(ctx, 'milestone', { region: run.region, year: run.birth + run.age, age: run.age, birth: run.birth }, frame)}
            />
          </div>
          <h2 id="modal-title">{label('reality')}</h2>
          <p>{label('realityText')}</p>
          <div className="comparison">{[run.birth, run.ownBirth].map((birth, i) => { const m = metricsAt(run.region, birth + run.age); const income = Math.round(100 * m.graduateLiving.value * (0.6 + run.stats[1] / 125 + run.focus.grind * 0.03) * (1 - (m.rentWage.value + m.filial.value) / 100)); return <div key={birth}><span>{label(i ? 'yours' : 'lived')} · {birth + run.age}</span><strong>{income}</strong><small>{label('remainingIncome')}</small><p>{label('priceIncome')}: {m.priceIncome.value}×<br/>{label('rentWage')}: {m.rentWage.value}%</p></div> })}</div>
          <p className="hint">{label('effortComparison')} {text(eraData.note)}</p>
          <button className="primary wide" onClick={completeMilestone}>{label('continue')} <ArrowRight size={16}/></button>
        </>}
      </div></div>}
    </main>}
    <footer><span>BETWEEN GENERATIONS / 兩代之間</span><span>HK · CN</span></footer>
  </div>
}

function Sparkline({ region, label }) {
  const metrics = eraData[region].metrics
  const points = values => values.map((value, i) => `${i * 48},${80 - value * 0.6}`).join(' ')
  return <div className="spark"><p className="hint">{label('chart')}</p><svg viewBox="0 0 240 84" role="img" aria-label={label('chart')}><polyline points={points(metrics.wageIndex.values)} fill="none" stroke="#718a7a" strokeWidth="2"/><polyline points={points(metrics.priceIndex.values)} fill="none" stroke="#b65c4e" strokeWidth="2"/></svg><div><span className="green">— {label('wages')}</span><span className="red">— {label('prices')}</span><span>1980 — 2026</span></div></div>
}

export default App
