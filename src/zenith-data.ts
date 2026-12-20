export const sports = ['Futsal', 'Futebol', 'Vôlei', 'Basquete', 'Handebol'] as const
export type Sport = (typeof sports)[number]
export type SportFilter = Sport | 'Todas'
export const roles = ['Administrador', 'Organizador', 'Gestor de Clube'] as const
export type Role = (typeof roles)[number]
export const MY_CLUB = 'aurora'
export const phases = ['Fase de grupos', 'Semifinal', 'Final'] as const

export type Settings = { periods: number; periodMin: number; bestOf: number; setPoints: number; tiePoints: number }
export type TeamStat = { fouls: number; yellow: number; red: number; excl: number; timeouts: number }
export type Row = { id: string; j: number; v: number; e: number; d: number; pro: number; con: number; pts: number }
export type MatchStatus = 'live' | 'next' | 'done'
export type Competition = { championship: string; id: string; name: string; sport: Sport; phase: string; rules: string; open: boolean; own: boolean; jifs: boolean; settings: Settings; season: string }
export type Photo = { url: string; label: string; kind: string }
export type Match = { password: string; id: string; competition: string; sport: Sport; phase: string; home: string; away: string; score: [number, number]; points: [number, number]; sets: string[]; period: number; seconds: number; status: MatchStatus; day: string; time: string; court: string; log: string[]; photos: Photo[]; stats: [TeamStat, TeamStat]; serve: 0 | 1 }
export type Club = { id: string; name: string; city: string; code: string; color: string }
export type Athlete = { id: string; name: string; club: string; sport: Sport; position: string; number: number; status: 'Regular' | 'Pendente' | 'Suspenso'; minor: boolean; docs: boolean[] }
export type EntryStatus = 'Pendente' | 'Aprovada' | 'Rejeitada'
export type Entry = { id: string; club: string; competition: string; status: EntryStatus; athletes: number; docs: boolean[] }
export type Stay = { championship?: string; id: string; delegation: string; location: string; beds: string; checkin: string }

type Column = [string, (r: Row) => string | number]
export type SportConfig = {
  code: string
  icon: string
  period: string
  periodShort: string
  unit: string
  onCourt: number
  roster: number
  countdown: boolean
  scoring: number[]
  draws: boolean
  pointsRule: string
  defaults: Settings
  actions: { label: string; stat: keyof TeamStat }[]
  foulLimit: number
  foulAlert: string
  timeouts: number
  timeoutPer: 'jogo' | 'período' | 'set'
  positions: string[]
  venue: string
  rules: string
  pts: (mine: number, theirs: number) => number
  table: Column[]
}

const signed = (n: number) => (n > 0 ? `+${n}` : String(n))
const goals: Column[] = [['P', r => r.pts], ['J', r => r.j], ['V', r => r.v], ['E', r => r.e], ['D', r => r.d], ['GP', r => r.pro], ['GC', r => r.con], ['SG', r => signed(r.pro - r.con)]]
const threeOne = (a: number, b: number) => (a > b ? 3 : a === b ? 1 : 0)

