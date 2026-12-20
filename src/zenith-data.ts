export const sports = ['Futsal', 'Futebol', 'Vôlei', 'Basquete', 'Handebol'] as const
export type Sport = typeof sports[number]
export const roles = ['Administrador', 'Organizador', 'Gestor de Clube'] as const
export type Role = typeof roles[number]
export type Competition = { id: string; name: string; sport: Sport; phase: string; rules: string; open: boolean; own: boolean; jifs: boolean }
export type Photo = { url: string; label: string; kind: string }
export type Match = { id: string; competition: string; sport: Sport; phase: string; home: string; away: string; score: [number, number]; points: [number, number]; sets: string[]; period: number; seconds: number; status: 'live' | 'next' | 'done'; day: string; time: string; court: string; log: string[]; photos: Photo[] }
export type Club = { id: string; name: string; city: string; initials: string; color: string }
export type Athlete = { id: string; name: string; club: string; sport: Sport; status: string; docs: boolean[] }
export type Entry = { id: string; club: string; competition: string; status: 'Pendente' | 'Aprovada' | 'Rejeitada'; docs: boolean[] }
export type Stay = { id: string; delegation: string; location: string; beds: string }
export const phases = ['Fase de grupos', 'Quartas de final', 'Semifinal', 'Final']
export const dates = (offset = 0) => { const d = new Date(); d.setDate(d.getDate() + offset); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` }
export const dateLabel = (date: string) => new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', {day:'2-digit', month:'short'}).replace('.', '')
export const competitionsSeed: Competition[] = [
  {id:'copa-zenith',name:'Copa Zenith',sport:'Futsal',phase:phases[0],rules:'Dois tempos de 20 minutos. Os dois melhores de cada grupo avançam.',open:true,own:true,jifs:false},
  {id:'liga-metropolitana',name:'Liga Metropolitana',sport:'Futebol',phase:phases[0],rules:'Dois tempos de 45 minutos; vitória vale três pontos.',open:true,own:true,jifs:false},
  {id:'jifs-regional',name:'JIFS Regional',sport:'Vôlei',phase:phases[0],rules:'Melhor de cinco sets. O quinto set é disputado até 15 pontos, com diferença mínima de dois.',open:true,own:true,jifs:true},
  {id:'circuito-3',name:'Circuito da Serra',sport:'Basquete',phase:phases[2],rules:'Quatro quartos de 10 minutos. Em caso de empate, prorrogação de cinco minutos.',open:false,own:true,jifs:false},
  {id:'taca-arena',name:'Taça Arena',sport:'Handebol',phase:phases[0],rules:'Dois tempos de 30 minutos.',open:true,own:true,jifs:false},
  {id:'aberto-norte',name:'Aberto do Norte',sport:'Futsal',phase:phases[0],rules:'Fase classificatória em turno único.',open:true,own:false,jifs:false},
]
export const clubsSeed: Club[] = [
  {id:'aurora',name:'Aurora FC',city:'Belo Horizonte',initials:'A',color:'#baf964'},
  {id:'vertice',name:'Vértice SC',city:'Contagem',initials:'V',color:'#a8bbff'},
  {id:'atlas',name:'Atlas Vôlei',city:'Ouro Preto',initials:'AT',color:'#ffd186'},
  {id:'norte',name:'Norte Vôlei',city:'Nova Lima',initials:'N',color:'#efadff'},
  {id:'litoral',name:'Litoral BC',city:'Vitória',initials:'L',color:'#ffad92'},
  {id:'serra',name:'Serra Hoops',city:'Sabará',initials:'S',color:'#83ddec'},
  {id:'raio',name:'Raio HC',city:'Betim',initials:'R',color:'#f3cde0'},
  {id:'uniao',name:'União Arena',city:'Ipatinga',initials:'U',color:'#e7ed88'},
]
export const athletesSeed: Athlete[] = [
  ['Lívia Costa','aurora',0],['Rafael Nunes','aurora',1],['Caio Ribeiro','vertice',0],['Mariana Rocha','atlas',2],['Isabela Silva','norte',2],['Lucas Matos','litoral',3],['Pedro Almeida','serra',3],['Bruna Ferreira','raio',4],['Ana Moura','uniao',4],
].map(([name,club,s],i) => ({id:`ATL-${i+1}`,name:String(name),club:String(club),sport:sports[Number(s)],status:i===3?'Pendente':'Regular',docs:[true,i!==3,i!==3]}))
export const entriesSeed: Entry[] = [
  ['aurora','copa-zenith'],['vertice','copa-zenith'],['atlas','jifs-regional'],['norte','jifs-regional'],['litoral','circuito-3'],['serra','circuito-3'],['raio','taca-arena'],['uniao','taca-arena'],['aurora','liga-metropolitana'],['vertice','liga-metropolitana'],['uniao','aberto-norte'],
].map(([club,competition],i) => ({id:`INS-${901+i}`,club,competition,status:[0,2,6,10].includes(i)?'Pendente':'Aprovada',docs:[true,i!==2,i!==6]}))
export const fixture = (id: string, c: Competition, home: string, away: string, status: Match['status'], offset: number, time: string, court: string, score: [number,number]=[0,0]): Match => ({id,competition:c.id,sport:c.sport,phase:c.phase,home,away,status,day:dates(offset),time,court,score,points:status==='live'&&c.sport==='Vôlei'?[18,14]:[0,0],sets:[],period:status==='live'?2:1,seconds:status==='live'?754:0,log:[],photos:[]})
const c = competitionsSeed
export const matchesSeed: Match[] = [
  fixture('Z-101',c[0],'aurora','vertice','live',0,'14:00','Arena Central',[3,2]),
  fixture('Z-102',c[2],'atlas','norte','live',0,'14:20','Quadra 02',[1,0]),
  fixture('Z-103',c[3],'litoral','serra','next',0,'19:00','Ginásio Norte'),
  fixture('Z-104',c[1],'aurora','vertice','next',0,'20:30','Estádio Municipal'),
  fixture('Z-105',c[4],'raio','uniao','next',1,'09:00','Arena Central'),
  fixture('Z-106',c[0],'vertice','aurora','done',-2,'18:00','Arena Central',[4,2]),
  fixture('Z-107',c[1],'vertice','aurora','done',-2,'18:00','Estádio Municipal',[1,2]),
  fixture('Z-108',c[2],'norte','atlas','done',-2,'18:00','Quadra 02',[2,3]),
  fixture('Z-109',c[3],'serra','litoral','done',-2,'18:00','Ginásio Norte',[77,68]),
  fixture('Z-110',c[4],'uniao','raio','done',-2,'18:00','Arena Central',[22,24]),
]
export const uid = (prefix: string) => `${prefix}-${Date.now().toString(36).toUpperCase()}`
export const clock = (s: number) => `${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`
