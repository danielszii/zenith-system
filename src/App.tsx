import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useLocalList, useCourtLock, validAccess, type Operator } from './zenith-local'
import { newPassword } from './zenith-data'
import Championships, { type Championship } from './zenith-championships'
import Login from './zenith-login'
import Court from './zenith-court'
import {
  MY_CLUB, SPORTS, athletesSeed, clock, clubsSeed, competitionsSeed, dateLabel, dates, entriesSeed, fixture, formatOf, matchesSeed, pad, phases, rank, sportKpis, sports, staysSeed, uid,
  type Athlete, type Club, type Competition, type Entry, type EntryStatus, type Match, type Role, type Settings, type Sport, type SportFilter, type Stay,
} from './zenith-data'
import { Brand, Btn, Crest, Digit, Empty, Icon, Label, Modal, PageTitle, Panel, Skeleton, Table, Tag, field } from './zenith-ui'

type Scenario = 'normal' | 'loading' | 'empty' | 'denied' | 'error'
type Draft = { kind: string; id?: string; context?: string }

const emptyEvents: Championship[] = []
const NAV = [
  { label: 'Visão geral', path: '/', icon: 'grid' },
  { label: 'Competições & Inscrições', path: '/competicoes', icon: 'trophy' },
  { label: 'Clubes & Atletas', path: '/clubes', icon: 'users' },
  { label: 'Tabela & Chaveamento', path: '/tabelas', icon: 'bracket' },
  { label: 'Partidas', path: '/partidas', icon: 'activity' },
  { label: 'Resultados & Boletim', path: '/resultados', icon: 'file' },
]
const DOCS = ['Ficha de inscrição', 'Elenco documentado', 'Termo do responsável']
const JIFS_DOCS = ['Doc. médica', 'Plano de saúde', 'Autorização (menor)']
const PEOPLE: Record<Role, [string, string, string]> = { Administrador: ['Marina Costa', 'MC', 'marina@zenith.app'], Organizador: ['Diego Almeida', 'DA', 'diego@fmfs.org.br'], 'Gestor de Clube': ['Renata Lopes', 'RL', 'renata@auroraec.com.br'] }
const ADMIN_HEAD: Record<string, string[]> = { Usuários: ['Nome', 'Perfil', 'E-mail'], Planos: ['Plano', 'Limite', 'Valor'], Assinaturas: ['Conta', 'Plano', 'Situação'], Faturas: ['Fatura', 'Valor', 'Situação'], Patrocínios: ['Patrocinador', 'Competição', 'Cota'], Auditoria: ['Ação', 'Perfil', 'Horário'] }
const ADMIN_SEED: Record<string, string[][]> = {
  Usuários: [['Marina Costa', 'Administrador', 'marina@zenith.app'], ['Diego Almeida', 'Organizador', 'diego@fmfs.org.br'], ['Paulo Henrique', 'Organizador', 'paulo@ligaserra.com.br'], ['Renata Lopes', 'Gestor de Clube', 'renata@auroraec.com.br']],
  Planos: [['Arena Pro', '12 competições · 5 modalidades', 'R$ 289/mês'], ['Clube Base', '1 clube · elenco ilimitado', 'R$ 149/mês'], ['Evento JIFS', 'Módulo saúde + hospedagem', 'R$ 690/evento']],
  Assinaturas: [['Federação Mineira de Futsal', 'Arena Pro', 'Ativa'], ['Aurora EC', 'Clube Base', 'Ativa'], ['Liga da Serra', 'Arena Pro', 'Inadimplente']],
  Faturas: [['FAT-2026-038', 'R$ 289,00', 'Paga'], ['FAT-2026-043', 'R$ 149,00', 'Em aberto'], ['FAT-2026-044', 'R$ 690,00', 'Vencida']],
  Patrocínios: [['Arena Energia', 'Copa Zenith de Futsal', 'Master'], ['Circuito Brasil', 'JIFS Regional · Vôlei', 'Apoio'], ['Rede Vital', 'Taça Arena de Handebol', 'Saúde']],
  Auditoria: [['Token JWT emitido', 'Sistema', '08:02'], ['Súmula FTS-004 aberta', 'Organizador', '13:58']],
}
const now = () => new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })
const getPath = () => window.location.hash.slice(1) || '/'
const go = (p: string) => { window.location.hash = p }
const readSport = (): SportFilter => {
  try { const s = localStorage.getItem('zenith.sport'); if (s === 'Todas' || sports.includes(s as Sport)) return s as SportFilter } catch { /* armazenamento indisponível */ }
  return 'Todas'
}
const statusTone = (s: EntryStatus) => (s === 'Aprovada' ? 'lime' : s === 'Pendente' ? 'warn' : 'danger')