export const SPORTS: Record<Sport, SportConfig> = {
  Futsal: {
    code: 'FTS', icon: 'ball', period: 'Tempo', periodShort: 'T', unit: 'Gols', onCourt: 5, roster: 14, countdown: true, scoring: [1], draws: true,
    pointsRule: 'V 3 · E 1 · D 0', defaults: { periods: 2, periodMin: 20, bestOf: 0, setPoints: 0, tiePoints: 0 },
    actions: [{ label: 'Falta', stat: 'fouls' }, { label: 'Amarelo', stat: 'yellow' }, { label: 'Vermelho', stat: 'red' }, { label: 'Pedido de tempo', stat: 'timeouts' }],
    foulLimit: 5, foulAlert: 'Tiro livre', timeouts: 1, timeoutPer: 'período', positions: ['Goleiro', 'Fixo', 'Ala', 'Pivô'], venue: 'Ginásio Arena Central',
    rules: 'Dois tempos de 20 minutos cronometrados. A partir da 6ª falta acumulada no período, tiro livre direto sem barreira. Os dois melhores do grupo avançam à semifinal.',
    pts: threeOne, table: goals,
  },
  Futebol: {
    code: 'FUT', icon: 'ball', period: 'Tempo', periodShort: 'T', unit: 'Gols', onCourt: 11, roster: 23, countdown: false, scoring: [1], draws: true,
    pointsRule: 'V 3 · E 1 · D 0', defaults: { periods: 2, periodMin: 45, bestOf: 0, setPoints: 0, tiePoints: 0 },
    actions: [{ label: 'Falta', stat: 'fouls' }, { label: 'Amarelo', stat: 'yellow' }, { label: 'Vermelho', stat: 'red' }],
    foulLimit: 0, foulAlert: '', timeouts: 0, timeoutPer: 'jogo', positions: ['Goleiro', 'Zagueiro', 'Lateral', 'Volante', 'Meia', 'Atacante'], venue: 'Estádio Municipal',
    rules: 'Dois tempos de 45 minutos. Dois cartões amarelos acumulados geram suspensão automática. Desempate: vitórias, saldo de gols e gols marcados.',
    pts: threeOne, table: goals,
  },
  Vôlei: {
    code: 'VOL', icon: 'volley', period: 'Set', periodShort: 'S', unit: 'Sets', onCourt: 6, roster: 14, countdown: false, scoring: [1], draws: false,
    pointsRule: '3×0 / 3×1: 3 pts · 3×2: 2 e 1', defaults: { periods: 0, periodMin: 0, bestOf: 5, setPoints: 25, tiePoints: 15 },
    actions: [{ label: 'Pedido de tempo', stat: 'timeouts' }, { label: 'Advertência', stat: 'yellow' }, { label: 'Penalidade', stat: 'red' }],
    foulLimit: 0, foulAlert: '', timeouts: 2, timeoutPer: 'set', positions: ['Levantador', 'Oposto', 'Ponteiro', 'Central', 'Líbero'], venue: 'Ginásio IF · Quadra 2',
    rules: 'Partidas em melhor de cinco sets de 25 pontos. Tie-break até 15 pontos, sempre com diferença mínima de dois. Dois pedidos de tempo por set.',
    // 3×0 e 3×1 valem 3; no 3×2, 2 pontos para o vencedor e 1 para o perdedor.
    pts: (a, b) => (a > b ? (b === a - 1 && b > 0 ? 2 : 3) : a === b - 1 && a > 0 ? 1 : 0),
    table: [['P', r => r.pts], ['J', r => r.j], ['V', r => r.v], ['D', r => r.d], ['SV', r => r.pro], ['SP', r => r.con], ['Set avg', r => (r.con ? (r.pro / r.con).toFixed(2) : r.pro ? 'MAX' : '—')]],
  },
  Basquete: {
    code: 'BSQ', icon: 'basket', period: 'Quarto', periodShort: 'Q', unit: 'Pontos', onCourt: 5, roster: 12, countdown: true, scoring: [1, 2, 3], draws: false,
    pointsRule: 'V 2 · D 1', defaults: { periods: 4, periodMin: 10, bestOf: 0, setPoints: 0, tiePoints: 0 },
    actions: [{ label: 'Falta', stat: 'fouls' }, { label: 'Falta técnica', stat: 'yellow' }, { label: 'Desqualificante', stat: 'red' }, { label: 'Pedido de tempo', stat: 'timeouts' }],
    foulLimit: 4, foulAlert: 'Bônus', timeouts: 5, timeoutPer: 'jogo', positions: ['Armador', 'Ala-armador', 'Ala', 'Ala-pivô', 'Pivô'], venue: 'Ginásio Norte',
    rules: 'Quatro quartos de 10 minutos. A partir da 5ª falta coletiva no quarto, a equipe adversária entra no bônus. Empate leva a prorrogações de 5 minutos.',
    pts: (a, b) => (a > b ? 2 : 1),
    table: [['P', r => r.pts], ['J', r => r.j], ['V', r => r.v], ['D', r => r.d], ['PF', r => r.pro], ['PC', r => r.con], ['SA', r => signed(r.pro - r.con)]],
  },
  Handebol: {
    code: 'HND', icon: 'hand', period: 'Tempo', periodShort: 'T', unit: 'Gols', onCourt: 7, roster: 16, countdown: false, scoring: [1], draws: true,
    pointsRule: 'V 2 · E 1 · D 0', defaults: { periods: 2, periodMin: 30, bestOf: 0, setPoints: 0, tiePoints: 0 },
    actions: [{ label: 'Amarelo', stat: 'yellow' }, { label: '2 min', stat: 'excl' }, { label: 'Vermelho', stat: 'red' }, { label: 'Pedido de tempo', stat: 'timeouts' }],
    foulLimit: 0, foulAlert: '', timeouts: 3, timeoutPer: 'jogo', positions: ['Goleiro', 'Armador central', 'Armador lateral', 'Ponta', 'Pivô'], venue: 'Arena Central · Quadra 1',
    rules: 'Dois tempos de 30 minutos. A terceira exclusão de 2 minutos do mesmo atleta resulta em desqualificação. Três pedidos de tempo por equipe na partida.',
    pts: (a, b) => (a > b ? 2 : a === b ? 1 : 0), table: goals,
  },
}

