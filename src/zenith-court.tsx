import { useEffect, useState } from 'react'
import { SPORTS, clock, formatOf, type Club, type Match, type Settings, type TeamStat } from './zenith-data'
import { Btn, Crest, Icon, Label, Modal, Panel, Tag, field } from './zenith-ui'

type Props = { m: Match; settings: Settings; update: (fn: (m: Match) => Match) => void; club: (id: string) => Club | undefined; competition: string; canEdit: boolean }
type Pair = [number, number]

export default function Court({ m, settings, update, club, competition, canEdit }: Props) {
  const cfg = SPORTS[m.sport]
  const volley = m.sport === 'Vôlei', basket = m.sport === 'Basquete'
  const [run, setRun] = useState(false)
  const [dialog, setDialog] = useState<'' | 'note' | 'end' | 'fix'>('')
  const [note, setNote] = useState('')
  const [photoKind, setPhotoKind] = useState('Súmula')
  const [photoError, setPhotoError] = useState('')
  const active = canEdit && m.status === 'live'
  const periodSec = settings.periodMin * 60
  const need = Math.ceil(settings.bestOf / 2)
  const target = m.period === settings.bestOf ? settings.tiePoints : settings.setPoints
  const lead = (a: number, b: number) => a >= target && a - b >= 2
  const setWinner = !volley ? -1 : lead(m.points[0], m.points[1]) ? 0 : lead(m.points[1], m.points[0]) ? 1 : -1
  const decided = volley && Math.max(...m.score) >= need
  const shown = cfg.countdown ? Math.max(0, periodSec - m.seconds) : m.seconds
  const periodName = volley ? (m.period === settings.bestOf ? 'Tie-break' : `${m.period}º set`) : `${m.period}º ${cfg.period.toLowerCase()}`
  const name = (side: number) => club(side ? m.away : m.home)?.name || 'A definir'

  useEffect(() => {
    if (!run || !active || volley) return
    const t = window.setInterval(() => update(p => (p.seconds >= periodSec ? p : { ...p, seconds: p.seconds + 1 })), 1000)
    return () => window.clearInterval(t)
  }, [run, active, volley, periodSec, update])
  useEffect(() => { if (run && m.seconds >= periodSec) setRun(false) }, [run, m.seconds, periodSec])

  const stamp = (p: Match) => (volley ? `${p.period}S ${p.points.join('-')}` : `${p.period}${cfg.periodShort} ${clock(cfg.countdown ? Math.max(0, periodSec - p.seconds) : p.seconds)}`)
  const add = (p: Match, text: string) => [`${stamp(p)} — ${text}`, ...p.log]
  const resetStats = (s: Match['stats']) => s.map(x => ({ ...x, fouls: cfg.foulLimit ? 0 : x.fouls, timeouts: cfg.timeoutPer === 'jogo' ? x.timeouts : 0 })) as Match['stats']

  function score(side: 0 | 1, val: number) {
    update(p => {
      const key = volley ? 'points' : 'score'
      const pair = [...p[key]] as Pair
      if (pair[side] + val < 0) return p
      pair[side] += val
      const what = val < 0 ? `correção (${val})` : volley ? 'ponto' : basket ? `cesta de ${val}` : 'gol'
      return { ...p, [key]: pair, serve: volley && val > 0 ? side : p.serve, log: add(p, `${club(side ? p.away : p.home)?.name}: ${what}`) }
    })
  }
  function action(side: 0 | 1, a: { label: string; stat: keyof TeamStat }) {
    update(p => ({ ...p, stats: p.stats.map((s, i) => (i === side ? { ...s, [a.stat]: s[a.stat] + 1 } : s)) as Match['stats'], log: add(p, `${club(side ? p.away : p.home)?.name}: ${a.label}`) }))
  }
  function nextPeriod() {
    setRun(false)
    update(p => ({ ...p, period: p.period + 1, seconds: 0, stats: resetStats(p.stats), log: add(p, `Fim do ${p.period}º ${cfg.period.toLowerCase()}`) }))
  }
  function finishSet() {
    if (setWinner < 0) return
    const w = setWinner as 0 | 1
    update(p => {
      const sc = [...p.score] as Pair
      sc[w]++
      const end = Math.max(...sc) >= need
      return { ...p, score: sc, sets: [...p.sets, p.points.join('-')], points: [0, 0], period: end ? p.period : p.period + 1, stats: end ? p.stats : resetStats(p.stats), log: add(p, `${club(w ? p.away : p.home)?.name} vence o ${p.period}º set (${p.points.join('-')})`) }
    })
  }

  const team = (side: 0 | 1) => {
    const st = m.stats[side]
    const chips: [string, boolean][] = []
    if (cfg.foulLimit) chips.push([`Faltas ${st.fouls}/${cfg.foulLimit}${st.fouls >= cfg.foulLimit ? ` · ${cfg.foulAlert}` : ''}`, st.fouls >= cfg.foulLimit])
    if (cfg.timeouts) chips.push([`Tempos ${st.timeouts}/${cfg.timeouts}`, st.timeouts >= cfg.timeouts])
    if (cfg.actions.some(a => a.stat === 'yellow')) chips.push([`${volley ? 'Adv.' : basket ? 'Téc.' : 'CA'} ${st.yellow} · ${volley ? 'Pen.' : basket ? 'Desq.' : 'CV'} ${st.red}`, st.red > 0])
    if (m.sport === 'Handebol') chips.push([`2 min ${st.excl}`, false])
    return <div className={`grid content-start gap-3 p-4 ${side ? 'border-t border-line md:border-t-0 md:border-l' : ''}`}>
      <div className="flex items-center justify-between gap-2"><span className="flex min-w-0 items-center gap-2"><Crest club={club(side ? m.away : m.home)} /><strong className="truncate font-display text-lg uppercase">{name(side)}</strong></span>{volley && m.status === 'live' && m.serve === side && <Tag tone="lime">Saque</Tag>}</div>
      <div className="flex flex-wrap gap-1.5">{chips.map(([t, warn]) => <span key={t} className={`border px-2 py-1 font-mono text-xs ${warn ? 'border-[#5b4718] text-alert' : 'border-line2 text-muted'}`}>{t}</span>)}</div>
      {active && !decided && <>
        <div className={`grid gap-2 ${basket ? 'grid-cols-4' : 'grid-cols-[1fr_auto]'}`}>
          {cfg.scoring.map(v => <Btn key={v} kind="lime" size="lg" className="font-display text-xl" aria-label={`${name(side)}: mais ${v}`} onClick={() => score(side, v)}>+{v}{!basket && <span className="text-base">{volley ? ' ponto' : ' gol'}</span>}</Btn>)}
          <Btn size="lg" aria-label={`${name(side)}: corrigir menos 1`} onClick={() => score(side, -1)}>−1</Btn>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-2 xl:grid-cols-4">{cfg.actions.map(a => <Btn key={a.label} size="sm" className="min-h-10" disabled={a.stat === 'timeouts' && st.timeouts >= cfg.timeouts} onClick={() => action(side, a)}>{a.label}</Btn>)}</div>
      </>}
    </div>
  }

  return <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
    <Panel className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-inset px-4 py-2.5">
        <span className="flex min-w-0 items-center gap-2 font-mono text-xs tracking-wide text-muted uppercase"><Icon name={cfg.icon} size={16} className="text-acid" />{m.sport} · {competition} · {m.phase}</span>
        <span className="flex items-center gap-2"><Tag>{formatOf(m.sport, settings)}</Tag><Tag tone={m.status === 'live' ? 'lime' : m.status === 'done' ? 'neutral' : 'warn'} dot={m.status === 'live'}>{m.status === 'live' ? 'Ao vivo' : m.status === 'done' ? 'Encerrada' : 'Agendada'}</Tag></span>
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 px-3 py-6 sm:px-6">
        {[0, 1].map(side => <div key={side} className={`min-w-0 ${side ? 'order-3 text-right' : ''}`}>
          <p className="truncate font-display text-xl font-bold uppercase sm:text-3xl">{name(side)}</p>
          <p className="font-display text-[72px] leading-[.9] font-bold tabular-nums sm:text-[104px]">{volley ? m.points[side] : m.score[side]}</p>
          {volley && <p className="font-mono text-xs text-muted">SETS <span className="text-lg text-acid">{m.score[side]}</span></p>}
        </div>)}
        <div className="order-2 grid justify-items-center gap-2 px-1 text-center">
          <span className="font-mono text-xs tracking-[.12em] text-muted uppercase">{periodName}</span>
          {volley ? <span className="font-mono text-sm text-muted">alvo <strong className="font-display text-3xl text-acid">{target}</strong></span>
            : <span className={`font-display text-4xl font-bold tabular-nums sm:text-5xl ${run ? 'text-acid' : ''}`}>{clock(shown)}</span>}
          {!volley && <span className="font-mono text-[11px] text-dim">{cfg.countdown ? 'REGRESSIVO' : 'PROGRESSIVO'}</span>}
          {active && !volley && <Btn kind={run ? 'normal' : 'outline'} onClick={() => setRun(!run)} disabled={m.seconds >= periodSec} aria-label={run ? 'Pausar cronômetro' : 'Iniciar cronômetro'}><Icon name={run ? 'pause' : 'play'} size={16} />{run ? 'Pausar' : 'Rodar'}</Btn>}
        </div>
      </div>
      {volley && <div className="overflow-x-auto border-t border-line"><table className="w-full min-w-[420px] text-center font-mono text-sm tabular-nums" aria-label="Parciais por set"><thead><tr className="text-muted"><th className="px-3 py-2 text-left font-normal">SET</th>{Array.from({ length: settings.bestOf }, (_, i) => <th key={i} className="py-2 font-normal">{i + 1}</th>)}</tr></thead>
        <tbody>{[0, 1].map(side => <tr key={side} className="border-t border-line"><th className="px-3 py-2 text-left font-medium">{club(side ? m.away : m.home)?.code}</th>{Array.from({ length: settings.bestOf }, (_, i) => { const done = m.sets[i]?.split('-').map(Number); const val = done ? done[side] : i === m.sets.length && m.status === 'live' ? m.points[side] : ''; return <td key={i} className={done && done[side] > done[1 - side] ? 'text-acid' : ''}>{val}</td> })}</tr>)}</tbody></table></div>}
      <div className="grid border-t border-line md:grid-cols-2">{team(0)}{team(1)}</div>
      <div className="flex flex-wrap items-center gap-2 border-t border-line bg-inset px-4 py-3">
        {!canEdit && <span className="flex items-center gap-2 text-muted"><Icon name="lock" size={16} />{m.status === 'done' ? 'Partida encerrada · somente leitura' : 'Somente leitura'}</span>}
        {canEdit && m.status === 'next' && <Btn kind="lime" onClick={() => update(p => ({ ...p, status: 'live', log: add(p, 'Partida iniciada') }))}><Icon name="play" size={16} />Iniciar partida</Btn>}
        {active && <>
          {!volley && <Btn disabled={m.period >= settings.periods} onClick={nextPeriod}>Encerrar {m.period}º {cfg.period.toLowerCase()}</Btn>}
          {volley && <Btn kind="outline" disabled={setWinner < 0 || decided} onClick={finishSet}>Concluir {periodName.toLowerCase()}</Btn>}
          <Btn onClick={() => setDialog('note')}>Observação</Btn>
          <Btn kind="danger" className="ml-auto" onClick={() => setDialog('end')}><Icon name="flag" size={16} />Encerrar partida</Btn>
        </>}
        {canEdit && m.status === 'done' && <Btn onClick={() => setDialog('fix')}><Icon name="edit" size={16} />Retificar resultado</Btn>}
      </div>
    </Panel>

    <div className="grid content-start gap-4">
      <Panel title="Súmula digital" action={<span className="font-mono text-xs text-dim">{m.id}</span>}>
        <ol className="max-h-[420px] divide-y divide-line overflow-y-auto">{m.log.length ? m.log.map((item, i) => { const [at, text] = item.includes(' — ') ? item.split(' — ') : ['', item]; return <li key={i} className="grid grid-cols-[76px_1fr] gap-2 px-4 py-2"><span className="font-mono text-xs text-acid">{at}</span><span>{text}</span></li> }) : <li className="px-4 py-3 text-muted">Sem eventos registrados.</li>}</ol>
      </Panel>
      {m.status === 'done' && <Panel title="Fotos da súmula e da partida">
        <div className="grid gap-3 p-4">
          <p className="text-[13px] text-muted">Anexos pós-encerramento. Não alteram o placar.</p>
          {canEdit && <div className="grid grid-cols-[120px_1fr] gap-2"><select aria-label="Categoria da foto" value={photoKind} onChange={e => setPhotoKind(e.target.value)} className={field}><option>Súmula</option><option>Partida</option></select>
            <input aria-label="Adicionar fotos" type="file" accept="image/*" multiple className={`${field} py-2 text-sm`} onChange={e => { const files = Array.from(e.target.files || []); setPhotoError(files.some(f => !f.type.startsWith('image/')) ? 'Arquivos que não são imagens foram ignorados.' : ''); const photos = files.filter(f => f.type.startsWith('image/')).map(f => ({ url: URL.createObjectURL(f), label: f.name, kind: photoKind })); update(p => ({ ...p, photos: [...p.photos, ...photos] })); e.target.value = '' }} /></div>}
          {photoError && <p role="alert" className="text-alert">{photoError}</p>}
          {m.photos.length ? <div className="grid grid-cols-2 gap-2">{m.photos.map(p => <figure key={p.url}><img src={p.url} alt={`${p.kind}: ${p.label}`} className="aspect-[4/3] w-full border border-line object-cover" /><figcaption className="mt-1 truncate font-mono text-[11px] text-muted">{p.kind.toUpperCase()} · {p.label}</figcaption></figure>)}</div> : <p className="border border-dashed border-line2 p-4 text-center text-muted">Nenhuma foto anexada.</p>}
        </div>
      </Panel>}
    </div>

    {dialog && <Modal title={dialog === 'end' ? 'Encerrar partida' : dialog === 'fix' ? 'Retificar resultado' : 'Observação na súmula'} onClose={() => setDialog('')}>
      <form className="grid gap-4" onSubmit={e => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        if (dialog === 'end') { setRun(false); update(p => ({ ...p, status: 'done', log: add(p, `Partida encerrada · ${p.score.join(' × ')}`) })) }
        if (dialog === 'note') { update(p => ({ ...p, log: add(p, `Obs.: ${String(data.get('reason')).trim()}`) })); setNote('') }
        if (dialog === 'fix') { const pair: Pair = [Number(data.get('home')), Number(data.get('away'))]; update(p => ({ ...p, score: pair, log: [`RETIFICAÇÃO — ${p.score.join(' × ')} → ${pair.join(' × ')}: ${data.get('reason')}`, ...p.log] })) }
        setDialog('')
      }}>
        {dialog === 'end' ? <p>Resultado final <strong className="font-display text-2xl text-acid">{m.score.join(' × ')}</strong>{volley ? ' em sets' : ''}. Ele passa a valer para classificação e boletim; mudanças posteriores só por retificação.{volley && !decided && <span className="mt-2 block text-alert">Atenção: nenhuma equipe venceu {need} sets.</span>}</p> : <>
          {dialog === 'fix' && <div className="grid grid-cols-2 gap-3">{[0, 1].map(i => <Label key={i} name={`${name(i)} (${cfg.unit.toLowerCase()})`}><input className={field} type="number" name={i ? 'away' : 'home'} min="0" max={volley ? need : 300} defaultValue={m.score[i]} required /></Label>)}</div>}
          <Label name={dialog === 'note' ? 'Observação' : 'Motivo da retificação'} hint="Fica registrado na súmula e na auditoria."><textarea required minLength={3} name="reason" defaultValue={dialog === 'note' ? note : ''} onChange={e => { if (dialog === 'note') setNote(e.target.value) }} className={`${field} py-2`} rows={3} /></Label>
        </>}
        <div className="flex justify-end gap-2"><Btn type="button" onClick={() => setDialog('')}>Cancelar</Btn><Btn kind={dialog === 'end' ? 'danger' : 'lime'} type="submit">Confirmar</Btn></div>
      </form>
    </Modal>}
  </div>
}