function SportSwitch({ value, onChange, counts }: { value: SportFilter; onChange: (s: SportFilter) => void; counts?: Record<string, number> }) {
  return <div role="group" aria-label="Modalidade ativa" className="flex gap-1 overflow-x-auto">
    {(['Todas', ...sports] as SportFilter[]).map(s => {
      const on = value === s
      return <button key={s} aria-pressed={on} onClick={() => onChange(s)} className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-[2px] border px-2.5 font-display text-[15px] font-bold tracking-[.04em] uppercase ${on ? 'border-acid bg-acid text-base' : 'border-line2 text-muted hover:border-muted hover:text-ink'}`}>
        {s !== 'Todas' && <Icon name={SPORTS[s].icon} size={15} />}{s}
        {counts && counts[s] > 0 && <span className={`ml-0.5 flex items-center gap-1 font-mono text-[11px] ${on ? 'text-base' : 'text-acid'}`}><i className="size-1.5 rounded-full bg-current" />{counts[s]}</span>}
      </button>
    })}
  </div>
}

function Standings({ sport, rows, name, title = 'Classificação', qualify = 2 }: { sport: Sport; rows: ReturnType<typeof rank>; name: (id: string) => string; title?: string; qualify?: number }) {
  const cols = SPORTS[sport].table
  return <Panel title={title} action={<span className="font-mono text-[11px] text-dim">{SPORTS[sport].pointsRule}</span>}>
    {rows.length ? <Table label={title} min={420} head={['#', 'Equipe', ...cols.map(([c]): [string, string] => [c, 'text-right'])]}>
      {rows.map((r, i) => <tr key={r.id} className={i < qualify ? 'bg-[#141d0c]' : ''}>
        <td className={`w-10 font-mono text-muted ${i < qualify ? 'shadow-[inset_3px_0_0_#b8f33d]' : ''}`}>{i + 1}</td>
        <td className="font-semibold">{name(r.id)}</td>
        {cols.map(([c, f], k) => <td key={c} className={`text-right font-mono tabular-nums ${k === 0 ? 'font-semibold text-acid' : 'text-muted'}`}>{f(r)}</td>)}
      </tr>)}
    </Table> : <p className="p-4 text-muted">Sem equipes aprovadas.</p>}
  </Panel>
}

function Bracket({ semis, final, name, open }: { semis: (Match | undefined)[]; final?: Match; name: (id: string) => string; open: (m: Match) => void }) {
  const slot = (m: Match | undefined, a: string, b: string) => <button disabled={!m} onClick={() => m && open(m)} className="grid h-[76px] w-full border border-line2 bg-base text-left enabled:hover:border-acid">
    {[0, 1].map(i => { const win = m?.status === 'done' && m.score[i] > m.score[1 - i]; return <span key={i} className={`flex items-center justify-between gap-2 px-3 ${i ? 'border-t border-line' : ''} ${win ? 'text-acid' : m ? '' : 'text-dim'}`}><span className="truncate">{m ? name(i ? m.away : m.home) : i ? b : a}</span><span className="font-mono tabular-nums">{m && m.status !== 'next' ? m.score[i] : '–'}</span></span> })}
  </button>
  const champ = final?.status === 'done' && final.score[0] !== final.score[1] ? name(final.score[0] > final.score[1] ? final.home : final.away) : ''
  return <div className="overflow-x-auto p-4"><div className="grid min-w-[640px] grid-cols-[1fr_28px_1fr_28px_1fr] items-center">
    <div className="grid gap-6"><p className="font-mono text-[11px] text-muted">SEMIFINAL</p>{slot(semis[0], '1º colocado', '4º colocado')}{slot(semis[1], '2º colocado', '3º colocado')}</div>
    <div aria-hidden="true" className="relative mt-6 h-[100px] w-3.5 border-y border-r border-line2 after:absolute after:top-1/2 after:left-full after:h-px after:w-3.5 after:bg-line2" />
    <div className="grid gap-2"><p className="font-mono text-[11px] text-muted">FINAL</p>{slot(final, 'Vencedor SF1', 'Vencedor SF2')}</div>
    <div aria-hidden="true" className="mt-6 h-px bg-line2" />
    <div className="grid gap-2"><p className="font-mono text-[11px] text-muted">CAMPEÃO</p><div className={`grid h-[76px] place-items-center border ${champ ? 'border-acid text-acid' : 'border-dashed border-line2 text-dim'} font-display text-xl font-bold uppercase`}>{champ || 'A definir'}</div></div>
  </div></div>
}

export default function App() {
  const [path, setPath] = useState(getPath)
  const [events, setEvents] = useLocalList<Championship>('championships', emptyEvents)
  const [identity, setIdentity] = useState<{email: string; password: string} | null>(() => JSON.parse(sessionStorage.getItem('zenith.organizer') || 'null'))
  const [loginRole, setLoginRole] = useState<Role>('Organizador')
  const [manualId, setManualId] = useState('')
  const [deskLogin, setDeskLogin] = useState(false)
  const [operator, setOperator] = useState<Operator | null>(() => JSON.parse(sessionStorage.getItem('zenith.desk') || 'null'))
  const [role, setRole] = useState<Role>(() => identity ? 'Organizador' : sessionStorage.getItem('zenith.profile') === 'Gestor de Clube' ? 'Gestor de Clube' : 'Administrador')
  const [session, setSession] = useState<'ready' | 'expired' | 'out'>(() => identity || sessionStorage.getItem('zenith.profile') ? 'ready' : 'out')
  const [savedSport, setSportState] = useState<SportFilter>(readSport)
  const [scenario, setScenario] = useState<Scenario>('normal')
  const [menu, setMenu] = useState(false)
  const [drawer, setDrawer] = useState(false)
  const [competitions, setCompetitions] = useLocalList('competitions', competitionsSeed)
  const [clubs, setClubs] = useLocalList('clubs', clubsSeed)
  const [athletes, setAthletes] = useState(athletesSeed)
  const [storedMatches, saveMatches] = useLocalList('matches', matchesSeed)
  // URLs de fotos são válidas somente na aba que abriu os arquivos.
  const [photos, setPhotos] = useState<Record<string, Match['photos']>>({})
  const matches = storedMatches.map(m => photos[m.id] ? { ...m, photos: photos[m.id] } : m)
  const setMatches = useCallback((change: (list: Match[]) => Match[]) => {
    saveMatches(list => {
      const next = change(list.map(m => photos[m.id] ? { ...m, photos: photos[m.id] } : m))
      if (next.some(m => m.photos.length && photos[m.id] !== m.photos))
        setPhotos(Object.fromEntries(next.filter(m => m.photos.length).map(m => [m.id, m.photos])))
      return next
    })
  }, [photos, saveMatches])
  const [entries, setEntries] = useLocalList('entries', entriesSeed)
  const [allStays, setStays] = useLocalList<Stay>('stays', staysSeed)
  const [admin, setAdmin] = useState(ADMIN_SEED)
  const [adminTab, setAdminTab] = useState('Usuários')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('')
  const [clubTab, setClubTab] = useState('Atletas')
  const [selected, setSelected] = useState('')
  const [preview, setPreview] = useState<Match[] | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const [formSport, setFormSport] = useState<Sport>('Futsal')
  const [formError, setFormError] = useState('')
  const [toast, setToast] = useState('')
  const [reauthError, setReauthError] = useState('')

  const setSport = (s: SportFilter) => { setSportState(s); setPreview(null); try { localStorage.setItem('zenith.sport', s) } catch { /* armazenamento indisponível */ } }
  useEffect(() => {
    const onHash = () => { setPath(getPath()); setQuery(''); setFilter(''); setClubTab('Atletas'); setPreview(null); setDraft(null); setDrawer(false); setMenu(false); window.scrollTo(0, 0) }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => { if (!toast) return; const t = window.setTimeout(() => setToast(''), 4000); return () => window.clearTimeout(t) }, [toast])
  useEffect(() => { if (scenario !== 'loading') return; const t = window.setTimeout(() => setScenario('normal'), 1200); return () => window.clearTimeout(t) }, [scenario])
  useEffect(() => {
    if (!drawer && !menu) return
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { setDrawer(false); setMenu(false) } }
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [drawer, menu])

  const isAdmin = role === 'Administrador', manager = role === 'Gestor de Clube'
  const club = (id: string) => clubs.find(c => c.id === id)
  const comp = (id: string) => competitions.find(c => c.id === id)
  const nameOf = (id: string) => club(id)?.name || 'A definir'
  const compName = (id: string) => comp(id)?.name || 'Competição'
  const settingsOf = (m: Match): Settings => comp(m.competition)?.settings || SPORTS[m.sport].defaults

  // Escopo do perfil (equivalente ao filtro aplicado pela API com base no JWT).
  const organizer = role === 'Organizador'
  const account = events.find(x => identity && x.password && x.email === identity.email && x.password === identity.password)
  const current = organizer && path !== '/portal' ? account?.name || '' : ''
  const person = organizer && account ? [account.contact, account.contact.slice(0, 2).toUpperCase(), account.email] : PEOPLE[role]
  const catalog = [...events, ...[...new Set(competitions.map(c => c.championship))].filter(name => !events.some(x => x.name === name)).map(name => ({name, contact: '', email: '', rules: '', password: ''}))]
  const roleComps = competitions.filter(c => isAdmin || (manager ? c.open || entries.some(e => e.club === MY_CLUB && e.competition === c.id) : c.championship === current))
  const available = sports.filter(s => roleComps.some(c => c.sport === s))
  const sport = current && savedSport !== 'Todas' && !available.includes(savedSport) ? 'Todas' : savedSport
  const cfg = sport === 'Todas' ? null : SPORTS[sport]
  const inSport = (s: Sport) => sport === 'Todas' || s === sport
  const roleIds = new Set(roleComps.map(c => c.id))
  const roleMatches = matches.filter(m => roleIds.has(m.competition) && (!manager || m.home === MY_CLUB || m.away === MY_CLUB))
  const roleEntries = entries.filter(e => roleIds.has(e.competition) && (!manager || e.club === MY_CLUB))
  // Escopo da modalidade ativa.
  const comps = roleComps.filter(c => inSport(c.sport))
  const compIds = new Set(comps.map(c => c.id))
  const games = roleMatches.filter(m => inSport(m.sport))
  const formatSummary = (s: Sport) => {
    const formats = [...new Set(roleComps.filter(c => c.sport === s).map(c => formatOf(s, c.settings)))]
    return formats.length > 1 ? 'Formatos por categoria' : formats[0] || formatOf(s, SPORTS[s].defaults)
  }
  const subs = roleEntries.filter(e => compIds.has(e.competition))
  const sportClubIds = new Set(entries.filter(e => e.status !== 'Rejeitada' && compIds.has(e.competition)).map(e => e.club))
  const visibleClubs = clubs.filter(c => (manager ? c.id === MY_CLUB : (!current && sport === 'Todas') || sportClubIds.has(c.id)))
  const visibleAthletes = athletes.filter(a => (manager ? a.club === MY_CLUB : true) && inSport(a.sport) && (!current || sportClubIds.has(a.club) && available.includes(a.sport)))
  const live = games.filter(m => m.status === 'live')
  const upcoming = games.filter(m => m.status === 'next').sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time))
  const pending = subs.filter(e => e.status === 'Pendente')
  const stays = allStays.filter(s => !organizer || (s.championship || 'JIFS Regional 2026') === current)
  const jifsComps = roleComps.filter(c => c.jifs)
  const hasJifs = !manager && comps.some(c => c.jifs)
  const liveCounts = Object.fromEntries(sports.map(s => [s, roleMatches.filter(m => m.sport === s && m.status === 'live').length]))

  const route = path.split('/').filter(Boolean)
  const clubDetail = route[0] === 'clubes' && route[1] ? club(route[1]) : undefined
  const compDetail = route[0] === 'competicoes' && route[1] ? comp(route[1]) : undefined
  const bulletin = route[0] === 'campeonatos' && route[2] === 'boletim' ? comp(route[1]) : undefined
  const match = route[0] === 'partidas' && route[1] ? matches.find(m => m.id === route[1]) : undefined
  const isPublic = path === '/portal'
  const entitySport = compDetail?.sport || bulletin?.sport || match?.sport
  // Abrir um registro de outra modalidade reconfigura o painel para ela.
  useEffect(() => { if (entitySport && sport !== 'Todas' && sport !== entitySport) setSport(entitySport) }, [entitySport]) // eslint-disable-line react-hooks/exhaustive-deps

  const denied =
    (path === '/campeonatos' && !isAdmin) ||
    (!!clubDetail && organizer && !visibleClubs.includes(clubDetail)) ||
    (!!clubDetail && manager && clubDetail.id !== MY_CLUB) ||
    (!!compDetail && !roleIds.has(compDetail.id)) ||
    (!!bulletin && !roleIds.has(bulletin.id)) ||
    (!!match && !roleMatches.includes(match)) ||
    (path === '/administracao' && !isAdmin) ||
    (path === '/hospedagens' && manager) ||
    (path === '/tabelas' && manager)

  const assigned = operator && matches.find(m => validAccess(m, operator))
  const activeId = operator ? assigned?.id : (!organizer || !!account) && !denied && !manager && session === 'ready' ? match?.id : undefined
  const editing = useCourtLock(assigned?.status === 'done' ? undefined : activeId)
  const updateMatch = useCallback((fn: (m: Match) => Match) => {
    if (!editing) return
    setMatches(list => list.map(m => {
      if (m.id !== activeId || (operator && (!validAccess(m, operator) || m.status === 'done'))) return m
      const next = fn(m)
      if (operator && next.log !== m.log && next.log.length > m.log.length)
        return { ...next, log: [next.log[0] + ' · ' + operator.name, ...next.log.slice(1)] }
      return next
    }))
  }, [activeId, editing, operator, setMatches])
  const report = (msg: string) => { setToast(msg); setAdmin(old => ({ ...old, Auditoria: [[msg, role, now()], ...old.Auditoria] })) }
  const open = (kind: string, id?: string, context?: string) => {
    if (!isAdmin && kind.includes('competição')) return
    setFormError('')
    const s = comp(id || '')?.sport || athletes.find(a => a.id === id)?.sport || comp(context || '')?.sport
    setFormSport(s || (sport === 'Todas' ? 'Futsal' : sport))
    setDraft({ kind, id, context })
  }
  const search = (text: string) => text.toLocaleLowerCase('pt-BR').includes(query.trim().toLocaleLowerCase('pt-BR'))
  const teamsOf = (cid: string) => entries.filter(e => e.competition === cid && e.status === 'Aprovada').map(e => e.club)
  const gamesOf = (cid: string) => matches.filter(m => m.competition === cid)
  const toMatch = (m: Match) => go(`/partidas/${m.id}`)

  function exportCsv(rows: Match[], file: string) {
    const head = ['ID', 'Competição', 'Modalidade', 'Fase', 'Data', 'Mandante', 'Visitante', 'Placar mandante', 'Placar visitante', 'Parciais']
    const csv = [head, ...rows.map(m => [m.id, compName(m.competition), m.sport, m.phase, m.day, nameOf(m.home), nameOf(m.away), m.score[0], m.score[1], m.sets.join(' | ')])].map(r => r.map(v => `"${String(v).replaceAll('"', '""')}"`).join(';')).join('\r\n')
    const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url; a.download = file; a.click()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    report(`CSV exportado: ${file}`)
  }
  function decideEntry(e: Entry, status: EntryStatus) {
    if (status === 'Aprovada' && !e.docs.every(Boolean)) { setToast(`Checklist incompleto: ${nameOf(e.club)} tem ${e.docs.filter(d => !d).length} pendência(s).`); return }
    setEntries(all => all.map(x => (x.id === e.id ? { ...x, status } : x)))
    report(`Inscrição ${e.id} ${status === 'Aprovada' ? 'aprovada' : 'recusada'} · ${nameOf(e.club)}`)
  }
  function previewSchedule(c: Competition) {
    const ids = teamsOf(c.id), list: Match[] = []
    ids.forEach((h, i) => ids.slice(i + 1).forEach(a => list.push(fixture(`${SPORTS[c.sport].code}-P${pad(list.length + 1)}`, c, phases[0], h, a, 'next', list.length + 1, '19:00'))))
    setPreview(list)
  }
  function generate(c: Competition) {
    if (!preview?.length) return
    const kept = gamesOf(c.id).filter(m => m.status !== 'next').length
    const fresh = preview.map((m, i) => ({ ...m, id: `${SPORTS[c.sport].code}-${uid('G').slice(-4)}${i}` }))
    setMatches(all => [...all.filter(m => m.competition !== c.id || m.status !== 'next'), ...fresh])
    setPreview(null); setDraft(null)
    report(`Tabela gerada para ${c.name}: ${fresh.length} jogo(s); ${kept} preservado(s).`)
  }
  function advance(c: Competition) {
    const current = gamesOf(c.id).filter(m => m.phase === c.phase)
    if (c.phase === phases[2]) { setToast('A competição já está na final.'); return }
    if (!current.length || current.some(m => m.status !== 'done')) { setToast(`Encerre todos os jogos da fase "${c.phase}" antes de avançar.`); return }
    if (c.phase === phases[1] && current.some(m => m.score[0] === m.score[1])) { setToast('Há empate na semifinal. Retifique com o resultado do desempate.'); return }
    const q = c.phase === phases[0] ? rank(current, c.sport, teamsOf(c.id)).map(r => r.id) : current.map(m => (m.score[0] > m.score[1] ? m.home : m.away))
    const next = c.phase === phases[0] ? phases[1] : phases[2]
    const pairs = next === phases[1] ? [[q[0], q[3]], [q[1], q[2]]] : [[q[0], q[1]]]
    if (pairs.flat().some(x => !x)) { setToast('Não há classificados suficientes para a próxima fase.'); return }
    setMatches(all => [...all, ...pairs.map(([h, a], i) => fixture(`${SPORTS[c.sport].code}-${next === phases[1] ? 'SF' : 'F'}${i + 1}${uid('').slice(-2)}`, c, next, h, a, 'next', 2 + i, '20:00'))])
    setCompetitions(all => all.map(x => (x.id === c.id ? { ...x, phase: next } : x)))
    report(`${c.name}: avanço para ${next}.`)
  }

  // ---------- Formulários ----------
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!draft) return
    const data = new FormData(e.currentTarget)
    const v = (k: string) => String(data.get(k) ?? '').trim()
    const n = (k: string) => Number(data.get(k))
    const fail = (msg: string) => setFormError(msg)
    const k = draft.kind
    if (data.has('name') && v('name').length < 2) return fail('Nome: informe pelo menos 2 caracteres.')
    if (k.includes('competição')) {
      if (!isAdmin || !catalog.some(x => x.name === v('championship'))) return fail('Selecione um campeonato cadastrado pela Zenith.')
      const old = comp(draft.id || '')
      if (competitions.some(c => c.championship === v('championship') && c.name.toLowerCase() === v('name').toLowerCase() && c.id !== old?.id)) return fail('API 409 · Já existe uma competição com esse nome.')
      if (old && old.championship !== v('championship')) return fail('A modalidade pertence a outro campeonato.')
      if (old && old.sport !== formSport && gamesOf(old.id).length) return fail('API 422 · A modalidade não pode mudar com partidas já cadastradas.')
      const settings: Settings = formSport === 'Vôlei'
        ? { ...SPORTS['Vôlei'].defaults, bestOf: n('bestOf'), setPoints: n('setPoints'), tiePoints: n('tiePoints') }
        : { ...SPORTS[formSport].defaults, periods: n('periods'), periodMin: n('periodMin') }
      if (formSport === 'Vôlei' ? settings.setPoints < 15 || settings.setPoints > 30 || settings.tiePoints < 10 || settings.tiePoints > settings.setPoints : settings.periodMin < 5 || settings.periodMin > 60) return fail('Formato: valores fora do intervalo permitido para a modalidade.')
      if (!v('rules')) return fail('Preencha o regulamento da modalidade.')
      const next: Competition = { championship: v('championship'), id: old?.id || uid('CMP').toLowerCase(), name: v('name'), sport: formSport, phase: old?.phase || phases[0], rules: v('rules'), open: data.has('open'), own: old?.own ?? true, jifs: data.has('jifs'), settings, season: v('season') || '2026' }
      setCompetitions(all => (old ? all.map(c => (c.id === old.id ? next : c)) : [...all, next]))
      report(`${next.name}: competição ${old ? 'atualizada' : 'criada'} (${formSport}).`)
      if (sport !== 'Todas' && sport !== formSport) setSport(formSport)
      go('/campeonatos')
    } else if (k.includes('clube')) {
      if (!/^[A-Za-z]{2,4}$/.test(v('code'))) return fail('Sigla: use de 2 a 4 letras, sem acento.')
      const old = club(draft.id || '')
      const next: Club = { id: old?.id || uid('clb').toLowerCase(), name: v('name'), city: v('city'), code: v('code').toUpperCase(), color: old?.color || '#9AA39C' }
      setClubs(all => (old ? all.map(c => (c.id === old.id ? next : c)) : [...all, next]))
      report(`Clube ${next.name} salvo.`)
      go(`/clubes/${next.id}`)
    } else if (k.includes('atleta')) {
      const old = athletes.find(a => a.id === draft.id)
      const owner = manager ? MY_CLUB : v('club')
      if (n('number') < 0 || n('number') > 99) return fail('Número: use um valor de 0 a 99.')
      if (athletes.some(a => a.club === owner && a.sport === formSport && a.number === n('number') && a.id !== old?.id)) return fail(`Número ${n('number')} já está em uso no elenco de ${formSport} do clube.`)
      const next: Athlete = { id: old?.id || uid('ATL'), name: v('name'), club: owner, sport: formSport, position: v('position'), number: n('number'), status: v('status') as Athlete['status'], minor: data.has('minor'), docs: old?.docs || [false, false, false] }
      setAthletes(all => (old ? all.map(a => (a.id === old.id ? next : a)) : [...all, next]))
      report(`Atleta ${next.name} salvo (${formSport} · ${next.position}).`)
    } else if (k === 'Nova inscrição') {
      const team = manager ? MY_CLUB : v('club'), cid = v('competition')
      if (!comps.some(c => c.id === cid && c.open)) return fail('Selecione uma competição com inscrições abertas.')
      if (entries.some(r => r.club === team && r.competition === cid && r.status !== 'Rejeitada')) return fail('API 409 · Este clube já tem inscrição ativa nesta competição.')
      const max = SPORTS[comp(cid)!.sport].roster
      if (n('athletes') < SPORTS[comp(cid)!.sport].onCourt || n('athletes') > max) return fail(`Atletas: ${comp(cid)!.sport} exige entre ${SPORTS[comp(cid)!.sport].onCourt} e ${max} inscritos.`)
      setEntries(all => [...all, { id: uid('INS'), club: team, competition: cid, status: 'Pendente', athletes: n('athletes'), docs: DOCS.map((_, i) => data.has(`doc${i}`)) }])
      report(`Inscrição de ${nameOf(team)} enviada para análise.`)
    } else if (k.includes('hospedagem')) {
      if (n('beds') < 1) return fail('Vagas: informe pelo menos 1.')
      const next: Stay = { championship: current || allStays.find(s => s.id === draft.id)?.championship || 'JIFS Regional 2026', id: draft.id || uid('HOS'), delegation: v('name'), location: v('location'), beds: v('beds'), checkin: v('checkin') }
      setStays(all => (draft.id ? all.map(s => (s.id === draft.id ? next : s)) : [...all, next]))
      report(`Hospedagem de ${next.delegation} salva.`)
    } else if (k === 'Nova partida') {
      const c = comps.find(x => x.id === v('competition'))
      if (!c || ![v('home'), v('away')].every(id => teamsOf(c.id).includes(id))) return fail('Selecione duas equipes aprovadas.')
      if (v('home') === v('away')) return fail('Escolha equipes diferentes.')
      const game = fixture(uid(SPORTS[c.sport].code), c, c.phase, v('home'), v('away'), 'next', 0, v('time'))
      setMatches(all => [...all, { ...game, day: v('day'), court: v('court') }])
      setFilter('')
      report('Partida criada com acesso de mesário.')
      return open('Acesso do mesário', game.id)
    } else if (k === 'Agendar partida') {
      setMatches(all => all.map(m => (m.id === draft.id ? { ...m, day: v('day'), time: v('time'), court: v('court') } : m)))
      report(`Partida ${draft.id} reagendada.`)
    } else if (k === 'Novo registro') {
      setAdmin(old => ({ ...old, [adminTab]: [...old[adminTab], [v('a'), v('b'), v('c')]] }))
      report(`Registro adicionado em ${adminTab}.`)
    }
    setDraft(null)
  }

  function editor() {
    if (!draft) return null
    const k = draft.kind, close = () => setDraft(null)
    const c = comp(draft.id || ''), cl = club(draft.id || ''), ath = athletes.find(a => a.id === draft.id), st = stays.find(s => s.id === draft.id), m = matches.find(x => x.id === draft.id)
    const fcfg = SPORTS[formSport]
    const input = (label: string, key: string, value: string | number = '', type = 'text', extra: Record<string, unknown> = {}) => <Label name={label}><input name={key} type={type} defaultValue={value} required className={field} {...extra} /></Label>
    const check = (label: string, key: string, checked = false) => <label className="flex min-h-10 items-center gap-2.5"><input name={key} type="checkbox" defaultChecked={checked} className="size-[18px] accent-[#b8f33d]" />{label}</label>
    const manual = comps.find(x => x.id === manualId) || comps[0]
    if (k === 'Acesso do mesário' && m && !manager) {
      const change = (password: string) => {
        setMatches(all => all.map(x => x.id === m.id ? { ...x, password } : x))
        setFormError('')
        report((password ? 'Senha renovada' : 'Acesso revogado') + ' · ' + m.id)
      }
      return <Modal title={k} onClose={close}><div className="grid gap-4">
        <div><Tag tone="lime">{m.sport}</Tag><h3 className="mt-2 font-display text-xl font-bold">{nameOf(m.home)} × {nameOf(m.away)}</h3>
        <p className="text-muted">{compName(m.competition)} · {dateLabel(m.day)} · {m.time}</p></div>
        {m.password ? <>
          <Label name="Usuário"><input className={field} readOnly value={m.id} /></Label>
          <Label name="Senha temporária"><input className={field} readOnly value={m.password} /></Label>
          <p className="text-sm text-muted">Protótipo local. Abra o login em outra aba deste navegador para acompanhar a partida aqui.</p>
          <div className="flex flex-wrap gap-2"><Btn onClick={async () => {
            try { await navigator.clipboard.writeText([location.href.split('#')[0] + '#/mesa', m.id, m.password].join('\n')); setFormError('Acesso copiado.') }
            catch { setFormError('Copie os campos acima manualmente.') }
          }}>Copiar acesso</Btn><a className="inline-flex items-center px-3 text-acid hover:underline" href="#/mesa" target="_blank" rel="noopener">Abrir login ↗</a></div>
        </> : <Tag>Acesso revogado</Tag>}
        {formError && <p role="status">{formError}</p>}
        <div className="flex flex-wrap gap-2 border-t border-line pt-3"><Btn onClick={() => change(newPassword())}>Gerar nova senha</Btn>{m.password && <Btn onClick={() => change('')}>Revogar acesso</Btn>}</div>
      </div></Modal>
    }
    const actions = <div className="flex justify-end gap-2 border-t border-line pt-4"><Btn type="button" onClick={close}>Cancelar</Btn><Btn type="submit" kind="lime">Salvar</Btn></div>
    const error = formError && <p role="alert" className="flex gap-2 border border-[#5a2c25] bg-[#1d1210] p-3 text-danger"><Icon name="alert" size={18} />{formError}</p>
    const sportPicker = (locked = false) => <fieldset className="grid gap-1.5"><legend className="mb-1.5 font-mono text-[11px] tracking-[.08em] text-muted uppercase">Modalidade</legend>
      <div className="grid grid-cols-5 gap-1">{sports.map(s => <label key={s} className={`grid min-h-16 place-items-center gap-1 border px-1 py-2 text-center text-[13px] font-semibold has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-acid ${formSport === s ? 'border-acid bg-[#141d0c] text-acid' : 'border-line2 text-muted hover:border-muted'} ${locked && formSport !== s ? 'opacity-40' : ''}`}><input type="radio" name="sport" value={s} checked={formSport === s} disabled={locked && formSport !== s} onChange={() => setFormSport(s)} className="sr-only" /><Icon name={SPORTS[s].icon} size={20} />{s}</label>)}</div>
    </fieldset>

    if (k === 'Confirmar regeneração') {
      const target = comp(draft.context || '')!
      const list = gamesOf(target.id), affected = list.filter(x => x.status === 'next').length
      return <Modal title="Regenerar tabela" onClose={close}><div className="grid gap-4">
        <div className="flex gap-3 border border-[#5b4718] bg-[#16130b] p-3 text-alert"><Icon name="alert" /><p>Esta ação substitui jogos já cadastrados em <strong>{target.name}</strong>.</p></div>
        <dl className="grid grid-cols-3 border border-line text-center">{[['Substituídos', affected], ['Preservados', list.length - affected], ['Novos', preview?.length || 0]].map(([a, b]) => <div key={a} className="border-r border-line p-3 last:border-0"><dt className="font-mono text-[11px] text-muted uppercase">{a}</dt><dd className="font-display text-3xl font-bold tabular-nums">{pad(Number(b))}</dd></div>)}</dl>
        <p className="text-muted">Partidas ao vivo e encerradas, súmulas e fotos não são alteradas.</p>
        <div className="flex justify-end gap-2"><Btn onClick={close}>Cancelar</Btn><Btn kind="danger" onClick={() => generate(target)}>Confirmar regeneração</Btn></div>
      </div></Modal>
    }
    if (k === 'Excluir hospedagem') return <Modal title="Excluir hospedagem" onClose={close}><div className="grid gap-4"><p>Remover a hospedagem de <strong>{st?.delegation}</strong> ({st?.beds} vagas)?</p><div className="flex justify-end gap-2"><Btn onClick={close}>Cancelar</Btn><Btn kind="danger" onClick={() => { setStays(all => all.filter(x => x.id !== draft.id)); close(); report(`Hospedagem ${draft.id} excluída.`) }}>Excluir</Btn></div></div></Modal>
    if (k === 'Checklist da inscrição') {
      const en = entries.find(x => x.id === draft.id)!
      return <Modal title="Checklist da inscrição" onClose={close}><div className="grid gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><span className="flex items-center gap-2"><Crest club={club(en.club)} /><strong>{nameOf(en.club)}</strong></span><Tag tone={statusTone(en.status)}>{en.status}</Tag></div>
        <p className="text-muted">{compName(en.competition)} · {en.athletes} atletas · {en.id}</p>
        <ul className="divide-y divide-line border border-line">{DOCS.map((d, i) => <li key={d}><label className="flex min-h-11 items-center gap-3 px-3"><input type="checkbox" checked={en.docs[i]} disabled={!manager || en.status !== 'Pendente'} onChange={() => setEntries(all => all.map(x => (x.id === en.id ? { ...x, docs: x.docs.map((y, j) => (j === i ? !y : y)) } : x)))} className="size-[18px] accent-[#b8f33d]" /><span className="flex-1">{d}</span><Tag tone={en.docs[i] ? 'lime' : 'warn'}>{en.docs[i] ? 'OK' : 'Pendente'}</Tag></label></li>)}</ul>
        {!manager && en.status === 'Pendente' && <div className="flex justify-end gap-2"><Btn kind="danger" onClick={() => { decideEntry(en, 'Rejeitada'); close() }}>Recusar</Btn><Btn kind="lime" disabled={!en.docs.every(Boolean)} onClick={() => { decideEntry(en, 'Aprovada'); close() }}>Aprovar</Btn></div>}
        {manager && <p className="text-[13px] text-dim">Marque os documentos já enviados. A aprovação é feita pelo organizador.</p>}
      </div></Modal>
    }
    return <Modal title={k} onClose={close} wide={k.includes('competição')}>
      <form className="grid gap-4" onSubmit={save} noValidate={false}>
        {error}
        {isAdmin && k.includes('competição') && <>
          <Label name="Campeonato"><input name="championship" required readOnly className={field} value={c?.championship || draft.context || ''} /></Label>
          {sportPicker(!!c && gamesOf(c.id).length > 0)}
          <div className="grid gap-3 sm:grid-cols-[1fr_120px]">{input('Nome da competição / categoria', 'name', c?.name, 'text', { placeholder: `Ex.: Copa de ${formSport} 2026` })}{input('Temporada', 'season', c?.season || '2026')}</div>
          <fieldset key={formSport} className="grid gap-3 border border-line bg-inset p-3"><legend className="px-1 font-mono text-[11px] tracking-[.08em] text-acid uppercase">Formato · {formSport}</legend>
            {formSport === 'Vôlei' ? <div className="grid grid-cols-3 gap-3">
              <Label name="Partida"><select name="bestOf" defaultValue={c?.sport === 'Vôlei' ? c.settings.bestOf : 5} className={field}><option value={3}>Melhor de 3</option><option value={5}>Melhor de 5</option></select></Label>
              {input('Pontos por set', 'setPoints', c?.sport === 'Vôlei' ? c.settings.setPoints : 25, 'number', { min: 15, max: 30 })}
              {input('Tie-break', 'tiePoints', c?.sport === 'Vôlei' ? c.settings.tiePoints : 15, 'number', { min: 10, max: 25 })}
            </div> : <div className="grid grid-cols-2 gap-3">
              {input(`${fcfg.period}s`, 'periods', c?.sport === formSport ? c.settings.periods : fcfg.defaults.periods, 'number', { min: 1, max: 4 })}
              {input(`Duração do ${fcfg.period.toLowerCase()} (min)`, 'periodMin', c?.sport === formSport ? c.settings.periodMin : fcfg.defaults.periodMin, 'number', { min: 5, max: 60 })}
            </div>}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono text-xs sm:grid-cols-4">{[['Em quadra', fcfg.onCourt], ['Elenco máx.', fcfg.roster], ['Pontuação', fcfg.pointsRule], ['Empate', fcfg.draws ? 'Permitido' : 'Não há']].map(([a, b]) => <div key={a}><dt className="text-dim uppercase">{a}</dt><dd className="text-ink">{b}</dd></div>)}</dl>
          </fieldset>
          <Label name="Regulamento" hint="Modelo carregado conforme a modalidade. Edite livremente."><textarea key={`rules-${formSport}`} name="rules" required defaultValue={c?.sport === formSport ? c.rules : fcfg.rules} className={`${field} py-2`} rows={3} /></Label>
          <div className="flex flex-wrap gap-x-6">{check('Inscrições abertas', 'open', c?.open ?? true)}{check('Ativar módulo JIFS (saúde e hospedagem)', 'jifs', c?.jifs)}</div>
        </>}
        {k.includes('clube') && <>{input('Nome do clube', 'name', cl?.name)}<div className="grid grid-cols-[1fr_110px] gap-3">{input('Cidade · UF', 'city', cl?.city)}{input('Sigla', 'code', cl?.code, 'text', { maxLength: 4 })}</div></>}
        {k.includes('atleta') && <>
          {sportPicker()}
          {input('Nome completo', 'name', ath?.name)}
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_90px]">
            {manager ? <Label name="Clube"><input className={field} value="Aurora EC" readOnly /></Label> : <Label name="Clube"><select name="club" defaultValue={ath?.club || draft.context || MY_CLUB} className={field}>{clubs.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Label>}
            <Label name={`Posição · ${formSport}`}><select key={formSport} name="position" defaultValue={ath?.sport === formSport ? ath.position : fcfg.positions[0]} className={field}>{fcfg.positions.map(p => <option key={p}>{p}</option>)}</select></Label>
            {input('Nº', 'number', ath?.number ?? '', 'number', { min: 0, max: 99 })}
          </div>
          <div className="grid gap-3 sm:grid-cols-2"><Label name="Situação"><select name="status" defaultValue={ath?.status || 'Pendente'} className={field}>{['Regular', 'Pendente', 'Suspenso'].map(s => <option key={s}>{s}</option>)}</select></Label><div className="self-end">{check('Menor de 18 anos', 'minor', ath?.minor)}</div></div>
        </>}
        {k === 'Nova inscrição' && <>
          {manager ? <Label name="Clube"><input className={field} value="Aurora EC" readOnly /></Label> : <Label name="Clube"><select name="club" className={field}>{clubs.map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Label>}
          <Label name="Competição (inscrições abertas)"><select name="competition" defaultValue={draft.context} className={field}>{comps.filter(x => x.open).map(x => <option key={x.id} value={x.id}>{x.name} · {x.sport}</option>)}</select></Label>
          {input('Atletas inscritos', 'athletes', '', 'number', { min: 1, max: 40 })}
          <fieldset className="grid border border-line"><legend className="mb-1.5 font-mono text-[11px] tracking-[.08em] text-muted uppercase">Checklist de documentos</legend>{DOCS.map((d, i) => <div key={d} className="border-b border-line px-3 last:border-0">{check(d, `doc${i}`)}</div>)}</fieldset>
        </>}
        {k.includes('hospedagem') && <>{input('Delegação / equipe', 'name', st?.delegation)}{input('Local', 'location', st?.location)}<div className="grid grid-cols-2 gap-3">{input('Vagas', 'beds', st?.beds, 'number', { min: 1 })}{input('Check-in', 'checkin', st?.checkin || dates(), 'date')}</div></>}
        {k === 'Nova partida' && manual && <>
          <Label name="Competição"><select className={field} name="competition" value={manual.id} onChange={e => setManualId(e.target.value)}>{comps.map(x => <option key={x.id} value={x.id}>{x.name} · {x.sport}</option>)}</select></Label>
          <div key={manual.id} className="grid gap-3">
            {['home','away'].map(side => <Label key={side} name={side === 'home' ? 'Mandante' : 'Visitante'}><select className={field} name={side} required defaultValue=""><option value="">Selecione a equipe</option>{teamsOf(manual.id).map(id => <option key={id} value={id}>{nameOf(id)}</option>)}</select></Label>)}
            {teamsOf(manual.id).length < 2 && <p className="text-alert">Aprove pelo menos duas equipes nesta competição.</p>}
            <div className="grid grid-cols-2 gap-3">{input('Data','day',dates(),'date')}{input('Hora','time','19:00','time')}</div>
            {input('Local','court',SPORTS[manual.sport].venue)}
          </div>
          <p className="text-muted">O acesso do mesário será criado ao salvar.</p>
        </>}
        {k === 'Agendar partida' && <><p className="text-muted">{m && `${nameOf(m.home)} × ${nameOf(m.away)} · ${m.sport}`}</p><div className="grid grid-cols-2 gap-3">{input('Data', 'day', m?.day, 'date')}{input('Hora', 'time', m?.time, 'time')}</div>{input('Local', 'court', m?.court)}</>}
        {k === 'Novo registro' && ADMIN_HEAD[adminTab].map((h, i) => <div key={h}>{input(h, ['a', 'b', 'c'][i])}</div>)}
        {actions}
      </form>
    </Modal>
  }

  // ---------- Telas ----------
  function dashboard() {
    const kpis: [string, string, string][] = cfg ? sportKpis(sport as Sport, games) : [['Competições', pad(comps.length), `${comps.filter(c => c.open).length} com inscrições abertas`], ['Ao vivo', pad(live.length), `${upcoming.length} jogos agendados`], [manager ? 'Atletas' : 'Clubes', pad(manager ? visibleAthletes.length : visibleClubs.length), manager ? 'elenco em 5 modalidades' : 'com inscrição ativa']]
    kpis.push(['Inscrições pendentes', pad(pending.length), manager ? 'aguardando o organizador' : 'aguardando sua decisão'])
    const featured = live[0]
    const total = subs.length, approved = subs.filter(e => e.status === 'Aprovada').length
    const shortcuts: [string, string, () => void][] = manager
      ? [['plus', 'Nova inscrição', () => open('Nova inscrição')], ['plus', `Novo atleta${cfg ? ` de ${sport}` : ''}`, () => open('Novo atleta')], ['users', 'Meu elenco', () => go(`/clubes/${MY_CLUB}`)], ['file', 'Resultados', () => go('/resultados')]]
      : [[isAdmin ? 'trophy' : 'plus', isAdmin ? 'Campeonatos' : 'Nova partida', () => isAdmin ? go('/campeonatos') : open('Nova partida')], ['activity', 'Súmula digital', () => go('/partidas')], ['file', 'Emitir boletim', () => go('/resultados')], ['bracket', 'Gerar chaveamento', () => go('/tabelas')]]
    return <>
      <PageTitle title="Visão geral" context={cfg ? sport : 'Multiesporte'} sub={cfg ? `${formatSummary(sport as Sport)} · ${cfg.onCourt} em quadra · ${cfg.pointsRule}` : 'Todas as modalidades. Escolha uma para configurar o painel para ela.'} action={<Btn kind="lime" onClick={shortcuts[0][2]}><Icon name="plus" size={16} />{shortcuts[0][1]}</Btn>} />
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-[3px] border border-line bg-line lg:grid-cols-4">
        {kpis.map(([label, value, detail], i) => <div key={label} className="bg-panel px-4 py-3.5"><p className="font-mono text-[11px] tracking-[.08em] text-muted uppercase">{label}</p><p className={`mt-1 font-display text-[40px] leading-none font-bold tabular-nums ${i === 0 && live.length && cfg ? 'text-acid' : ''}`}>{value}</p><p className="mt-1 text-[13px] text-dim">{detail}</p></div>)}
      </div>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
        <div className="grid content-start gap-4">
          <Panel title={<span className="flex items-center gap-2">Partidas ao vivo {live.length > 0 && <Tag tone="lime" dot>{live.length} live</Tag>}</span>} action={<Btn kind="ghost" size="sm" onClick={() => go('/partidas')}>Todas <Icon name="chevron" size={14} /></Btn>}>
            {featured ? (() => {
              const s = settingsOf(featured), fc = SPORTS[featured.sport], volley = featured.sport === 'Vôlei'
              const label = volley ? `${featured.period === s.bestOf ? 'Tie-break' : `${featured.period}º set`} // ${featured.points.join('–')}` : `${featured.period}º ${fc.period.toLowerCase()} // ${clock(fc.countdown ? Math.max(0, s.periodMin * 60 - featured.seconds) : featured.seconds)}`
              return <div className="grid lg:grid-cols-[1fr_200px]">
                <button onClick={() => toMatch(featured)} className="grid gap-4 p-4 text-left hover:bg-inset">
                  <span className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs uppercase"><span className="flex items-center gap-1.5 text-muted"><Icon name={fc.icon} size={14} />{featured.sport} · {compName(featured.competition)}</span><span className="text-acid">{label}</span></span>
                  <span className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3">
                    <span className="truncate text-right font-display text-xl font-bold uppercase sm:text-2xl">{nameOf(featured.home)}</span>
                    <span className="flex items-center gap-2"><Digit big>{featured.score[0]}</Digit><span className="text-dim">–</span><Digit big>{featured.score[1]}</Digit></span>
                    <span className="truncate font-display text-xl font-bold uppercase sm:text-2xl">{nameOf(featured.away)}</span>
                  </span>
                  {volley && <span className="text-center font-mono text-xs text-muted">Parciais: {featured.sets.join(' · ')} · atual {featured.points.join('-')}</span>}
                </button>
                <div className="grid content-between gap-3 border-t border-line p-4 lg:border-t-0 lg:border-l">
                  <ol className="grid gap-1.5">{featured.log.slice(0, 3).map((l, i) => <li key={i} className="truncate font-mono text-xs text-muted"><span className="text-acid">{l.split(' — ')[0]}</span> {l.split(' — ')[1]}</li>)}</ol>
                  <Btn kind="outline" onClick={() => toMatch(featured)}><Icon name="activity" size={16} />{manager ? 'Acompanhar' : 'CourtScore'}</Btn>
                </div>
              </div>
            })() : <p className="p-4 text-muted">Nenhuma partida {cfg ? `de ${sport.toLowerCase()} ` : ''}ao vivo agora.</p>}
            {live.length > 1 && <ul className="divide-y divide-line border-t border-line">{live.slice(1).map(m => <li key={m.id}><button onClick={() => toMatch(m)} className="grid w-full grid-cols-[24px_1fr_auto] items-center gap-3 px-4 py-2.5 text-left hover:bg-inset"><Icon name={SPORTS[m.sport].icon} size={16} className="text-acid" /><span className="truncate">{nameOf(m.home)} <span className="text-dim">×</span> {nameOf(m.away)}</span><span className="font-display text-xl font-bold tabular-nums">{m.score.join(' – ')}</span></button></li>)}</ul>}
          </Panel>
          <Panel title={`Próximos jogos${cfg ? ` · ${sport}` : ''}`} action={<span className="font-mono text-[11px] text-dim">{upcoming.length} agendados</span>}>
            {upcoming.length ? <ol className="divide-y divide-line">{upcoming.slice(0, 5).map(m => <li key={m.id}><button onClick={() => toMatch(m)} className="grid w-full grid-cols-[64px_1fr_auto] items-center gap-3 px-4 py-2.5 text-left hover:bg-inset">
              <span className="font-mono text-sm"><span className="block text-acid">{m.time}</span><span className="text-[11px] text-dim uppercase">{m.day === dates() ? 'hoje' : dateLabel(m.day)}</span></span>
              <span className="min-w-0"><strong className="block truncate">{nameOf(m.home)} <span className="font-normal text-dim">×</span> {nameOf(m.away)}</strong><span className="block truncate text-[13px] text-muted">{m.court} · {compName(m.competition)}</span></span>
              {!cfg ? <Tag>{m.sport}</Tag> : <Tag>{m.phase === phases[0] ? 'Grupos' : m.phase}</Tag>}
            </button></li>)}</ol> : <p className="p-4 text-muted">Sem jogos agendados.</p>}
          </Panel>
        </div>
        <div className="grid content-start gap-4">
          <Panel title="Pendências de inscrição" action={<Btn kind="ghost" size="sm" onClick={() => go('/competicoes')}>Fila <Icon name="chevron" size={14} /></Btn>}>
            <div className="grid gap-3 p-4">
              <div><div className="mb-1.5 flex justify-between font-mono text-xs text-muted"><span>APROVADAS</span><span>{approved}/{total}</span></div><div className="h-1.5 bg-line"><div className="h-full bg-acid" style={{ width: `${total ? (approved / total) * 100 : 0}%` }} /></div></div>
              {pending.length ? <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">{pending.slice(0, 4).map(e => { const miss = e.docs.filter(d => !d).length; return <li key={e.id}><button onClick={() => open('Checklist da inscrição', e.id)} className="flex w-full items-start gap-2.5 border border-line bg-inset p-3 text-left hover:border-muted"><Icon name={miss ? 'alert' : 'check'} size={16} className={`mt-0.5 ${miss ? 'text-alert' : 'text-acid'}`} /><span className="min-w-0"><strong className="block truncate">{nameOf(e.club)}</strong><span className="block truncate text-[13px] text-muted">{compName(e.competition)}</span><span className={`font-mono text-[11px] uppercase ${miss ? 'text-alert' : 'text-acid'}`}>{miss ? `${miss} documento(s) pendente(s)` : 'Pronta para aprovação'}</span></span></button></li> })}</ul> : <p className="text-muted">Nenhuma inscrição pendente.</p>}
            </div>
          </Panel>
          <Panel title="Atalhos operacionais"><div className="grid gap-px bg-line">{shortcuts.map(([icon, label, fn]) => <button key={label} onClick={fn} className="flex min-h-11 items-center gap-3 bg-panel px-4 text-left hover:bg-inset hover:text-acid"><Icon name={icon} size={16} className="text-muted" /><span className="flex-1">{label}</span><Icon name="chevron" size={14} className="text-dim" /></button>)}</div></Panel>
          {!cfg && <Panel title="Modalidades"><ul className="divide-y divide-line">{available.map(s => { const g = roleMatches.filter(m => m.sport === s); return <li key={s}><button onClick={() => setSport(s)} className="grid w-full grid-cols-[22px_1fr_auto_auto] items-center gap-3 px-4 py-2.5 text-left hover:bg-inset"><Icon name={SPORTS[s].icon} size={18} className="text-acid" /><span><strong className="font-display text-[17px] uppercase">{s}</strong><span className="block font-mono text-[11px] text-dim">{formatSummary(s)}</span></span><span className="font-mono text-xs text-muted">{roleComps.filter(c => c.sport === s).length} comp.</span>{g.some(m => m.status === 'live') ? <Tag tone="lime" dot>Live</Tag> : <Tag>{g.filter(m => m.status === 'next').length} jogos</Tag>}</button></li> })}</ul></Panel>}
        </div>
      </div>
    </>
  }

  function competitionsPage() {
    const list = comps.filter(c => search(c.name))
    const queue = subs.filter(e => (!filter || e.status === filter) && search(`${nameOf(e.club)} ${compName(e.competition)}`)).sort((a, b) => Number(b.status === 'Pendente') - Number(a.status === 'Pendente'))
    return <>
      {organizer && account && <Panel title="Regulamento geral" action={<Tag>Zenith</Tag>}><p className="whitespace-pre-wrap p-4">{account.rules}</p></Panel>}
      <PageTitle title="Competições & Inscrições" context={cfg ? sport : undefined} action={isAdmin ? <Btn kind="lime" onClick={() => go('/campeonatos')}>Configurar campeonatos</Btn> : <Btn kind="lime" disabled={!comps.some(c => c.open)} onClick={() => open('Nova inscrição')}><Icon name="plus" size={16} />Nova inscrição</Btn>} />
      <div className="grid gap-2 sm:grid-cols-[1fr_220px]"><input aria-label="Buscar" placeholder="Buscar clube ou competição…" className={field} value={query} onChange={e => setQuery(e.target.value)} /><select aria-label="Situação" className={field} value={filter} onChange={e => setFilter(e.target.value)}><option value="">Todas as situações</option><option>Pendente</option><option>Aprovada</option><option>Rejeitada</option></select></div>
      <Panel title={manager ? 'Minhas inscrições' : 'Fila de inscrições / aprovação'} action={<span className="font-mono text-[11px] text-alert">{pending.length} PENDENTES</span>}>
        {queue.length ? <Table label="Fila de inscrições" head={['Clube', 'Competição', ...(cfg ? [] : ['Modalidade']), ['Atletas', 'text-right'], 'Documentos', 'Status', ['Ações', 'text-right']]}>
          {queue.map(e => { const cc = comp(e.competition)!, ok = e.docs.filter(Boolean).length; return <tr key={e.id} className="hover:bg-inset">
            <td><span className="flex items-center gap-2"><Crest club={club(e.club)} /><span className="font-semibold">{nameOf(e.club)}</span></span></td>
            <td className="text-muted">{cc.name}</td>
            {!cfg && <td><span className="flex items-center gap-1.5 text-muted"><Icon name={SPORTS[cc.sport].icon} size={14} />{cc.sport}</span></td>}
            <td className="text-right font-mono tabular-nums">{e.athletes}<span className="text-dim">/{SPORTS[cc.sport].roster}</span></td>
            <td><span className={`font-mono text-xs ${ok === 3 ? 'text-acid' : 'text-alert'}`}>{ok}/3</span> <span className="ml-1 inline-flex gap-0.5 align-middle">{e.docs.map((d, i) => <i key={i} className={`h-2 w-3 ${d ? 'bg-acid' : 'bg-line2'}`} />)}</span></td>
            <td><Tag tone={statusTone(e.status)}>{e.status}</Tag></td>
            <td><span className="flex justify-end gap-1.5">{!manager && e.status === 'Pendente' ? <><Btn size="sm" kind="outline" disabled={ok < 3} title={ok < 3 ? 'Checklist incompleto' : undefined} onClick={() => decideEntry(e, 'Aprovada')}>Aprovar</Btn><Btn size="sm" kind="danger" onClick={() => decideEntry(e, 'Rejeitada')}>Recusar</Btn></> : null}<Btn size="sm" kind="ghost" onClick={() => open('Checklist da inscrição', e.id)}>Checklist</Btn></span></td>
          </tr> })}
        </Table> : <div className="p-4"><Empty /></div>}
      </Panel>
      <Panel title="Competições" action={<span className="font-mono text-[11px] text-dim">{list.length} NO ESCOPO</span>}>
        {list.length ? <ul className="divide-y divide-line">{list.map(c => { const g = gamesOf(c.id); return <li key={c.id}><button onClick={() => go(`/competicoes/${c.id}`)} className="grid w-full grid-cols-[32px_1fr_auto] items-center gap-3 px-4 py-3 text-left hover:bg-inset">
          <span className="grid size-8 place-items-center border border-line2 text-acid"><Icon name={SPORTS[c.sport].icon} size={17} /></span>
          <span className="min-w-0"><strong className="block truncate">{c.name}</strong><span className="flex flex-wrap gap-x-3 font-mono text-xs text-muted"><span>{c.phase}</span><span>{teamsOf(c.id).length} equipes</span><span>{g.filter(m => m.status === 'done').length}/{g.length} jogos</span><span>{formatOf(c.sport, c.settings)}</span></span></span>
          <span className="flex items-center gap-2">{c.jifs && <Tag>JIFS</Tag>}<Tag tone={c.open ? 'lime' : 'neutral'}>{c.open ? 'Inscrições abertas' : 'Inscrições encerradas'}</Tag><Icon name="chevron" size={15} className="text-dim" /></span>
        </button></li> })}</ul> : <div className="p-4"><Empty /></div>}
      </Panel>
    </>
  }

  function competitionDetail(c: Competition) {
    const g = gamesOf(c.id).filter(m => !manager || m.home === MY_CLUB || m.away === MY_CLUB)
    return <>
      <PageTitle title={c.name} context={c.sport} sub={`${c.season} · ${c.phase} · ${formatOf(c.sport, c.settings)}`} action={manager ? (c.open && <Btn kind="lime" onClick={() => open('Nova inscrição', undefined, c.id)}>Inscrever Aurora EC</Btn>) : <><Btn onClick={() => { setCompetitions(all => all.map(x => (x.id === c.id ? { ...x, open: !x.open } : x))); report(`${c.name}: inscrições ${c.open ? 'encerradas' : 'abertas'}.`) }}>{c.open ? 'Encerrar inscrições' : 'Abrir inscrições'}</Btn>{isAdmin && <Btn onClick={() => open('Editar competição', c.id)}><Icon name="edit" size={16} />Editar</Btn>}<Btn kind="lime" onClick={() => { setSelected(c.id); go('/tabelas') }}>Tabela & chaves</Btn></>} />
      <div className="grid gap-4 lg:grid-cols-[1fr_320px]">
        <Panel title="Regulamento" action={<Btn size="sm" kind="ghost" onClick={() => go(`/campeonatos/${c.id}/boletim`)}>Boletim oficial <Icon name="arrowUp" size={14} /></Btn>}><p className="p-4 leading-relaxed whitespace-pre-wrap">{c.rules}</p></Panel>
        <Panel title="Parâmetros da modalidade"><dl className="divide-y divide-line">{[['Modalidade', c.sport], ['Formato', formatOf(c.sport, c.settings)], ['Em quadra', SPORTS[c.sport].onCourt], ['Elenco máximo', SPORTS[c.sport].roster], ['Pontuação', SPORTS[c.sport].pointsRule], ['Módulo JIFS', c.jifs ? 'Ativo' : 'Inativo']].map(([a, b]) => <div key={a} className="flex justify-between gap-3 px-4 py-2"><dt className="font-mono text-xs text-muted uppercase">{a}</dt><dd className="text-right">{b}</dd></div>)}</dl></Panel>
      </div>
      <Standings sport={c.sport} rows={rank(g.filter(m => m.phase === phases[0]), c.sport, teamsOf(c.id))} name={nameOf} />
      <Panel title="Jogos">{g.length ? <ul className="divide-y divide-line">{g.map(m => <li key={m.id}><button onClick={() => toMatch(m)} className="grid w-full grid-cols-[80px_1fr_auto] items-center gap-3 px-4 py-2.5 text-left hover:bg-inset"><span className="font-mono text-xs text-muted">{dateLabel(m.day)} {m.time}</span><span className="truncate">{nameOf(m.home)} <span className="text-dim">×</span> {nameOf(m.away)} <span className="text-[13px] text-dim">· {m.phase}</span></span>{m.status === 'next' ? <Tag>Agendado</Tag> : <span className={`font-display text-xl font-bold tabular-nums ${m.status === 'live' ? 'text-acid' : ''}`}>{m.score.join(' – ')}</span>}</button></li>)}</ul> : <p className="p-4 text-muted">Sem jogos cadastrados.</p>}</Panel>
    </>
  }

  function clubsPage() {
    const scoped = visibleAthletes.filter(a => (!clubDetail || a.club === clubDetail.id) && (!filter || a.position === filter) && search(`${a.name} ${nameOf(a.club)}`))
    const showJifs = !!clubDetail && jifsComps.some(c => inSport(c.sport) && entries.some(e => e.club === clubDetail.id && e.competition === c.id && e.status !== 'Rejeitada'))
    const tabsList = clubDetail ? ['Atletas', ...(showJifs ? ['JIFS · Saúde'] : [])] : ['Atletas', ...(manager ? [] : ['Clubes'])]
    const clubsList = visibleClubs.filter(c => search(`${c.name} ${c.city}`))
    return <>
      <PageTitle title={clubDetail ? clubDetail.name : 'Clubes & Atletas'} context={cfg ? sport : undefined} sub={clubDetail ? `${clubDetail.city} · ${athletes.filter(a => a.club === clubDetail.id).length} atletas em ${new Set(athletes.filter(a => a.club === clubDetail.id).map(a => a.sport)).size} modalidades` : undefined}
        action={!organizer && <>{clubDetail && <Btn onClick={() => open('Editar clube', clubDetail.id)}><Icon name="edit" size={16} />Editar clube</Btn>}{!clubDetail && !manager && <Btn onClick={() => open('Novo clube')}>Novo clube</Btn>}<Btn kind="lime" onClick={() => open('Novo atleta', undefined, clubDetail?.id)}><Icon name="plus" size={16} />Novo atleta{cfg ? ` · ${sport}` : ''}</Btn></>} />
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" aria-label="Seções" className="flex border border-line2">{tabsList.map(t => <button role="tab" aria-selected={clubTab === t} key={t} onClick={() => { setClubTab(t); setQuery(''); setFilter('') }} className={`min-h-10 px-3.5 font-semibold ${clubTab === t ? 'bg-panel text-acid shadow-[inset_0_-2px_0_#b8f33d]' : 'text-muted hover:text-ink'}`}>{t}</button>)}</div>
        <input aria-label="Buscar" placeholder={clubTab === 'Clubes' ? 'Buscar clube ou cidade…' : 'Buscar atleta…'} className={`${field} min-w-[200px] flex-1`} value={query} onChange={e => setQuery(e.target.value)} />
        {clubTab !== 'Clubes' && cfg && <select aria-label="Posição" className={`${field} w-auto`} value={filter} onChange={e => setFilter(e.target.value)}><option value="">Todas as posições</option>{cfg.positions.map(p => <option key={p}>{p}</option>)}</select>}
      </div>
      {clubTab === 'Clubes' ? (clubsList.length ? <Panel><Table label="Clubes" head={['Clube', 'Cidade', ['Atletas', 'text-right'], 'Modalidades', ['', 'text-right']]}>{clubsList.map(c => { const own = visibleAthletes.filter(a => a.club === c.id && inSport(a.sport)); return <tr key={c.id} className="hover:bg-inset"><td><span className="flex items-center gap-2"><Crest club={c} /><strong>{c.name}</strong></span></td><td className="text-muted">{c.city}</td><td className="text-right font-mono">{own.length}</td><td><span className="flex gap-1.5 text-muted">{[...new Set(own.map(a => a.sport))].map(s => <Icon key={s} name={SPORTS[s].icon} size={15} />)}</span></td><td className="text-right"><Btn size="sm" onClick={() => go(`/clubes/${c.id}`)}>Abrir</Btn></td></tr> })}</Table></Panel> : <Empty />)
        : !scoped.length ? <Empty /> : clubTab === 'JIFS · Saúde' ? <Panel title="Documentação JIFS" action={<Tag tone="lime">Módulo ativo</Tag>}>
          <Table label="Documentação JIFS" head={['Atleta', 'Modalidade', 'Menor', ...JIFS_DOCS]}>{scoped.map(a => <tr key={a.id}><td className="font-semibold">{a.name}</td><td className="text-muted">{a.sport}</td><td className="font-mono text-xs">{a.minor ? 'SIM' : 'NÃO'}</td>{JIFS_DOCS.map((d, i) => <td key={d}>{i === 2 && !a.minor ? <span className="font-mono text-xs text-dim">N/A</span> : <label className="inline-flex min-h-8 items-center gap-2"><input type="checkbox" aria-label={`${d} de ${a.name}`} disabled={organizer} checked={a.docs[i]} onChange={() => setAthletes(all => all.map(x => (x.id === a.id ? { ...x, docs: x.docs.map((y, j) => (j === i ? !y : y)) } : x)))} className="size-[18px] accent-[#b8f33d]" /><span className={`font-mono text-xs ${a.docs[i] ? 'text-acid' : 'text-alert'}`}>{a.docs[i] ? 'OK' : 'PENDENTE'}</span></label>}</td>)}</tr>)}</Table>
        </Panel> : <Panel><Table label="Atletas" head={[['Nº', 'w-14'], 'Atleta', 'Posição', ...(cfg ? [] : ['Modalidade']), ...(clubDetail ? [] : ['Clube']), 'Situação', ['', 'text-right']]}>{scoped.sort((a, b) => a.number - b.number).map(a => <tr key={a.id} className="hover:bg-inset">
          <td className="font-display text-xl font-bold text-acid tabular-nums">{a.number}</td>
          <td><strong>{a.name}</strong>{a.minor && <span className="ml-2 font-mono text-[11px] text-alert">SUB-18</span>}<span className="block font-mono text-[11px] text-dim">{a.id}</span></td>
          <td className="text-muted">{a.position}</td>
          {!cfg && <td><span className="flex items-center gap-1.5 text-muted"><Icon name={SPORTS[a.sport].icon} size={14} />{a.sport}</span></td>}
          {!clubDetail && <td><button className="hover:text-acid" onClick={() => go(`/clubes/${a.club}`)}>{nameOf(a.club)}</button></td>}
          <td><Tag tone={a.status === 'Regular' ? 'lime' : a.status === 'Pendente' ? 'warn' : 'danger'}>{a.status}</Tag></td>
          <td className="text-right">{!organizer && <Btn size="sm" kind="ghost" onClick={() => open('Editar atleta', a.id)}>Editar</Btn>}</td>
        </tr>)}</Table></Panel>}
    </>
  }

  function tablesPage() {
    if (!comps.length) return <Empty detail={`Nenhuma competição${cfg ? ` de ${sport}` : ''} no seu escopo.`} />
    const c = comps.find(x => x.id === selected) || comps[0]
    const g = gamesOf(c.id), groups = g.filter(m => m.phase === phases[0]), semis = g.filter(m => m.phase === phases[1]), final = g.find(m => m.phase === phases[2])
    return <>
      <PageTitle title="Tabela & Chaveamento" context={c.sport} sub={`${c.name} · ${c.phase}`} action={<><Btn onClick={() => exportCsv(g, `${c.id}-tabela.csv`)}><Icon name="download" size={16} />Exportar CSV</Btn><Btn onClick={() => advance(c)}>Avançar fase <Icon name="arrow" size={16} /></Btn><Btn kind="lime" onClick={() => previewSchedule(c)}>Prévia da tabela</Btn></>} />
      <select aria-label="Competição" className={`${field} max-w-md`} value={c.id} onChange={e => { setSelected(e.target.value); setPreview(null) }}>{comps.map(x => <option key={x.id} value={x.id}>{x.name}{cfg ? '' : ` · ${x.sport}`}</option>)}</select>
      {preview && <div className="border border-[#5b4718] bg-[#16130b]">
        <div className="flex flex-wrap items-center gap-3 border-b border-[#5b4718] px-4 py-3"><Icon name="alert" className="text-alert" /><p className="flex-1 text-alert"><strong>Prévia:</strong> {preview.length} confrontos em turno único. {g.length ? 'Regenerar substituirá os jogos agendados já cadastrados.' : 'Nada foi salvo ainda.'}</p><Btn kind="ghost" size="sm" onClick={() => setPreview(null)}>Descartar</Btn><Btn kind="lime" size="sm" disabled={!preview.length} onClick={() => (g.length ? open('Confirmar regeneração', undefined, c.id) : generate(c))}>{g.length ? 'Confirmar regeneração' : 'Gerar tabela'}</Btn></div>
        {preview.length ? <ol className="grid gap-px bg-[#2a2310] sm:grid-cols-2 lg:grid-cols-3">{preview.map((m, i) => <li key={m.id} className="flex gap-3 bg-[#16130b] px-4 py-2"><span className="font-mono text-xs text-dim">R{pad(i + 1)}</span><span className="flex-1 truncate">{nameOf(m.home)} × {nameOf(m.away)}</span><span className="font-mono text-xs text-muted">{dateLabel(m.day)}</span></li>)}</ol> : <p className="p-4 text-muted">São necessárias ao menos 2 equipes aprovadas.</p>}
      </div>}
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <Standings sport={c.sport} rows={rank(groups, c.sport, teamsOf(c.id))} name={nameOf} title="Fase de grupos · Grupo A" qualify={4} />
        <Panel title="Jogos do grupo" action={<span className="font-mono text-[11px] text-dim">{groups.filter(m => m.status === 'done').length}/{groups.length} encerrados</span>}>
          {groups.length ? <ul className="divide-y divide-line">{groups.map(m => <li key={m.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-2"><span className="min-w-0"><span className="block truncate">{nameOf(m.home)} <span className="text-dim">×</span> {nameOf(m.away)}</span><span className="font-mono text-xs text-muted">{dateLabel(m.day)} · {m.time} · {m.court}</span></span>{m.status === 'next' ? <Btn size="sm" onClick={() => open('Agendar partida', m.id)}><Icon name="calendar" size={14} />Agendar</Btn> : <button onClick={() => toMatch(m)} className={`font-display text-xl font-bold tabular-nums hover:text-acid ${m.status === 'live' ? 'text-acid' : ''}`}>{m.score.join(' – ')}</button>}</li>)}</ul> : <p className="p-4 text-muted">Gere a tabela para criar os jogos.</p>}
        </Panel>
      </div>
      <Panel title="Chaveamento · mata-mata" action={<span className="font-mono text-[11px] text-dim">{c.sport === 'Vôlei' ? 'Placar em sets' : `Placar em ${SPORTS[c.sport].unit.toLowerCase()}`}</span>}><Bracket semis={[semis[0], semis[1]]} final={final} name={nameOf} open={toMatch} /></Panel>
    </>
  }

  function matchesPage() {
    const list = games.filter(m => !filter || m.status === filter).sort((a, b) => ['live', 'next', 'done'].indexOf(a.status) - ['live', 'next', 'done'].indexOf(b.status) || (a.day + a.time).localeCompare(b.day + b.time))
    return <>
      <PageTitle title="Partidas" action={!manager && <Btn kind="lime" disabled={!comps.length} onClick={() => open('Nova partida')}><Icon name="plus" size={16} />Nova partida</Btn>} context={cfg ? sport : undefined} sub={cfg ? `CourtScore configurado para ${sport.toLowerCase()}: ${formatSummary(sport as Sport)} · ${cfg.scoring.length > 1 ? 'pontuação +1/+2/+3' : sport === 'Vôlei' ? 'pontos por set' : 'gols'}${cfg.foulLimit ? ` · limite de ${cfg.foulLimit} faltas por período` : ''}` : 'Selecione uma partida; o CourtScore se adapta à modalidade dela.'} />
      <div role="group" aria-label="Status" className="flex flex-wrap gap-1">{[['', 'Todas'], ['live', 'Ao vivo'], ['next', 'Agendadas'], ['done', 'Encerradas']].map(([v, l]) => <Btn key={v} size="sm" kind={filter === v ? 'outline' : 'ghost'} aria-pressed={filter === v} onClick={() => setFilter(v)}>{l} <span className="font-mono text-xs text-dim">{v ? games.filter(m => m.status === v).length : games.length}</span></Btn>)}</div>
      {list.length ? <Panel><Table label="Partidas" head={['Status', 'Partida', ...(cfg ? [] : ['Modalidade']), 'Competição', 'Data', ['Placar', 'text-right'], ['', 'text-right']]}>{list.map(m => <tr key={m.id} className="hover:bg-inset">
        <td><Tag tone={m.status === 'live' ? 'lime' : m.status === 'next' ? 'neutral' : 'neutral'} dot={m.status === 'live'}>{m.status === 'live' ? 'Ao vivo' : m.status === 'next' ? 'Agendada' : 'Encerrada'}</Tag></td>
        <td><strong>{nameOf(m.home)}</strong> <span className="text-dim">×</span> <strong>{nameOf(m.away)}</strong><span className="block font-mono text-[11px] text-dim">{m.id} · {m.court}</span></td>
        {!cfg && <td><span className="flex items-center gap-1.5 text-muted"><Icon name={SPORTS[m.sport].icon} size={14} />{m.sport}</span></td>}
        <td className="text-muted">{compName(m.competition)}<span className="block text-[13px] text-dim">{m.phase}</span></td>
        <td className="font-mono text-xs whitespace-nowrap text-muted">{dateLabel(m.day)} · {m.time}</td>
        <td className={`text-right font-display text-xl font-bold tabular-nums ${m.status === 'live' ? 'text-acid' : ''}`}>{m.status === 'next' ? <span className="text-dim">– : –</span> : m.score.join(' : ')}</td>
        <td className="text-right"><div className="flex justify-end gap-2">{!manager && m.status !== 'done' && <Btn size="sm" onClick={() => open('Acesso do mesário', m.id)}>Ver acesso</Btn>}<Btn size="sm" kind={m.status === 'live' && !manager ? 'lime' : 'normal'} onClick={() => toMatch(m)}>{manager ? 'Ver' : m.status === 'done' ? 'Súmula' : 'Operar'}</Btn></div></td>
      </tr>)}</Table></Panel> : <Empty />}
    </>
  }

  function resultsPage(publicView = false) {
    const pool = publicView ? matches.filter(m => inSport(m.sport) && competitions.find(c => c.id === m.competition)?.own) : games
    const done = pool.filter(m => m.status === 'done' && (!filter || m.phase === filter) && (!bulletin || m.competition === bulletin.id))
    const scopeComps = publicView ? competitions.filter(c => c.own && inSport(c.sport)) : comps
    const chosen = bulletin || scopeComps.find(c => c.id === selected) || scopeComps[0]
    const resultsTable = done.length ? <Table label="Resultados" head={['Data', 'Partida', ...(cfg || bulletin ? [] : ['Modalidade']), 'Fase', ['Placar', 'text-right'], ...(cfg?.draws === false || bulletin?.sport === 'Vôlei' ? ['Parciais'] : []), ...(publicView ? [] : [['', 'text-right'] as [string, string]])]}>{done.map(m => <tr key={m.id}>
      <td className="font-mono text-xs text-muted">{dateLabel(m.day)}</td>
      <td><span className={m.score[0] > m.score[1] ? 'font-semibold' : 'text-muted'}>{nameOf(m.home)}</span> <span className="text-dim">×</span> <span className={m.score[1] > m.score[0] ? 'font-semibold' : 'text-muted'}>{nameOf(m.away)}</span></td>
      {!(cfg || bulletin) && <td className="text-muted">{m.sport}</td>}
      <td className="text-muted">{m.phase}</td>
      <td className="text-right font-display text-xl font-bold text-acid tabular-nums">{m.score.join(' : ')}</td>
      {(cfg?.draws === false || bulletin?.sport === 'Vôlei') && <td className="font-mono text-xs text-muted">{m.sets.length ? m.sets.join(' · ') : '—'}</td>}
      {!publicView && <td className="text-right"><Btn size="sm" kind="ghost" onClick={() => toMatch(m)}>Súmula</Btn></td>}
    </tr>)}</Table> : <div className="p-4"><Empty /></div>
    if (bulletin) return <>
      <PageTitle title="Boletim oficial" context={bulletin.sport} sub={<span className="font-mono text-xs">/campeonatos/{bulletin.id}/boletim</span>} action={<><Btn onClick={() => window.print()}><Icon name="printer" size={16} />Imprimir</Btn><Btn kind="lime" disabled={!done.length} onClick={() => exportCsv(done, `boletim-${bulletin.id}.csv`)}><Icon name="download" size={16} />Exportar CSV</Btn></>} />
      <article className="print-full grid gap-4 rounded-[3px] border border-line2 bg-panel p-4 sm:p-6">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4"><Brand /><div className="text-right font-mono text-xs text-muted"><p className="text-ink">BOLETIM Nº {pad(done.length)}/{bulletin.season}</p><p>Emitido {new Date().toLocaleDateString('pt-BR')} {now()}</p><p>{person[0]} · {role}</p></div></header>
        <div><h2 className="font-display text-3xl font-bold uppercase">{bulletin.name}</h2><p className="text-muted">{bulletin.sport} · {formatOf(bulletin.sport, bulletin.settings)} · Fase atual: {bulletin.phase}</p></div>
        <section className="border border-line"><h3 className="border-b border-line px-4 py-2 font-display font-bold uppercase">Resultados oficiais</h3>{resultsTable}</section>
        <Standings sport={bulletin.sport} rows={rank(gamesOf(bulletin.id).filter(m => m.phase === phases[0]), bulletin.sport, teamsOf(bulletin.id))} name={nameOf} />
        <footer className="font-mono text-[11px] text-dim">Documento gerado a partir dos dados oficiais da API. Retificações posteriores geram nova versão do boletim.</footer>
      </article>
    </>
    return <>
      <PageTitle title={publicView ? 'Resultados' : 'Resultados & Boletim'} context={cfg ? sport : undefined} action={<Btn kind="lime" disabled={!done.length} onClick={() => exportCsv(done, `resultados-${cfg ? sport.toLowerCase() : 'todas'}.csv`)}><Icon name="download" size={16} />Exportar CSV</Btn>} />
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr]"><select aria-label="Fase" className={field} value={filter} onChange={e => setFilter(e.target.value)}><option value="">Todas as fases</option>{phases.map(p => <option key={p}>{p}</option>)}</select>
        {chosen && <div className="flex gap-2"><select aria-label="Competição" className={field} value={chosen.id} onChange={e => setSelected(e.target.value)}>{scopeComps.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>{!publicView && <Btn onClick={() => go(`/campeonatos/${chosen.id}/boletim`)}>Boletim</Btn>}</div>}</div>
      <Panel title="Resultados" action={<span className="font-mono text-[11px] text-dim">{done.length} JOGOS</span>}>{resultsTable}</Panel>
      {chosen && <div className="grid gap-4 xl:grid-cols-2">
        <Standings sport={chosen.sport} rows={rank(gamesOf(chosen.id).filter(m => m.phase === phases[0]), chosen.sport, teamsOf(chosen.id))} name={nameOf} title={`Classificação · ${chosen.name}`} />
        <Panel title="Chaveamento"><Bracket semis={[0, 1].map(i => gamesOf(chosen.id).filter(m => m.phase === phases[1])[i])} final={gamesOf(chosen.id).find(m => m.phase === phases[2])} name={nameOf} open={m => !publicView && toMatch(m)} /></Panel>
      </div>}
    </>
  }

  function staysPage() {
    if (!hasJifs) return <><PageTitle title="Hospedagem JIFS" context={cfg ? sport : undefined} /><Empty title="Módulo recolhido" detail={`Hospedagem é um módulo opcional de eventos JIFS. Nenhuma competição${cfg ? ` de ${sport}` : ''} no seu escopo tem o módulo ativo.`} action={jifsComps.length ? <Btn onClick={() => setSport(jifsComps[0].sport)}>Ir para {jifsComps[0].sport}</Btn> : undefined} /></>
    const list = stays.filter(s => search(`${s.delegation} ${s.location}`))
    const beds = stays.reduce((a, s) => a + Number(s.beds), 0)
    return <>
      <PageTitle title="Hospedagem JIFS" context={jifsComps.filter(c => inSport(c.sport)).map(c => c.sport).join(' · ')} sub={`${stays.length} delegações · ${beds} vagas alocadas`} action={<Btn kind="lime" onClick={() => open('Nova hospedagem')}><Icon name="plus" size={16} />Nova hospedagem</Btn>} />
      <input aria-label="Buscar" placeholder="Buscar delegação, equipe ou local…" className={field} value={query} onChange={e => setQuery(e.target.value)} />
      {list.length ? <Panel><Table label="Hospedagens" head={['Delegação', 'Local', ['Vagas', 'text-right'], 'Check-in', ['', 'text-right']]}>{list.map(s => <tr key={s.id} className="hover:bg-inset"><td><strong>{s.delegation}</strong><span className="block font-mono text-[11px] text-dim">{s.id}</span></td><td className="text-muted">{s.location}</td><td className="text-right font-mono">{s.beds}</td><td className="font-mono text-xs text-muted">{dateLabel(s.checkin)}</td><td><span className="flex justify-end gap-1.5"><Btn size="sm" onClick={() => open('Editar hospedagem', s.id)}>Editar</Btn><Btn size="sm" kind="danger" onClick={() => open('Excluir hospedagem', s.id)}>Excluir</Btn></span></td></tr>)}</Table></Panel> : <Empty />}
    </>
  }

  function adminPage() {
    return <>
      <PageTitle title="Financeiro & Administração" sub="Fora da operação diária. Alterações ficam registradas na auditoria." action={adminTab !== 'Auditoria' && <Btn kind="lime" onClick={() => open('Novo registro')}><Icon name="plus" size={16} />Novo registro</Btn>} />
      <div role="tablist" aria-label="Seções" className="flex flex-wrap border-b border-line">{Object.keys(admin).map(t => <button role="tab" aria-selected={adminTab === t} key={t} onClick={() => setAdminTab(t)} className={`min-h-10 px-3.5 font-semibold ${adminTab === t ? 'text-acid shadow-[inset_0_-2px_0_#b8f33d]' : 'text-muted hover:text-ink'}`}>{t}</button>)}</div>
      <Panel><Table label={adminTab} head={ADMIN_HEAD[adminTab]}>{admin[adminTab].map((r, i) => <tr key={i}>{r.map((cell, j) => <td key={j} className={j === 0 ? 'font-semibold' : 'text-muted'}>{['Vencida', 'Inadimplente', 'Em aberto'].includes(cell) ? <Tag tone="warn">{cell}</Tag> : ['Paga', 'Ativa'].includes(cell) ? <Tag tone="lime">{cell}</Tag> : cell}</td>)}</tr>)}</Table></Panel>
    </>
  }

  function workspace(): ReactNode {
    if (denied || scenario === 'denied') return <Empty type="denied" detail={manager ? 'Gestores de clube acessam apenas o próprio clube (Aurora EC), seu elenco, inscrições e jogos. A rota solicitada pertence a outro escopo.' : undefined} action={<Btn onClick={() => { setScenario('normal'); go('/') }}>Voltar à visão geral</Btn>} />
    if (scenario === 'error') return <Empty type="error" action={<Btn kind="lime" onClick={() => setScenario('loading')}>Tentar novamente</Btn>} />
    if (scenario === 'loading') return <Skeleton />
    if (scenario === 'empty') return <Empty detail="A API retornou uma lista vazia para este módulo." action={<Btn onClick={() => setScenario('normal')}>Restaurar dados</Btn>} />
    if (isAdmin && path === '/campeonatos') return <Championships events={catalog} competitions={competitions}
      save={event => {
        setEvents(all => [event, ...all.filter(x => x.name !== event.name)])
        report('Campeonato atualizado · ' + event.name)
      }}
      configure={(name, id) => open(id ? 'Editar competição' : 'Nova competição', id, name)} />
    if (path === '/') return dashboard()
    if (path === '/competicoes' || path === '/inscricoes') return competitionsPage()
    if (compDetail) return competitionDetail(compDetail)
    if (path === '/clubes' || clubDetail) return clubsPage()
    if (path === '/tabelas') return tablesPage()
    if (match) return <>
      <div className="flex flex-wrap items-center gap-2"><Btn size="sm" kind="ghost" onClick={() => go('/partidas')}><Icon name="arrow" size={14} className="rotate-180" />Partidas</Btn><span className="font-mono text-xs text-dim">/ {match.id}</span></div>
      <Court key={match.id} m={match} settings={settingsOf(match)} update={updateMatch} club={club} competition={compName(match.competition)} canEdit={editing} />
    </>
    if (path === '/partidas') return matchesPage()
    if (path === '/resultados' || bulletin) return resultsPage()
    if (path === '/hospedagens') return staysPage()
    if (path === '/administracao') return adminPage()
    return <Empty title="Rota não encontrada" detail={`Nada em ${path}.`} action={<Btn onClick={() => go('/')}>Visão geral</Btn>} />
  }

  // ---------- Login ----------
  const targetRole = path === '/organizador' ? 'Organizador' : loginRole
  function logout() {
    sessionStorage.removeItem('zenith.profile')
    sessionStorage.removeItem('zenith.organizer')
    setIdentity(null)
    setSession('out')
    setLoginRole(role)
    setMenu(false)
    setDraft(null)
    go('/login')
  }
  function login(data: FormData) {
    if (desk) return enterDesk(data)
    const email = String(data.get('email')).trim().toLowerCase()
    const password = String(data.get('password'))
    const valid = targetRole === 'Organizador'
      ? events.some(x => x.email === email && x.password && x.password === password)
      : email === PEOPLE[targetRole][2] && password === 'zenith26'
    if (!valid) return setReauthError('E-mail ou senha inválidos. Confira o acesso fornecido pela Zenith.')
    const credentials = targetRole === 'Organizador' ? { email, password } : null
    sessionStorage.setItem('zenith.organizer', JSON.stringify(credentials))
    sessionStorage.setItem('zenith.profile', targetRole)
    setIdentity(credentials)
    setLoginRole(targetRole)
    setRole(targetRole)
    setSport('Todas')
    setReauthError('')
    setScenario('normal')
    setSession('ready')
    go(targetRole === 'Administrador' ? '/campeonatos' : '/')
  }
  const desk = path === '/mesa' || (path !== '/organizador' && deskLogin)
  function enterDesk(data: FormData) {
    const identity = { id: String(data.get('email')).trim().toUpperCase(), password: String(data.get('password')), name: String(data.get('operator')).trim() }
    const game = matches.find(m => validAccess(m, identity))
    if (!game || game.status === 'done' || identity.name.length < 2) return setReauthError('Confira seu nome e o acesso de uma partida ainda não encerrada.')
    sessionStorage.removeItem('zenith.organizer')
    sessionStorage.removeItem('zenith.profile')
    sessionStorage.setItem('zenith.desk', JSON.stringify(identity))
    setMatches(all => all.map(m => validAccess(m, identity) ? { ...m, log: [now() + ' · Mesário: ' + identity.name, ...m.log] } : m))
    setOperator(identity)
    setReauthError('')
    go('/mesa')
  }
  if (operator) return <main className="mx-auto grid max-w-[1500px] gap-5 p-3 sm:p-6">
    <header className="flex flex-wrap items-center gap-3 border-b border-line pb-4">
      <Brand /><Tag tone="lime">Mesário</Tag><span className="text-muted">{operator.name} · {operator.id}</span>
      <Btn className="ml-auto" onClick={() => {
        sessionStorage.removeItem('zenith.desk')
        setOperator(null); setSession('out'); setDeskLogin(false); go('/login')
      }}>Sair</Btn>
    </header>
    {assigned ? <>
      {assigned.status !== 'done' && !editing && <p className="text-alert">Outra aba está operando esta partida. Feche a operação anterior para assumir.</p>}
      <Court key={assigned.id} m={assigned} settings={settingsOf(assigned)} update={updateMatch} club={club} competition={compName(assigned.competition)} canEdit={editing && assigned.status !== 'done'} />
    </> : <Empty title="Acesso indisponível" detail="Solicite o acesso atualizado ao organizador." />}
  </main>
  if ((path === '/organizador' || (organizer && !account) || path === '/mesa' || session === 'out' || path === '/login') && !isPublic) return <Login
    key={path}
    profile={desk ? 'Mesário' : targetRole}
    fixed={path === '/organizador' || path === '/mesa'}
    demoEmail={!desk && targetRole !== 'Organizador' ? PEOPLE[targetRole][2] : undefined}
    error={reauthError || (organizer && !account && session !== 'out' ? 'Acesso alterado ou revogado. Solicite as credenciais atualizadas à Zenith.' : '')}
    onLogin={login}
    onProfile={profile => {
      if (session !== 'out') logout()
      setReauthError('')
      setDeskLogin(profile === 'Mesário')
      if (profile !== 'Mesário') setLoginRole(profile)
    }}
  />

  // ---------- Portal público ----------
  if (isPublic) return <div className="min-h-dvh">
    <header className="flex min-h-14 flex-wrap items-center gap-3 border-b border-line bg-rail px-4 py-2 sm:px-6"><Brand /><Tag tone="lime">Portal público · sem login</Tag><Btn size="sm" className="ml-auto" onClick={() => go(session === 'ready' ? '/' : '/login')}>Painel <Icon name="arrowUp" size={14} /></Btn></header>
    <div className="border-b border-line px-4 py-2 sm:px-6"><SportSwitch value={sport} onChange={setSport} /></div>
    <main className="mx-auto grid max-w-[1400px] gap-4 px-4 py-6 sm:px-6">{resultsPage(true)}</main>
  </div>

  // ---------- Shell ----------
  const navLink = (label: string, to: string, icon: string, extra?: ReactNode) => {
    const current = to === '/' ? path === '/' : path.startsWith(to) || (to === '/resultados' && route[0] === 'campeonatos' && !!route[1]) || (to === '/competicoes' && path === '/inscricoes')
    return <a key={to} href={`#${to}`} title={label} aria-current={current ? 'page' : undefined} onClick={() => setDrawer(false)} className={`relative flex min-h-10 items-center gap-3 rounded-[2px] px-3 text-[14px] lg:justify-center lg:px-0 xl:justify-start xl:px-3 ${current ? 'bg-panel font-semibold text-acid shadow-[inset_2px_0_0_#b8f33d]' : 'text-muted hover:bg-panel hover:text-ink'}`}>
      <Icon name={icon} size={17} /><span className="flex-1 lg:sr-only xl:not-sr-only">{label}</span>{extra}
    </a>
  }
  const scope = (compact = false) => <div className="grid min-w-0 gap-3">
    <div className="min-w-0"><p className="font-mono text-[10px] tracking-widest text-dim uppercase">Campeonato</p><p className="mt-1 break-words font-display font-bold text-acid">{current}</p></div>
    <Label name="Modalidade"><select className={field} value={sport} onChange={e => { setSport(e.target.value as SportFilter); setFilter(''); if (route[1]) go('/') }}>
      <option value="Todas">{compact ? 'Todas' : 'Todas as modalidades'}</option>{available.map(s => <option key={s} value={s}>{s}{!compact && liveCounts[s] ? ' · ' + liveCounts[s] + ' ao vivo' : ''}</option>)}
    </select></Label>
  </div>
  return <div className="min-h-dvh">
    <a href="#conteudo" onClick={e => { e.preventDefault(); document.getElementById('conteudo')?.focus() }} className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-acid focus:p-3 focus:text-base">Pular para o conteúdo</a>
    {drawer && <button aria-label="Fechar navegação" className="fixed inset-0 z-30 bg-black/70 lg:hidden" onClick={() => setDrawer(false)} />}
    <aside id="zenith-nav" className={`no-print fixed inset-y-0 left-0 z-40 w-[232px] flex-col border-r border-line bg-rail lg:flex lg:w-16 xl:w-[232px] ${drawer ? 'flex' : 'hidden'}`}>
      <div className="flex h-14 shrink-0 items-center border-b border-line px-4 lg:justify-center lg:px-0 xl:justify-start xl:px-4"><a href="#/" aria-label="Zenith Sports OS — visão geral"><Brand /></a><Btn kind="ghost" size="sm" className="ml-auto lg:hidden" onClick={() => setDrawer(false)} aria-label="Fechar navegação"><Icon name="x" /></Btn></div>
      <nav aria-label="Navegação principal" className="flex min-h-0 grow flex-col gap-0.5 overflow-y-auto p-2">
        {role === 'Organizador' && <div className="mb-2 hidden border-b border-line px-2 py-3 xl:block">{scope()}</div>}
        {isAdmin && navLink('Campeonatos', '/campeonatos', 'trophy')}
        {NAV.filter(n => !(manager && n.path === '/tabelas')).map(n => navLink(n.label, n.path, n.icon, n.path === '/partidas' && live.length > 0 ? <span className="font-mono text-[11px] text-acid lg:absolute lg:top-1 lg:right-1.5 xl:static">{live.length}</span> : undefined))}
        <p className="mt-4 mb-1 px-3 font-mono text-[10px] tracking-[.14em] text-dim lg:sr-only xl:not-sr-only">MÓDULOS</p>
        {!manager && navLink('Hospedagem JIFS', '/hospedagens', 'bed', !hasJifs ? <span className="font-mono text-[10px] text-dim lg:hidden xl:inline">OFF</span> : undefined)}
        {isAdmin && navLink('Financeiro & Admin', '/administracao', 'settings')}
        <div className="mt-auto grid gap-1 border-t border-line pt-3 lg:hidden xl:grid">
          <p className="px-3 font-mono text-[10px] tracking-[.14em] text-dim">FORA DO PAINEL</p>
          <a href="#/portal" className="flex min-h-9 items-center gap-2 px-3 text-[13px] text-muted hover:text-acid"><Icon name="globe" size={15} />Portal público<Icon name="arrowUp" size={12} className="ml-auto" /></a>
          <p className="flex flex-wrap gap-1 px-3 pb-1">{['App offline', 'Smartwatch', 'Switcher de câmeras'].map(x => <span key={x} title="Produto separado; não faz parte do painel web" className="border border-dashed border-line2 px-1.5 py-0.5 font-mono text-[10px] text-dim">{x}</span>)}</p>
        </div>
      </nav>
    </aside>
    <div className="lg:ml-16 xl:ml-[232px]">
      <header className="no-print sticky top-0 z-20 border-b border-line bg-base/95 backdrop-blur">
        <div className="flex h-14 items-center gap-2 px-3 sm:px-5">
          <Btn kind="ghost" size="sm" className="lg:hidden" aria-label="Abrir navegação" aria-expanded={drawer} aria-controls="zenith-nav" onClick={() => setDrawer(true)}><Icon name="menu" /></Btn>
          <nav aria-label="Trilha" className="flex min-w-0 items-center gap-1.5 text-[13px] text-muted"><Icon name="grid" size={14} className="hidden sm:block" /><span className="hidden sm:inline">{cfg ? sport : 'Multiesporte'}</span><Icon name="chevron" size={12} className="hidden sm:block" /><span className="truncate text-ink">{denied ? 'Acesso negado' : clubDetail?.name || compDetail?.name || (bulletin ? 'Boletim oficial' : match ? `Partida ${match.id}` : [...NAV, { label: 'Campeonatos', path: '/campeonatos' }, { label: 'Hospedagem JIFS', path: '/hospedagens' }, { label: 'Financeiro & Admin', path: '/administracao' }].find(n => n.path === path)?.label || 'Painel')}</span></nav>
          <span className="ml-auto hidden items-center gap-1.5 border border-[#3f5419] px-2 py-1 font-mono text-[11px] text-acid md:flex" title="Dados armazenados neste navegador."><i className="size-1.5 rounded-full bg-acid" />DEMO LOCAL</span>
          <div className="relative ml-auto md:ml-0">
            <button onClick={() => setMenu(!menu)} aria-expanded={menu} aria-label={`Sessão: ${person[0]}, ${role}`} className="flex min-h-10 items-center gap-2 rounded-[2px] px-1.5 hover:bg-panel"><span className="grid size-8 place-items-center border border-line2 bg-panel font-mono text-xs font-semibold text-acid">{person[1]}</span><span className="hidden text-left leading-tight sm:block"><span className="block text-[13px] font-semibold">{person[0]}</span><span className="font-mono text-[10px] tracking-wide text-muted uppercase">{isAdmin ? 'Administrador Zenith' : role}</span></span><Icon name="down" size={14} className="text-muted" /></button>
            {menu && <div className="absolute right-0 z-30 mt-1 grid w-72 gap-3 border border-line2 bg-panel p-3 shadow-[0_12px_30px_rgba(0,0,0,.5)]">
              <p className="break-words text-sm text-muted">{person[2]}</p>
              {isAdmin && <>
              <Label name="Estado do módulo"><select className={field} value={scenario} onChange={e => { setScenario(e.target.value as Scenario); setMenu(false) }}><option value="normal">Dados carregados</option><option value="loading">Carregando (skeleton)</option><option value="empty">Vazio</option><option value="denied">Sem permissão (403)</option><option value="error">Erro de operação (503)</option></select></Label>
              </>}
              <div className="grid gap-1.5 border-t border-line pt-3">
                {isAdmin && <Btn size="sm" onClick={() => { setSession('expired'); setMenu(false) }}>Expirar token (401)</Btn>}
                <Btn size="sm" kind="ghost" onClick={logout}>Sair</Btn>
              </div>
            </div>}
          </div>
        </div>
        {path === '/campeonatos' ? null : organizer ? <div className="border-t border-line px-3 py-2 xl:hidden [&>div]:grid-cols-2 [&>div>label]:min-w-0 [&_select]:px-1 [&_select]:text-sm">{scope(true)}</div> : <div className="flex items-center gap-3 border-t border-line px-3 py-1.5 sm:px-5">
          <span className="hidden font-mono text-[10px] tracking-[.14em] text-dim md:block">MODALIDADE</span>
          <SportSwitch value={sport} onChange={setSport} counts={liveCounts} />
        </div>}
      </header>
      {session === 'expired' && <div role="alert" className="no-print flex flex-wrap items-center gap-3 border-b border-[#5b4718] bg-[#16130b] px-3 py-2.5 text-alert sm:px-5"><Icon name="lock" size={18} /><p className="flex-1"><strong>Sessão expirada.</strong> O token JWT expirou. Suas alterações não salvas continuam na tela.</p><Btn size="sm" kind="lime" onClick={() => { setReauthError(''); setDraft({ kind: 'reauth' }) }}>Reautenticar</Btn></div>}
      <main id="conteudo" tabIndex={-1} inert={session === 'expired'} className="mx-auto grid max-w-[1600px] gap-4 px-3 pt-5 pb-10 outline-none sm:px-5 xl:px-6">{workspace()}</main>
    </div>
    {draft?.kind === 'reauth' ? <Modal title="Reautenticar" onClose={() => setDraft(null)}>
      <form className="grid gap-4" onSubmit={e => { e.preventDefault(); if (String(new FormData(e.currentTarget).get('password')).length < 6) { setReauthError('Senha inválida (HTTP 401).'); return } setSession('ready'); setDraft(null); setToast('Token renovado. Você continua de onde parou.') }}>
        <p className="text-muted">Confirme a senha de <strong className="text-ink">{person[2]}</strong> para emitir um novo token.</p>
        {reauthError && <p role="alert" className="text-danger">{reauthError}</p>}
        <Label name="Senha" hint="Protótipo: 6+ caracteres."><input name="password" type="password" required autoFocus className={field} autoComplete="current-password" /></Label>
        <div className="flex justify-end gap-2"><Btn type="button" onClick={() => setDraft(null)}>Cancelar</Btn><Btn kind="lime" type="submit">Renovar sessão</Btn></div>
      </form>
    </Modal> : editor()}
    {toast && <div role="status" className="fixed right-4 bottom-4 z-50 flex max-w-[calc(100%-2rem)] items-center gap-3 border border-line2 border-l-2 border-l-acid bg-panel py-2.5 pr-2 pl-4 shadow-[0_12px_30px_rgba(0,0,0,.5)]"><span className="flex-1">{toast}</span><Btn kind="ghost" size="sm" onClick={() => setToast('')} aria-label="Dispensar"><Icon name="x" size={14} /></Btn></div>}
  </div>
}