export const formatOf = (sport: Sport, s: Settings) =>
  sport === 'Vôlei' ? `Melhor de ${s.bestOf} · sets de ${s.setPoints} · tie-break ${s.tiePoints}` : `${s.periods} × ${s.periodMin} min${SPORTS[sport].countdown ? ' · cronômetro parado' : ''}`

export const dates = (offset = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const dateLabel = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }).replace('.', '')
export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36).toUpperCase().slice(-5)}`
export const clock = (s: number) => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`
export const pad = (n: number) => String(n).padStart(2, '0')
const blank = (): TeamStat => ({ fouls: 0, yellow: 0, red: 0, excl: 0, timeouts: 0 })

export const newPassword = () => Array.from(crypto.getRandomValues(new Uint8Array(6)), b => b.toString(16).padStart(2,'0')).join('')
export function fixture(id: string, c: { id: string; sport: Sport }, phase: string, home: string, away: string, status: MatchStatus, offset: number, time: string): Match {
  return { password: newPassword(), id, competition: c.id, sport: c.sport, phase, home, away, score: [0, 0], points: [0, 0], sets: [], period: 1, seconds: 0, status, day: dates(offset), time, court: SPORTS[c.sport].venue, log: [], photos: [], stats: [blank(), blank()], serve: 0 }
}

export function rank(list: Match[], sport: Sport, teams: string[] = []): Row[] {
  const map = new Map<string, Row>()
  const row = (id: string) => {
    let r = map.get(id)
    if (!r) map.set(id, (r = { id, j: 0, v: 0, e: 0, d: 0, pro: 0, con: 0, pts: 0 }))
    return r
  }
  teams.forEach(row)
  list.filter(m => m.status === 'done').forEach(m =>
    [m.home, m.away].forEach((id, i) => {
      const r = row(id), a = m.score[i], b = m.score[1 - i]
      r.j++; r.pro += a; r.con += b
      if (a > b) r.v++
      else if (a < b) r.d++
      else r.e++
      r.pts += SPORTS[sport].pts(a, b)
    }),
  )
  return [...map.values()].sort((x, y) => y.pts - x.pts || y.v - x.v || y.pro - y.con - (x.pro - x.con) || y.pro - x.pro)
}

export function sportKpis(sport: Sport, list: Match[]): [string, string, string][] {
  const done = list.filter(m => m.status === 'done')
  const played = list.filter(m => m.status !== 'next')
  const total = done.reduce((a, m) => a + m.score[0] + m.score[1], 0)
  const avg = done.length ? (total / done.length).toFixed(1).replace('.', ',') : '0'
  const stat = (k: keyof TeamStat) => played.reduce((a, m) => a + m.stats[0][k] + m.stats[1][k], 0)
  const live: [string, string, string] = ['Ao vivo', pad(list.filter(m => m.status === 'live').length), `${list.filter(m => m.status === 'next').length} jogos agendados`]
  if (sport === 'Vôlei') return [live, ['Sets disputados', pad(total), `média de ${avg} por jogo`], ['Tie-breaks', pad(done.filter(m => Math.min(...m.score) === 2).length), 'jogos decididos no 5º set']]
  if (sport === 'Basquete') return [live, ['Pontos por jogo', avg, `${done.length} jogos encerrados`], ['Faltas coletivas', pad(stat('fouls')), 'jogos ao vivo e encerrados']]
  if (sport === 'Handebol') return [live, ['Gols por jogo', avg, `${done.length} jogos encerrados`], ['Exclusões 2 min', pad(stat('excl')), `${stat('red')} desqualificação(ões)`]]
  return [live, ['Gols por jogo', avg, `${done.length} jogos encerrados`], ['Cartões', pad(stat('yellow') + stat('red')), `${stat('red')} vermelho(s)`]]
}

export const clubsSeed: Club[] = [
  { id: 'aurora', name: 'Aurora EC', city: 'Belo Horizonte · MG', code: 'AUR', color: '#B8F33D' },
  { id: 'vertice', name: 'Vértice SC', city: 'Contagem · MG', code: 'VRT', color: '#7FB2FF' },
  { id: 'atlas', name: 'Atlas AC', city: 'Ouro Preto · MG', code: 'ATL', color: '#E9B949' },
  { id: 'norte', name: 'Norte FC', city: 'Nova Lima · MG', code: 'NRT', color: '#D58CF2' },
  { id: 'litoral', name: 'Litoral BC', city: 'Vitória · ES', code: 'LIT', color: '#EF8B6D' },
  { id: 'serra', name: 'Serra EC', city: 'Sabará · MG', code: 'SER', color: '#6DD6E8' },
  { id: 'raio', name: 'Raio HC', city: 'Betim · MG', code: 'RAI', color: '#F4F7F5' },
  { id: 'uniao', name: 'União Arena', city: 'Ipatinga · MG', code: 'UNI', color: '#C7D36B' },
]
const clubName = (id: string) => clubsSeed.find(c => c.id === id)?.name || id

// [id, nome, modalidade, equipes, inscrições abertas, competição do organizador, módulo JIFS]
const compDefs: [string, string, Sport, string[], boolean, boolean, boolean][] = [
  ['copa-zenith', 'Copa Zenith de Futsal', 'Futsal', ['aurora', 'uniao', 'vertice', 'raio'], true, true, false],
  ['liga-metropolitana', 'Liga Metropolitana de Futebol', 'Futebol', ['aurora', 'vertice', 'litoral', 'serra'], true, true, false],
  ['jifs-regional', 'JIFS Regional · Vôlei', 'Vôlei', ['atlas', 'norte', 'aurora', 'uniao'], true, true, true],
  ['circuito-serra', 'Circuito da Serra de Basquete', 'Basquete', ['litoral', 'aurora', 'serra', 'vertice'], false, true, false],
  ['taca-arena', 'Taça Arena de Handebol', 'Handebol', ['aurora', 'raio', 'uniao', 'atlas'], true, true, false],
  ['jifs-futsal', 'JIFS Regional · Futsal', 'Futsal', ['atlas', 'norte', 'aurora', 'uniao'], true, true, true],
  ['aberto-norte', 'Aberto do Norte de Futsal', 'Futsal', ['norte', 'litoral', 'serra', 'atlas'], true, false, false],
]

export const competitionsSeed: Competition[] = compDefs.map(([id, name, sport, , open, own, jifs]) => ({ championship: jifs ? 'JIFS Regional 2026' : name, id, name, sport, phase: phases[0], rules: SPORTS[sport].rules, open, own, jifs, settings: { ...SPORTS[sport].defaults }, season: '2026' }))

const PAIRS = [[1, 2], [0, 3], [1, 3], [0, 1], [2, 3], [0, 2]]
const SLOTS: [MatchStatus, number][] = [['done', -9], ['done', -6], ['done', -2], ['live', 0], ['next', 0], ['next', 3]]
const DONE: Record<Sport, [number, number][]> = { Futsal: [[4, 2], [3, 3], [1, 5]], Futebol: [[2, 1], [0, 0], [1, 3]], Vôlei: [[3, 1], [2, 3], [3, 0]], Basquete: [[78, 71], [64, 69], [88, 80]], Handebol: [[27, 24], [22, 22], [25, 29]] }
const VOLLEY_SETS = [['25-21', '22-25', '25-19', '25-17'], ['25-23', '18-25', '25-22', '21-25', '12-15'], ['25-18', '25-20', '25-16']]
const LIVE: Record<Sport, Pick<Match, 'score' | 'points' | 'sets' | 'period' | 'seconds'>> = {
  Futsal: { score: [3, 2], points: [0, 0], sets: [], period: 2, seconds: 448 },
  Futebol: { score: [1, 0], points: [0, 0], sets: [], period: 1, seconds: 1870 },
  Vôlei: { score: [1, 1], points: [18, 14], sets: ['25-21', '19-25'], period: 3, seconds: 0 },
  Basquete: { score: [52, 49], points: [0, 0], sets: [], period: 3, seconds: 228 },
  Handebol: { score: [14, 13], points: [0, 0], sets: [], period: 1, seconds: 1480 },
}
const LIVE_LOG: Record<Sport, [string, 0 | 1, string][]> = {
  Futsal: [['2T 12:32', 0, 'gol'], ['2T 15:10', 1, 'Amarelo'], ['2T 17:48', 1, 'gol'], ['1T 08:44', 0, 'gol']],
  Futebol: [['1T 28:40', 0, 'gol'], ['1T 19:02', 1, 'Amarelo'], ['1T 11:15', 0, 'Falta']],
  Vôlei: [['3S 18-14', 0, 'ponto'], ['3S 15-12', 1, 'Pedido de tempo'], ['2S 19-25', 1, 'vence o 2º set']],
  Basquete: [['3Q 06:12', 0, 'cesta de 3'], ['3Q 06:40', 1, 'cesta de 2'], ['3Q 07:55', 1, 'Pedido de tempo']],
  Handebol: [['1T 24:40', 0, 'gol'], ['1T 23:58', 1, '2 min'], ['1T 22:10', 1, 'gol']],
}
const stat = (fouls: number, yellow: number, red: number, excl: number, timeouts: number): TeamStat => ({ fouls, yellow, red, excl, timeouts })
function seedStats(sport: Sport, i: number): [TeamStat, TeamStat] {
  if (sport === 'Vôlei') return [stat(0, 0, 0, 0, 1), stat(0, i % 2, 0, 0, 2)]
  if (sport === 'Basquete') return [stat(3 + i, 0, 0, 0, 2), stat(4, i % 2, 0, 0, 3)]
  if (sport === 'Handebol') return [stat(0, 1 + (i % 2), 0, 2, 1), stat(0, 2, i === 2 ? 1 : 0, 3, 2)]
  return [stat(sport === 'Futsal' ? 2 + i : 9 + i, 1 + (i % 2), 0, 0, sport === 'Futsal' ? 1 : 0), stat(sport === 'Futsal' ? 4 : 12, 2, i === 2 ? 1 : 0, 0, 0)]
}

export const matchesSeed: Match[] = compDefs.flatMap(([cid, , sport, teams, , own], ci) =>
  PAIRS.map(([a, b], i) => {
    const cfg = SPORTS[sport]
    const status: MatchStatus = SLOTS[i][0] === 'live' && !own ? 'next' : SLOTS[i][0]
    const time = i === 3 ? ['14:00', '15:30', '14:20', '16:10', '17:00', '14:00','15:00'][ci] : ['19:00', '20:30', '18:00', '19:30', '21:00', '20:00'][(ci + i) % 6]
    const m = fixture(`${cfg.code}-${String(ci * 10 + i + 1).padStart(3, '0')}`, { id: cid, sport }, phases[0], teams[a], teams[b], status, SLOTS[i][1] + (status !== SLOTS[i][0] ? 1 : 0), time)
    if (status === 'done') {
      m.score = [...DONE[sport][i]] as [number, number]
      if (sport === 'Vôlei') m.sets = VOLLEY_SETS[i]
      m.period = sport === 'Vôlei' ? m.sets.length : cfg.defaults.periods
      m.seconds = cfg.defaults.periodMin * 60
      m.stats = seedStats(sport, i)
      m.log = ['Fim — súmula validada pelo mesário', 'Partida encerrada']
    }
    if (status === 'live') {
      Object.assign(m, structuredClone(LIVE[sport]))
      m.stats = seedStats(sport, 1)
      m.log = LIVE_LOG[sport].map(([at, side, text]) => `${at} — ${clubName(side ? m.away : m.home)}: ${text}`)
    }
    return m
  }),
)

const first = ['Lucas', 'Rafael', 'Caio', 'Pedro', 'Mateus', 'Gabriel', 'Thiago', 'Bruno', 'Felipe', 'João', 'Vinícius', 'Diego', 'Ana', 'Lívia', 'Mariana', 'Isabela', 'Bruna', 'Camila', 'Júlia', 'Beatriz']
const last = ['Costa', 'Nunes', 'Ribeiro', 'Rocha', 'Silva', 'Matos', 'Almeida', 'Ferreira', 'Moura', 'Duarte', 'Pereira', 'Barros', 'Teixeira', 'Campos', 'Lima', 'Souza']
export const athletesSeed: Athlete[] = compDefs.slice(0, 5).flatMap(([, , sport, teams], ci) =>
  teams.flatMap((club, ti) =>
    [0, 1, 2].map(k => {
      const n = ci * 12 + ti * 3 + k, pos = SPORTS[sport].positions
      const minor = sport === 'Vôlei' && k === 2
      return { id: `ATL-${n + 101}`, name: `${first[n % first.length]} ${last[(n * 7 + 3) % last.length]}`, club, sport, position: pos[(ti + k) % pos.length], number: [1, 7, 10][k] + ti, status: n % 11 === 4 ? 'Pendente' : n % 17 === 9 ? 'Suspenso' : 'Regular', minor, docs: [true, n % 5 !== 0, !(minor && ti % 2 === 0)] } as Athlete
    }),
  ),
)

const entry = (club: string, competition: string, status: EntryStatus, athletes: number, docs: boolean[]) => ({ club, competition, status, athletes, docs })
export const entriesSeed: Entry[] = [
  ...compDefs.flatMap(([cid, , sport, teams]) => teams.map(club => entry(club, cid, 'Aprovada', SPORTS[sport].roster - 2, [true, true, true]))),
  entry('norte', 'copa-zenith', 'Pendente', 11, [true, false, true]),
  entry('raio', 'liga-metropolitana', 'Pendente', 20, [true, true, false]),
  entry('litoral', 'jifs-regional', 'Pendente', 12, [false, true, true]),
  entry('serra', 'taca-arena', 'Pendente', 14, [true, true, true]),
  entry('aurora', 'aberto-norte', 'Pendente', 10, [true, false, false]),
  entry('uniao', 'circuito-serra', 'Rejeitada', 9, [true, false, false]),
].map((e, i) => ({ ...e, id: `INS-${i + 301}` }))

export const staysSeed: Stay[] = [
  { id: 'HOS-021', delegation: 'Atlas AC', location: 'Alojamento Campus Centro · Bloco B', beds: '14', checkin: dates(-1) },
  { id: 'HOS-022', delegation: 'Norte FC', location: 'Hotel Vila Nova', beds: '12', checkin: dates(-1) },
  { id: 'HOS-023', delegation: 'União Arena', location: 'Alojamento Campus Centro · Bloco C', beds: '13', checkin: dates(0) },
]
