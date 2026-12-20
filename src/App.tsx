import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import Court from './zenith-court'
import { athletesSeed, clubsSeed, competitionsSeed, matchesSeed, entriesSeed, dates, dateLabel, fixture, phases, roles, sports, uid, type Athlete, type Club, type Competition, type Entry, type Match, type Role, type Sport, type Stay } from './zenith-data'
import { Brand, Btn, Crest, Empty, HeroArt, Icon, Label, LiveCard, Modal, Panel, ScheduleRow, Tag, TitleRow, field, sportIcon } from './zenith-ui'

const nav = [
  ['Visão geral','/','grid'],['Competições','/competicoes','trophy'],['Clubes & atletas','/clubes','users'],['Inscrições','/inscricoes','file'],['Tabela & chaves','/tabelas','bracket'],['CourtScore','/partidas','activity'],['Resultados','/resultados','shield'],
]
const secondary = [['Hospedagem JIFS','/hospedagens','bed'],['Administração','/administracao','settings'],['Portal público','/portal','globe']]
const profiles = {Administrador:['Marina Costa','MC'],Organizador:['Diego Almeida','DA'],'Gestor de Clube':['Renata Lopes','RL']}
const docNames=['Identificação dos atletas','Documentação da equipe','Confirmação do responsável']
const jifsDocs=['Documentação médica','Plano de saúde','Autorização de menores']
const adminSeed:Record<string,string[][]>={Usuários:[['Marina Costa','Administradora'],['Diego Almeida','Organizador'],['Renata Lopes','Gestora de Clube']],Planos:[['Arena Pro','Ativo'],['Clube Base','Ativo']],Assinaturas:[['Circuito da Serra','Arena Pro'],['Aurora FC','Clube Base']],Faturas:[['FAT-038 · R$ 289,00','Pago'],['FAT-043 · R$ 149,00','Em aberto']],Patrocínios:[['Arena Energia','Copa Zenith'],['Circuito Brasil','JIFS Regional']],Auditoria:[['Ambiente demonstrativo iniciado','Sistema']]}
const getPath=()=>window.location.hash.slice(1)||window.location.pathname||'/'
const go=(path:string)=>{window.location.hash=path}
const heading=(path:string)=>[...nav,...secondary].find(([,key])=>key===path)?.[0] || 'Mesa de operação'
type Draft = {kind:string; id?:string; context?:string}
type Scenario='normal'|'empty'|'error'|'loading'|'denied'

function PageHead({title,sub,action,eyebrow='PAINEL OPERACIONAL'}:{title:string;sub:string;action?:ReactNode;eyebrow?:string}) {
  return <div className="flex flex-wrap items-end justify-between gap-4"><div><div className="mb-2 flex items-center gap-2.5 font-mono text-xs font-medium tracking-[.18em] text-acid"><span className="h-0.5 w-5 bg-acid"/>{eyebrow}</div><h1 className="font-display text-[48px] leading-[.94] font-bold tracking-[.01em] uppercase sm:text-[58px]">{title}</h1><p className="mt-2.5 text-muted sm:text-[15px]">{sub}</p></div>{action}</div>
}
function List({children}:{children:ReactNode}){return <Panel className="divide-y divide-line">{children}</Panel>}
function RecordRow({left,children,actions}:{left?:ReactNode;children:ReactNode;actions?:ReactNode}){
  return <div className="flex min-h-17 flex-wrap items-center gap-3 px-4 py-2.5 sm:px-5">{left}<div className="min-w-[140px] flex-1">{children}</div>{actions&&<div className="flex flex-wrap items-center gap-2">{actions}</div>}</div>
}
function SportFilter({value,onChange}:{value:string;onChange:(v:string)=>void}){
  return <select aria-label="Filtrar modalidade" className={field} value={value} onChange={e=>onChange(e.target.value)}><option value="">Todas as modalidades</option>{sports.map(s=><option key={s}>{s}</option>)}</select>
}
function App() {
  const [path,setPath]=useState(getPath),[role,setRole]=useState<Role>('Administrador'),[session,setSession]=useState<'ready'|'expired'|'out'>('ready')
  const [menu,setMenu]=useState(false),[drawer,setDrawer]=useState(false),[notice,setNotice]=useState(false),[scenario,setScenario]=useState<Scenario>('normal')
  const [competitions,setCompetitions]=useState(competitionsSeed),[clubs,setClubs]=useState(clubsSeed),[athletes,setAthletes]=useState(athletesSeed),[matches,setMatches]=useState(matchesSeed),[entries,setEntries]=useState(entriesSeed)
  const [stays,setStays]=useState<Stay[]>([{id:'HOS-21',delegation:'Atlas Vôlei',location:'Residência Campus Centro',beds:'14'},{id:'HOS-22',delegation:'Norte Vôlei',location:'Hotel Vila Nova',beds:'12'}])
  const [admin,setAdmin]=useState(adminSeed),[adminTab,setAdminTab]=useState('Usuários')
  const [sport,setSport]=useState(''),[query,setQuery]=useState(''),[phase,setPhase]=useState(''),[matchStatus,setMatchStatus]=useState(''),[clubTab,setClubTab]=useState('Elenco'),[tableTab,setTableTab]=useState('Grupos')
  const [selected,setSelected]=useState('copa-zenith'),[preview,setPreview]=useState<Match[]|null>(null),[draft,setDraft]=useState<Draft|null>(null),[formError,setFormError]=useState(''),[toast,setToast]=useState('')
  useEffect(()=>{const listener=()=>{setPath(getPath());setSport('');setQuery('');setPhase('');setMatchStatus('');setClubTab('Elenco');setTableTab('Grupos');setPreview(null);setDraft(null);setDrawer(false);setMenu(false);setNotice(false);window.scrollTo(0,0)};window.addEventListener('hashchange',listener);return()=>window.removeEventListener('hashchange',listener)},[])
  useEffect(()=>{if(!toast)return;const timer=window.setTimeout(()=>setToast(''),3800);return()=>window.clearTimeout(timer)},[toast])
  useEffect(()=>{if(scenario!=='loading')return;const timer=window.setTimeout(()=>setScenario('normal'),1100);return()=>window.clearTimeout(timer)},[scenario])
  useEffect(()=>{if(!drawer&&!menu&&!notice)return;const close=(e:KeyboardEvent)=>{if(e.key==='Escape'){setDrawer(false);setMenu(false);setNotice(false)}};window.addEventListener('keydown',close);return()=>window.removeEventListener('keydown',close)},[drawer,menu,notice])
  const isAdmin=role==='Administrador', manager=role==='Gestor de Clube', isPublic=path==='/portal'
  const club=(id:string)=>clubs.find(c=>c.id===id), comp=(id:string)=>competitions.find(c=>c.id===id)
  const visibleComps=competitions.filter(c=>isAdmin||(manager?c.open||entries.some(e=>e.club==='aurora'&&e.competition===c.id):c.own))
  const visibleEntries=entries.filter(e=>visibleComps.some(c=>c.id===e.competition)&&(!manager||e.club==='aurora'))
  const visibleClubs=clubs.filter(c=>!manager||c.id==='aurora')
  const visibleAthletes=athletes.filter(a=>visibleClubs.some(c=>c.id===a.club))
  const visibleMatches=matches.filter(m=>isPublic||((!manager||m.home==='aurora'||m.away==='aurora')&&visibleComps.some(c=>c.id===m.competition)))
  const live=visibleMatches.filter(m=>m.status==='live'), upcoming=visibleMatches.filter(m=>m.status==='next').sort((a,b)=>(a.day+a.time).localeCompare(b.day+b.time)), pending=visibleEntries.filter(e=>e.status==='Pendente')
  const hasJifs=!manager&&visibleComps.some(c=>c.jifs)
  const route=path.split('/').filter(Boolean)
  const clubDetail=route[0]==='clubes'&&route[1]?club(route[1]):undefined
  const compDetail=route[0]==='competicoes'&&route[1]?comp(route[1]):undefined
  const bulletin=route[0]==='campeonatos'&&route[2]==='boletim'?comp(route[1]):undefined
  const match=route[0]==='partidas'&&route[1]?visibleMatches.find(m=>m.id===route[1]):undefined
  const updateMatch=useCallback((fn:(m:Match)=>Match)=>setMatches(list=>list.map(m=>m.id===route[1]?fn(m):m)),[route[1]])
  const denied=(route[0]==='clubes'&&!!route[1]&&manager&&route[1]!=='aurora')||(!!compDetail&&!visibleComps.includes(compDetail))||(!!bulletin&&!visibleComps.includes(bulletin))||(path==='/administracao'&&!isAdmin)||(path==='/hospedagens'&&!hasJifs)||(path==='/tabelas'&&manager)||(route[0]==='partidas'&&manager&&!match)
  const title=clubDetail?.name||compDetail?.name||(bulletin?'Boletim oficial':heading(path))
  const open=(kind:string,id?:string,context?:string)=>{setFormError('');setDraft({kind,id,context})}
  const report=(msg:string)=>{setToast(msg);setAdmin(old=>({...old,Auditoria:[[msg,role],...old.Auditoria]}))}
  const nameOf=(id:string)=>club(id)?.name||'A definir'
  const compName=(id:string)=>comp(id)?.name||'Competição'
  const toMatch=(id:string)=>go(`/partidas/${id}`)
  const search=(str:string)=>str.toLocaleLowerCase('pt-BR').includes(query.trim().toLocaleLowerCase('pt-BR'))
  const empty=<Empty/>
  const scoped=visibleMatches.filter(m=>(!sport||m.sport===sport)&&(!phase||m.phase===phase)&&(!matchStatus||m.status===matchStatus))
  const tableComp=visibleComps.find(c=>c.id===selected)||visibleComps[0]
  const tableRows=(c:Competition)=>visibleMatches.filter(m=>m.competition===c.id)
  function exportCsv(rows: Match[]) {
    const csv=[['ID','Competição','Modalidade','Fase','Mandante','Visitante','Placar mandante','Placar visitante'],...rows.map(m=>[m.id,compName(m.competition),m.sport,m.phase,nameOf(m.home),nameOf(m.away),m.score[0],m.score[1]])].map(row=>row.map(v=>`"${String(v).replaceAll('"','""')}"`).join(';')).join('\r\n')
    const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}))
    const a=document.createElement('a');a.href=url;a.download='zenith-resultados.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  function previewSchedule(c:Competition) {
    const ids=[...new Set(visibleEntries.filter(e=>e.competition===c.id&&e.status==='Aprovada').map(e=>e.club))]
    const pairs:Match[]=[]
    ids.forEach((home,i)=>ids.slice(i+1).forEach(away=>pairs.push(fixture(`${uid('TAB')}-${pairs.length}`,{...c,phase:phases[0]},home,away,'next',pairs.length+1,'18:00','Arena Central'))))
    setPreview(pairs)
  }
  function generate(c:Competition) {
    if(!preview?.length)return
    const old=matches.filter(m=>m.competition===c.id), kept=old.filter(m=>m.status!=='next').length
    setMatches(all=>[...all.filter(m=>m.competition!==c.id||m.status!=='next'),...preview]);setPreview(null);setDraft(null);report(`Tabela gerada. ${kept} partida(s) em andamento ou encerrada(s) preservada(s).`)
  }
  function advance(c:Competition) {
    const current=tableRows(c).filter(m=>m.phase===c.phase)
    if(!current.length||current.some(m=>m.status!=='done')){setToast('Encerre as partidas da fase atual antes de avançar.');return}
    const idx=c.phase===phases[0]?2:phases.indexOf(c.phase)+1
    if(idx>=phases.length){setToast('A competição já está na final.');return}
    if(c.phase!==phases[0]&&current.some(m=>m.score[0]===m.score[1])){setToast('Retifique os empates do mata-mata antes de avançar.');return}
    const qualifiers=c.phase===phases[0]?rank(current).map(r=>r.id).slice(0,4):[...new Set(current.map(m=>m.score[0]>m.score[1]?m.home:m.away))]
    if(qualifiers.length<2){setToast('Não há dois classificados para avançar.');return}
    const next=qualifiers.length===2?phases[3]:phases[idx];const newGames:Match[]=[]
    for(let i=0;i<Math.floor(qualifiers.length/2);i++)newGames.push(fixture(`${uid('CH')}-${i}`,{...c,phase:next},qualifiers[i],qualifiers[qualifiers.length-1-i],'next',i+1,'19:00','Arena Central'))
    setMatches(all=>[...all,...newGames]);setCompetitions(all=>all.map(x=>x.id===c.id?{...x,phase:next}:x));setTableTab('Mata-mata');report(`Fase atualizada: ${next}.`)
  }
  function rank(rows:Match[]){
    const stats=new Map<string,{id:string;j:number;v:number;saldo:number;pts:number}>()
    rows.filter(m=>m.status==='done').forEach(m=>[m.home,m.away].forEach((id,i)=>{const r=stats.get(id)||{id,j:0,v:0,saldo:0,pts:0};const dif=m.score[i]-m.score[1-i];r.j++;r.v+=Number(dif>0);r.saldo+=dif;r.pts+=dif>0?3:dif===0?1:0;stats.set(id,r)}))
    return [...stats.values()].sort((a,b)=>b.pts-a.pts||b.saldo-a.saldo)
  }
  function standings(rows:Match[]) {
    const stats=rank(rows)
    return <Panel><TitleRow icon="bracket" title="Classificação"/>{!stats.length?<p className="p-5 text-muted">A classificação será calculada a partir dos jogos encerrados.</p>:<table className="w-full text-left tabular-nums"><thead className="border-b border-line text-muted"><tr>{['#','Equipe','J','V','SG','Pts'].map(h=><th key={h} className="px-2 py-3 sm:px-4" scope="col">{h}</th>)}</tr></thead><tbody>{stats.map((r,i)=><tr key={r.id} className="border-b border-line last:border-0"><td className="px-2 py-3 text-muted sm:px-4">{i+1}</td><th scope="row" className="px-2 sm:px-4">{nameOf(r.id)}</th>{[r.j,r.v,r.saldo,r.pts].map((n,k)=><td key={k} className={`px-2 sm:px-4 ${k===3?'font-bold text-acid':''}`}>{n}</td>)}</tr>)}</tbody></table>}</Panel>
  }
  const entryRows=(list:Entry[],compact=false)=><List>{list.map(e=><RecordRow key={e.id} left={<Crest club={club(e.club)}/>} actions={<><Tag tone={e.status==='Pendente'?'warn':e.status==='Aprovada'?'lime':'neutral'}>{e.status}</Tag><Btn kind="ghost" onClick={()=>open('Inscrição',e.id)} aria-label={`${compact?'Revisar':'Abrir'} inscrição de ${nameOf(e.club)}`}><Icon name="chevron" size={16}/></Btn></>}><strong>{nameOf(e.club)}</strong><p className="text-muted">{compName(e.competition)} <span className="font-mono">· {e.id}</span></p></RecordRow>)}</List>
  const resultsRows=(list:Match[],actions=true)=>list.length?<List>{list.map(m=><RecordRow key={m.id} left={<Icon name={sportIcon(m.sport)} className="text-acid"/>} actions={<><span className="font-display text-[26px] font-bold tabular-nums text-acid">{m.score.join(' : ')}</span>{actions&&<Btn onClick={()=>toMatch(m.id)}>Súmula</Btn>}</>}><strong>{nameOf(m.home)} × {nameOf(m.away)}</strong><p className="text-muted">{compName(m.competition)} · {m.sport} · {m.phase}</p></RecordRow>)}</List>:empty
  const tabs=(labels:string[],current:string,choose:(s:string)=>void)=><div aria-label="Visualização" className="flex flex-wrap gap-1.5">{labels.map(s=><Btn kind={current===s?'lime':'normal'} aria-pressed={current===s} key={s} onClick={()=>choose(s)}>{s}</Btn>)}</div>

  function dashboard() {
    const kpis=[
      {icon:'trophy',value:visibleComps.length,label:manager?'Competições disponíveis':'Competições ativas',detail:'Temporada atual',path:'/competicoes'},
      {icon:'activity',value:live.length,label:'Partidas ao vivo',detail:'Em andamento agora',path:manager?'/resultados':'/partidas'},
      {icon:'users',value:manager?visibleAthletes.length:visibleClubs.length,label:manager?'Atletas do clube':'Clubes cadastrados',detail:manager?'Elenco · Aurora FC':'Base de clubes',path:manager?'/clubes/aurora':'/clubes'},
      {icon:'file',value:pending.length,label:'Inscrições pendentes',detail:manager?'Acompanhar solicitações':'Aguardando revisão',path:'/inscricoes'},
    ]
    return <>
      <PageHead title="Visão geral" sub={manager?'Acompanhe o elenco, as inscrições e os jogos do Aurora FC.':'Acompanhe suas competições, partidas e pendências em um só lugar.'} action={<Btn kind="lime" onClick={()=>manager?open('Nova inscrição'):open('Nova competição')}><Icon name="plus"/>{manager?'Nova inscrição':'Nova competição'}</Btn>}/>
      <section className="relative isolate min-h-[208px] overflow-hidden rounded-[5px] border border-[#343e26] bg-[#10150e]">
        <HeroArt/><div className="relative z-10 flex min-h-[208px] flex-col items-start justify-center px-5 py-5 sm:px-7"><span className="mb-2 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[.17em] text-acid"><Icon name="radio" size={16}/> Central de operações</span><h2 className="font-display text-[40px] leading-[.9] font-bold tracking-wide uppercase sm:text-[51px]">O jogo <span className="text-acid">não para.</span></h2><p className="mt-2.5 max-w-[320px] text-ink">Da primeira inscrição ao apito final.</p><Btn kind="normal" className="mt-3 border-[#506036] bg-[#181f12]" onClick={()=>go(manager?'/resultados':'/partidas')}><Icon name="activity" size={16}/>{manager?'Acompanhar resultados':'Abrir CourtScore'}<Icon name="arrowUp" size={15}/></Btn></div>
        <span aria-hidden="true" className="absolute top-3 right-4 hidden border border-[#435135] bg-[#171e12] px-2 py-1 font-mono text-xs tracking-wide text-[#d3e5bd] sm:block">ZENITH / OPS</span>
      </section>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4 xl:gap-4">{kpis.map((k,i)=><button key={k.label} onClick={()=>go(k.path)} className="relative grid min-w-0 gap-1 rounded-[5px] border border-line bg-panel p-3.5 text-left hover:border-acid sm:px-4"><span className="flex items-center justify-between gap-2"><span className={`inline-grid size-8 place-items-center rounded-[3px] border ${i===1?'border-[#435522] bg-[#233211] text-acid':i===3?'border-[#4b3d26] bg-[#241e14] text-alert':'border-line bg-[#1b211b] text-muted'}`}><Icon name={k.icon} size={17}/></span><Icon name="arrowUp" size={15} className="text-muted"/></span><strong className={`font-display text-[39px] leading-none font-bold tabular-nums ${i===1?'text-acid':''}`}>{String(k.value).padStart(2,'0')}</strong><span className="font-bold leading-tight">{k.label}</span><span className="text-muted">{k.detail}</span></button>)}</div>
      <div className="grid gap-4 lg:grid-cols-[1.16fr_1fr]">
        <Panel><TitleRow icon="radio" title="Ao vivo agora" meta={<Tag tone="lime" dot>{live.length} ao vivo</Tag>} action={<Btn kind="ghost" onClick={()=>go(manager?'/resultados':'/partidas')} aria-label="Todas as partidas"><Icon name="arrow" size={17}/></Btn>}/><div className="space-y-2.5 p-3 sm:p-4">{live.length?live.slice(0,3).map(m=><LiveCard key={m.id} m={m} club={club} competition={compName(m.competition)} onClick={()=>toMatch(m.id)}/>):<p className="p-2 text-muted">Sem partidas ao vivo no momento.</p>}</div></Panel>
        <Panel><TitleRow icon="calendar" title="Próximos jogos" action={<Btn kind="ghost" onClick={()=>go('/partidas')} className="text-acid">Ver agenda <Icon name="arrow" size={15}/></Btn>}/>{upcoming.length?upcoming.slice(0,3).map(m=><ScheduleRow key={m.id} m={m} club={club} onClick={()=>toMatch(m.id)}/>):<p className="p-5 text-muted">Nenhum jogo agendado.</p>}</Panel>
      </div>
      <Panel><TitleRow icon="file" title="Inscrições pendentes" meta={<Tag tone="warn">{pending.length} pendentes</Tag>} action={<Btn kind="ghost" onClick={()=>go('/inscricoes')}>Ver inscrições <Icon name="arrow" size={15}/></Btn>}/><div className="p-3 sm:p-4">{pending.length?entryRows(pending.slice(0,3),true):<p className="p-2 text-muted">Nenhuma inscrição pendente.</p>}</div></Panel>
    </>
  }
  function save(e:FormEvent<HTMLFormElement>){
    e.preventDefault();if(!draft)return
    const data=new FormData(e.currentTarget),v=(k:string)=>String(data.get(k)||'').trim(),k=draft.kind
    if(data.has('name')&&v('name').length<2){setFormError('Informe um nome com pelo menos dois caracteres.');return}
    if(k.includes('competição')){
      const old=comp(draft.id||'');if(competitions.some(c=>c.name.toLowerCase()===v('name').toLowerCase()&&c.id!==old?.id)){setFormError('Já existe uma competição com esse nome.');return}
      const next:Competition={id:old?.id||uid('CMP'),name:v('name'),sport:v('sport') as Sport,phase:old?.phase||v('phase'),rules:v('rules'),open:data.has('open'),own:old?.own??true,jifs:data.has('jifs')}
      if(old&&old.sport!==next.sport&&matches.some(m=>m.competition===old.id)){setFormError('A modalidade não pode mudar após o cadastro de partidas.');return}
      setCompetitions(all=>old?all.map(c=>c.id===old.id?next:c):[...all,next]);report(`${next.name}: competição salva.`);go(`/competicoes/${next.id}`)
    } else if(k.includes('clube')){
      const old=club(draft.id||'');const next:Club={id:old?.id||uid('CLB'),name:v('name'),city:v('city'),initials:v('initials').toUpperCase(),color:old?.color||'#c8f793'}
      setClubs(all=>old?all.map(c=>c.id===old.id?next:c):[...all,next]);report('Clube salvo.');go(`/clubes/${next.id}`)
    } else if(k.includes('atleta')){
      const old=athletes.find(a=>a.id===draft.id)
      const next:Athlete={id:old?.id||uid('ATL'),name:v('name'),club:manager?'aurora':v('club'),sport:v('sport') as Sport,status:v('status'),docs:old?.docs||[false,false,false]}
      setAthletes(all=>old?all.map(a=>a.id===old.id?next:a):[...all,next]);report('Atleta salvo.')
    } else if(k==='Nova inscrição'){
      const team=manager?'aurora':v('club'), cid=v('competition')
      if(visibleEntries.some(r=>r.club===team&&r.competition===cid&&r.status!=='Rejeitada')){setFormError('Este clube já tem uma inscrição ativa na competição.');return}
      if(!comp(cid)?.open){setFormError('As inscrições desta competição estão encerradas.');return}
      setEntries(all=>[...all,{id:uid('INS'),club:team,competition:cid,status:'Pendente',docs:docNames.map((_,i)=>data.has(`doc${i}`))}]);report('Inscrição enviada para análise.')
    } else if(k.includes('hospedagem')){
      const next:Stay={id:draft.id||uid('HOS'),delegation:v('name'),location:v('location'),beds:v('beds')}
      setStays(all=>draft.id?all.map(s=>s.id===draft.id?next:s):[...all,next]);report('Hospedagem salva.')
    } else if(k==='Agendar partida'){
      setMatches(all=>all.map(m=>m.id===draft.id?{...m,day:v('day'),time:v('time'),court:v('court')}:m));report('Agendamento atualizado.')
    } else if(k==='Registro administrativo'){
      setAdmin(old=>({...old,[adminTab]:[...old[adminTab],[v('name'),v('status')]]}));report(`Registro adicionado em ${adminTab.toLowerCase()}.`)
    }
    setDraft(null)
  }
  function editor(){
    if(!draft)return null
    const k=draft.kind, c=comp(draft.id||''),cl=club(draft.id||''),ath=athletes.find(a=>a.id===draft.id),en=visibleEntries.find(e=>e.id===draft.id),st=stays.find(s=>s.id===draft.id),m=matches.find(m=>m.id===draft.id)
    const close=()=>setDraft(null)
    const input=(name:string,key:string,value='',type='text')=><Label name={name}><input name={key} type={type} defaultValue={value} required min={type==='number'?1:undefined} maxLength={key==='initials'?3:undefined} className={field}/></Label>
    const select=(name:string,key:string,options:[string,string][],value?:string)=><Label name={name}><select name={key} defaultValue={value} className={field} required>{options.length?options.map(([id,label])=><option value={id} key={id}>{label}</option>):<option value="">Nenhuma opção disponível</option>}</select></Label>
    const check=(name:string,key:string,checked=false)=><label className="flex min-h-11 items-center gap-2"><input name={key} type="checkbox" defaultChecked={checked} className="size-5 accent-acid"/>{name}</label>
    const teamSelect=select('Clube','club',visibleClubs.map(c=>[c.id,c.name]),ath?.club||draft.context)
    return <Modal title={k} onClose={close}>
      {k==='Confirmar regeneração'?<div className="grid gap-4"><p>{tableComp&&tableRows(tableComp).filter(m=>m.status==='next').length} partida(s) agendada(s) serão substituídas. Partidas ao vivo e encerradas serão preservadas.</p><Btn kind="danger" onClick={()=>tableComp&&generate(tableComp)}>Confirmar regeneração</Btn></div>:
      k==='Excluir hospedagem'?<div className="grid gap-4"><p>Excluir a hospedagem de <strong>{st?.delegation}</strong>?</p><Btn kind="danger" onClick={()=>{setStays(all=>all.filter(x=>x.id!==draft.id));close();report('Hospedagem excluída.')}}>Excluir hospedagem</Btn></div>:
      k==='Inscrição'&&en?<div className="grid gap-3"><p className="font-bold">{nameOf(en.club)} · {compName(en.competition)}</p><Tag tone={en.status==='Pendente'?'warn':'neutral'}>{en.status}</Tag><h3 className="font-bold">Checklist da inscrição</h3>{docNames.map((doc,i)=><label key={doc} className="flex min-h-11 items-center gap-2"><input type="checkbox" checked={en.docs[i]} disabled={!manager||en.status!=='Pendente'} className="size-5 accent-acid" onChange={()=>setEntries(all=>all.map(x=>x.id===en.id?{...x,docs:x.docs.map((d,j)=>i===j?!d:d)}:x))}/>{doc}</label>)}{formError&&<p className="text-alert" role="alert">{formError}</p>}{!manager&&en.status==='Pendente'&&<div className="flex gap-2">{(['Rejeitada','Aprovada'] as const).map(status=><Btn key={status} kind={status==='Aprovada'?'lime':'danger'} onClick={()=>{if(status==='Aprovada'&&!en.docs.every(Boolean)){setFormError('As pendências do checklist precisam ser resolvidas antes da aprovação.');return}setEntries(all=>all.map(x=>x.id===en.id?{...x,status}:x));close();report(`Inscrição ${status.toLowerCase()}.`)}}>{status==='Aprovada'?'Aprovar':'Rejeitar'}</Btn>)}</div>}</div>:
      <form className="grid gap-3" onSubmit={save}>
        {k.includes('competição')&&<>{input('Nome da competição','name',c?.name)}<div className="grid gap-3 sm:grid-cols-2">{select('Modalidade','sport',sports.map(s=>[s,s]),c?.sport)}{c?<div><span className="block pb-2 font-semibold">Fase atual</span><Tag>{c.phase}</Tag></div>:select('Fase inicial','phase',phases.map(s=>[s,s]))}</div><Label name="Regulamento"><textarea name="rules" required defaultValue={c?.rules} className={`${field} py-2`} rows={3}/></Label>{check('Inscrições abertas','open',c?.open??true)}{check('Ativar módulo JIFS','jifs',c?.jifs)}</>}
        {k.includes('clube')&&<>{input('Nome do clube','name',cl?.name)}{input('Cidade','city',cl?.city)}{input('Sigla','initials',cl?.initials)}</>}
        {k.includes('atleta')&&<>{input('Nome do atleta','name',ath?.name)}{teamSelect}{select('Modalidade','sport',sports.map(s=>[s,s]),ath?.sport)}{select('Situação','status',['Regular','Pendente','Inativo'].map(s=>[s,s]),ath?.status)}</>}
        {k==='Nova inscrição'&&<>{teamSelect}{select('Competição','competition',visibleComps.filter(c=>c.open).map(c=>[c.id,c.name]),draft.context)}{docNames.map((d,i)=> <div key={d}>{check(d,`doc${i}`)}</div>)}</>}
        {k.includes('hospedagem')&&<>{input('Delegação ou equipe','name',st?.delegation)}{input('Local da hospedagem','location',st?.location)}{input('Número de vagas','beds',st?.beds,'number')}</>}
        {k==='Agendar partida'&&<>{input('Data','day',m?.day,'date')}{input('Hora','time',m?.time,'time')}{input('Quadra ou local','court',m?.court)}</>}
        {k==='Registro administrativo'&&<>{input('Nome ou referência','name')}{input('Situação ou descrição','status')}</>}
        {formError&&<p role="alert" className="rounded border border-[#775642] bg-[#271c15] p-3 text-alert">{formError}</p>}
        <div className="mt-2 flex justify-end gap-2"><Btn type="button" onClick={close}>Cancelar</Btn><Btn type="submit" kind="lime">Salvar</Btn></div>
      </form>}
    </Modal>
  }
  function workspace(){
    if(denied||scenario==='denied')return <Empty type="denied" detail={manager?'O gestor tem acesso apenas aos dados do próprio clube (Aurora FC) e às suas partidas e inscrições.':undefined} action={<Btn onClick={()=>{setScenario('normal');go('/')}}>Voltar à visão geral</Btn>}/>
    if(scenario==='error')return <Empty type="error" action={<Btn kind="lime" onClick={()=>setScenario('loading')}>Tentar novamente</Btn>}/>
    if(scenario==='empty')return <Empty action={<Btn onClick={()=>setScenario('normal')}>Restaurar dados de demonstração</Btn>}/>
    if(scenario==='loading')return <Panel className="space-y-4 p-5"><span role="status">Carregando dados de demonstração…</span>{[1,2,3,4].map(x=><div key={x} className="h-12 animate-pulse rounded bg-line"/>)}</Panel>
    if(path==='/')return dashboard()
    if(path==='/competicoes') {
      const list=visibleComps.filter(c=>(!sport||c.sport===sport)&&search(c.name))
      return <><PageHead title="Competições" sub="Gerencie modalidades, regulamentos e fases da temporada." action={!manager&&<Btn kind="lime" onClick={()=>open('Nova competição')}><Icon name="plus"/>Nova competição</Btn>}/><div className="grid gap-3 sm:grid-cols-2"><input aria-label="Buscar competição" placeholder="Buscar competição…" className={field} value={query} onChange={e=>setQuery(e.target.value)}/><SportFilter value={sport} onChange={setSport}/></div>{list.length?<List>{list.map(c=><RecordRow key={c.id} left={<Icon name={sportIcon(c.sport)} className="text-acid"/>} actions={<><Tag tone={c.open?'lime':'neutral'}>{c.open?'Inscrições abertas':'Encerradas'}</Tag><Btn onClick={()=>go(`/competicoes/${c.id}`)}>Abrir <Icon name="chevron" size={15}/></Btn></>}><strong>{c.name}</strong><p className="text-muted">{c.sport} · {c.phase}{c.jifs?' · JIFS':''}</p></RecordRow>)}</List>:empty}</>
    }
    if(compDetail){
      const c=compDetail
      return <><PageHead title={c.name} sub={`${c.sport} · ${c.phase}`} action={manager?(c.open&&<Btn kind="lime" onClick={()=>open('Nova inscrição',undefined,c.id)}>Inscrever meu clube</Btn>):<Btn kind="lime" onClick={()=>open('Editar competição',c.id)}><Icon name="edit"/>Editar competição</Btn>}/><Panel><TitleRow icon="file" title="Regulamento" meta={c.jifs?<Tag tone="lime">JIFS</Tag>:undefined}/><div className="space-y-4 p-5"><p className="whitespace-pre-wrap">{c.rules}</p><div className="flex flex-wrap gap-2">{!manager&&<><Btn onClick={()=>{setCompetitions(all=>all.map(x=>x.id===c.id?{...x,open:!x.open}:x));report(c.open?'Inscrições encerradas.':'Inscrições abertas.')}}>{c.open?'Encerrar inscrições':'Abrir inscrições'}</Btn><Btn onClick={()=>{setSelected(c.id);go('/tabelas')}}>Tabela & chaves</Btn></>}<Btn onClick={()=>go(`/campeonatos/${c.id}/boletim`)}>Boletim oficial <Icon name="arrowUp" size={15}/></Btn></div></div></Panel><h2 className="font-display text-2xl font-bold uppercase">Inscrições da competição</h2>{visibleEntries.some(e=>e.competition===c.id)?entryRows(visibleEntries.filter(e=>e.competition===c.id)):empty}</>
    }
    if(path==='/clubes'||clubDetail){
      const list=visibleClubs.filter(c=>search(`${c.name} ${c.city}`))
      const members=visibleAthletes.filter(a=>(!clubDetail||a.club===clubDetail.id)&&(!sport||sport===a.sport)&&search(a.name))
      const showDocs=!!clubDetail&&hasJifs&&visibleEntries.some(e=>e.club===clubDetail.id&&comp(e.competition)?.jifs)
      return <><PageHead title={clubDetail?.name||'Clubes & atletas'} sub={clubDetail?`${clubDetail.city} · Elenco, vínculos e documentação.`:'Cadastros, elencos e situação dos atletas.'} action={<div className="flex flex-wrap gap-2">{!clubDetail&&!manager&&<Btn onClick={()=>open('Novo clube')}>Novo clube</Btn>}{clubDetail&&<Btn onClick={()=>open('Editar clube',clubDetail.id)}>Editar clube</Btn>}<Btn kind="lime" onClick={()=>open('Novo atleta',undefined,clubDetail?.id)}><Icon name="plus"/>Novo atleta</Btn></div>}/>
        {tabs(clubDetail?['Elenco',...(showDocs?['Documentação JIFS']:[])]:['Elenco','Clubes'],clubTab,s=>{setClubTab(s);setQuery('')})}
        <div className="grid gap-3 sm:grid-cols-2"><input aria-label="Buscar registros" placeholder={clubTab==='Clubes'?'Buscar clube ou cidade…':'Buscar atleta…'} className={field} value={query} onChange={e=>setQuery(e.target.value)}/>{clubTab!=='Clubes'&&<SportFilter value={sport} onChange={setSport}/>}</div>
        {clubTab==='Clubes'?(list.length?<List>{list.map(c=><RecordRow key={c.id} left={<Crest club={c}/>} actions={<Btn onClick={()=>go(`/clubes/${c.id}`)}>Ver clube</Btn>}><strong>{c.name}</strong><p className="text-muted">{c.city} · {visibleAthletes.filter(a=>a.club===c.id).length} atleta(s)</p></RecordRow>)}</List>:empty):members.length?<List>{members.map(a=><RecordRow key={a.id} left={<Crest club={club(a.club)}/>} actions={clubTab==='Documentação JIFS'&&showDocs?<div className="flex flex-wrap gap-2">{jifsDocs.map((d,i)=><label key={d} className="flex min-h-11 items-center gap-1.5"><input type="checkbox" className="size-5 accent-acid" checked={a.docs[i]} onChange={()=>setAthletes(all=>all.map(x=>x.id===a.id?{...x,docs:x.docs.map((val,j)=>i===j?!val:val)}:x))}/>{d}</label>)}</div>:<><Tag tone={a.status==='Regular'?'lime':'warn'}>{a.status}</Tag><Btn onClick={()=>open('Editar atleta',a.id)}>Editar</Btn>{!clubDetail&&<Btn onClick={()=>go(`/clubes/${a.club}`)}>Clube</Btn>}</>}><strong>{a.name}</strong><p className="text-muted">{nameOf(a.club)} · {a.sport} · {a.id}</p></RecordRow>)}</List>:empty}</>
    }
    if(path==='/inscricoes'){
      const list=visibleEntries.filter(e=>(!phase||e.status===phase)&&search(`${nameOf(e.club)} ${compName(e.competition)}`))
      return <><PageHead title="Inscrições" sub="Confira a fila de inscrições e as pendências documentais." action={<Btn kind="lime" onClick={()=>open('Nova inscrição')}><Icon name="plus"/>Nova inscrição</Btn>}/><div className="grid gap-3 sm:grid-cols-2"><input aria-label="Buscar inscrição" placeholder="Buscar clube ou competição…" className={field} value={query} onChange={e=>setQuery(e.target.value)}/><select aria-label="Situação da inscrição" className={field} value={phase} onChange={e=>setPhase(e.target.value)}><option value="">Todas as situações</option><option>Pendente</option><option>Aprovada</option><option>Rejeitada</option></select></div>{list.length?entryRows(list):empty}</>
    }
    if(path==='/tabelas'&&tableComp){
      const c=tableComp, rows=tableRows(c), groups=rows.filter(m=>m.phase===phases[0]), elimination=rows.filter(m=>m.phase!==phases[0])
      return <><PageHead title="Tabela & chaves" sub="Planeje os confrontos, agende jogos e avance de fase." action={<Btn kind="lime" onClick={()=>previewSchedule(c)}>Prévia da tabela</Btn>}/><select aria-label="Selecionar competição" className={field} value={c.id} onChange={e=>{setSelected(e.target.value);setPreview(null)}}>{visibleComps.map(x=><option key={x.id} value={x.id}>{x.name} · {x.sport}</option>)}</select>{tabs(['Grupos','Mata-mata'],tableTab,setTableTab)}
      {preview&&<Panel><TitleRow icon="calendar" title="Prévia de confrontos" action={<Btn kind="ghost" onClick={()=>setPreview(null)}>Cancelar prévia</Btn>}/><div className="grid gap-3 p-5">{preview.length?<>{preview.map(m=><p key={m.id}>{nameOf(m.home)} × {nameOf(m.away)} · {dateLabel(m.day)} às {m.time}</p>)}<Btn kind="lime" onClick={()=>rows.length?open('Confirmar regeneração'):generate(c)}>Gerar tabela</Btn></>:<p className="text-muted">São necessários pelo menos dois clubes aprovados.</p>}</div></Panel>}
      {tableTab==='Grupos'?<>{standings(groups)}<Panel><TitleRow icon="calendar" title="Grupo A"/>{groups.length?groups.map(m=><RecordRow key={m.id} actions={m.status==='next'?<Btn onClick={()=>open('Agendar partida',m.id)}>Agendar</Btn>:<Btn onClick={()=>toMatch(m.id)}>Ver partida</Btn>}><strong>{nameOf(m.home)} × {nameOf(m.away)}</strong><p className="text-muted">{dateLabel(m.day)} · {m.time} · {m.court}</p></RecordRow>):<p className="p-5 text-muted">Gere a tabela para incluir jogos de grupo.</p>}</Panel></>:<div className="grid gap-3 md:grid-cols-3">{phases.slice(1).map(p=><Panel key={p}><TitleRow icon="bracket" title={p}/><div className="grid gap-2 p-3">{elimination.some(m=>m.phase===p)?elimination.filter(m=>m.phase===p).map(m=><div key={m.id} className="grid gap-1.5 border border-line bg-base p-3"><strong>{nameOf(m.home)} <span className="float-right text-acid">{m.score[0]}</span></strong><strong>{nameOf(m.away)} <span className="float-right text-acid">{m.score[1]}</span></strong><Btn onClick={()=>m.status==='next'?open('Agendar partida',m.id):toMatch(m.id)}>{m.status==='next'?'Agendar':'Ver partida'}</Btn></div>):<p className="text-muted">A definir</p>}</div></Panel>)}</div>}<Btn onClick={()=>advance(c)}>Avançar fase <Icon name="arrow" size={16}/></Btn></>
    }
    if(match)return <><PageHead title="Operação de partida" sub={`${match.phase} · ${match.court}`}/><Court key={match.id} m={match} update={updateMatch} club={club} name={compName(match.competition)} canEdit={!manager} back={()=>go('/partidas')}/></>
    if(path==='/partidas')return <><PageHead title="CourtScore" sub="Mesa de operação unificada, agenda e súmulas digitais."/><div className="grid gap-3 sm:grid-cols-2"><SportFilter value={sport} onChange={setSport}/><select aria-label="Status das partidas" className={field} value={matchStatus} onChange={e=>setMatchStatus(e.target.value)}><option value="">Todos os estados</option><option value="live">Ao vivo</option><option value="next">Agendadas</option><option value="done">Encerradas</option></select></div>{scoped.length?<List>{scoped.map(m=><RecordRow key={m.id} left={<Icon name={sportIcon(m.sport)} className="text-acid"/>} actions={<><Tag tone={m.status==='live'?'lime':'neutral'} dot={m.status==='live'}>{m.status==='live'?'Ao vivo':m.status==='next'?'Agendada':'Encerrada'}</Tag><Btn onClick={()=>toMatch(m.id)}>{manager?'Acompanhar':m.status==='done'?'Ver súmula':'Abrir mesa'}</Btn></>}><strong>{nameOf(m.home)} × {nameOf(m.away)}</strong><p className="text-muted">{m.sport} · {compName(m.competition)} · {dateLabel(m.day)} às {m.time}</p></RecordRow>)}</List>:empty}</>
    if(path==='/resultados'||bulletin||isPublic){
      const rows=scoped.filter(m=>m.status==='done'&&(!bulletin||bulletin.id===m.competition)), chosen=bulletin||visibleComps.find(c=>c.id===selected)||visibleComps[0]
      return <><PageHead title={bulletin?'Boletim oficial':isPublic?'Portal público':'Resultados'} sub={bulletin?`${bulletin.name} · ${bulletin.sport} · Boletim demonstrativo`:isPublic?'Resultados públicos de demonstração. Nenhum login é necessário para esta visualização.':'Placares encerrados, classificação e boletins por competição.'} action={<Btn kind="lime" disabled={!rows.length} onClick={()=>exportCsv(rows)}><Icon name="download"/>Exportar CSV</Btn>}/>
        <div className="grid gap-3 sm:grid-cols-2"><SportFilter value={sport} onChange={setSport}/><select aria-label="Filtrar fase" className={field} value={phase} onChange={e=>setPhase(e.target.value)}><option value="">Todas as fases</option>{phases.map(p=><option key={p}>{p}</option>)}</select></div>{resultsRows(rows,!isPublic)}
        {!isPublic&&chosen&&<>{!bulletin&&<div className="grid gap-2 sm:grid-cols-[1fr_auto]"><select aria-label="Competição do boletim" className={field} value={chosen.id} onChange={e=>setSelected(e.target.value)}>{visibleComps.map(c=><option value={c.id} key={c.id}>{c.name} · {c.sport}</option>)}</select><Btn onClick={()=>go(`/campeonatos/${chosen.id}/boletim`)}>Abrir boletim <Icon name="arrowUp" size={15}/></Btn></div>}{standings(tableRows(chosen).filter(m=>m.phase===phases[0]))}<Panel><TitleRow icon="bracket" title="Chaveamento"/><div className="grid gap-3 p-4 sm:grid-cols-3">{phases.slice(1).map(p=><div key={p} className="space-y-2 border border-line p-3"><strong>{p}</strong>{tableRows(chosen).some(m=>m.phase===p)?tableRows(chosen).filter(m=>m.phase===p).map(m=><p key={m.id}>{nameOf(m.home)} × {nameOf(m.away)} · {m.status==='next'?'Agendado':m.score.join(' : ')}</p>):<p className="text-muted">A definir</p>}</div>)}</div></Panel></>}</>
    }
    if(path==='/hospedagens'){
      const list=stays.filter(s=>search(`${s.delegation} ${s.location}`))
      return <><PageHead title="Hospedagem JIFS" sub="Distribuição de vagas por delegação ou equipe." action={<Btn kind="lime" onClick={()=>open('Nova hospedagem')}><Icon name="plus"/>Nova hospedagem</Btn>}/><input aria-label="Buscar hospedagem" placeholder="Buscar delegação, equipe ou local…" className={field} value={query} onChange={e=>setQuery(e.target.value)}/>{list.length?<List>{list.map(s=><RecordRow key={s.id} left={<Icon name="bed" className="text-acid"/>} actions={<><Tag>{s.beds} vagas</Tag><Btn onClick={()=>open('Editar hospedagem',s.id)}>Editar</Btn><Btn kind="danger" onClick={()=>open('Excluir hospedagem',s.id)}>Excluir</Btn></>}><strong>{s.delegation}</strong><p className="text-muted">{s.location} · {s.id}</p></RecordRow>)}</List>:empty}</>
    }
    if(path==='/administracao')return <><PageHead title="Administração" sub="Governança, financeiro e histórico das ações da sessão." action={adminTab!=='Auditoria'&&<Btn kind="lime" onClick={()=>open('Registro administrativo')}><Icon name="plus"/>Novo registro</Btn>}/>{tabs(Object.keys(admin),adminTab,setAdminTab)}<List>{admin[adminTab].map(([a,b],i)=><RecordRow key={i} left={<Icon name={adminTab==='Usuários'?'users':'file'} className="text-acid"/>} actions={<Tag>{b}</Tag>}><strong>{a}</strong></RecordRow>)}</List></>
    return <Empty detail="Esta rota ou registro não existe nesta demonstração." action={<Btn onClick={()=>go('/')}>Voltar à visão geral</Btn>}/>
  }
  const sideLink=([label,key,ic]:string[])=>{
    const current=key==='/'?path==='/':path.startsWith(key)||(key==='/resultados'&&route[0]==='campeonatos')
    return <a key={key} href={`#${key}`} aria-current={current?'page':undefined} onClick={()=>setDrawer(false)} className={`relative flex min-h-11 items-center gap-3 rounded-[3px] px-3 font-medium ${current?'bg-[#222e16] text-acid before:absolute before:inset-y-1 before:left-0 before:w-0.5 before:bg-acid':'text-muted hover:bg-panel hover:text-ink'}`}><Icon name={ic} size={17}/><span className="flex-1">{label}</span>{key==='/partidas'&&live.length>0&&<i className="size-1.5 rounded-full bg-acid"/>}{key==='/portal'&&<Icon name="arrowUp" size={14}/>}</a>
  }
  if(session!=='ready'&&!isPublic||path==='/login')return <main className="grid min-h-dvh place-items-center p-5">
    <Panel className="w-full max-w-md"><div className="relative isolate overflow-hidden border-b border-line p-6"><HeroArt/><div className="relative"><Brand/><h1 className="mt-5 font-display text-5xl font-bold uppercase">Entrar no Zenith</h1></div></div><form className="grid gap-4 p-6" onSubmit={e=>{e.preventDefault();setSession('ready');setScenario('normal');if(path==='/login')go('/');setToast('Sessão de demonstração iniciada.')}}>
      {session==='expired'&&<p role="alert" className="border border-[#5c4629] bg-[#292015] p-3 text-alert"><strong>Sessão expirada.</strong> Entre novamente para continuar.</p>}
      <p className="text-muted">Acesso simulado. Selecione um perfil para testar as permissões. Nenhuma credencial real é necessária.</p>
      <Label name="Perfil da sessão"><select className={field} value={role} onChange={e=>setRole(e.target.value as Role)}>{roles.map(r=><option key={r}>{r}</option>)}</select></Label>
      <Btn type="submit" kind="lime">Entrar na demonstração <Icon name="arrow"/></Btn><Btn type="button" onClick={()=>go('/portal')}>Ver portal público <Icon name="arrowUp"/></Btn>
    </form></Panel>
  </main>
  return <div className="min-h-dvh">
    <a href="#conteudo" onClick={e=>{e.preventDefault();document.getElementById('conteudo')?.focus()}} className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:bg-acid focus:p-3 focus:text-base">Pular para o conteúdo</a>
    {!isPublic&&<>{drawer&&<button aria-label="Fechar navegação" className="fixed inset-0 z-30 bg-black/70 lg:hidden" onClick={()=>setDrawer(false)}/>}
    <aside id="zenith-nav" className={`fixed inset-y-0 left-0 z-40 w-[228px] flex-col border-r border-line bg-rail lg:flex ${drawer?'flex':'hidden'}`}>
      <div className="flex h-[68px] shrink-0 items-center border-b border-line px-5"><a className="inline-flex min-h-11 items-center" href="#/" aria-label="Zenith Sports OS — início"><Brand/></a><Btn kind="ghost" className="-mr-3 ml-auto px-2 lg:hidden" onClick={()=>setDrawer(false)} aria-label="Fechar navegação"><Icon name="x"/></Btn></div>
      <div className="flex min-h-0 grow flex-col overflow-y-auto px-3 pt-5">
        <div className="mb-5 flex items-center gap-2.5 rounded-[4px] border border-line bg-panel px-2.5 py-2.5"><span className="grid size-8 shrink-0 place-items-center rounded-[3px] bg-[#27331a] text-acid"><Icon name="trophy" size={17}/></span><span className="min-w-0"><strong className="block truncate leading-tight">{manager?'Aurora FC':'Workspace Zenith'}</strong><span className="text-xs font-mono text-muted">ESPAÇO DEMO</span></span></div>
        <nav aria-label="Navegação do painel" className="space-y-1"><p className="px-3 pb-1 font-mono text-xs tracking-[.13em] text-muted">OPERAÇÃO</p>{nav.filter(([,key])=>!manager||key!=='/tabelas').map(sideLink)}<div className="mt-4 space-y-1 border-t border-line pt-4"><p className="px-3 pb-1 font-mono text-xs tracking-[.13em] text-muted">ECOSSISTEMA</p>{secondary.filter(([,key])=>(key!=='/hospedagens'||hasJifs)&&(key!=='/administracao'||isAdmin)).map(sideLink)}</div></nav>
        <div className="mt-auto pt-4"><details className="mb-3 border-t border-line"><summary className="flex min-h-11 list-none items-center gap-2 px-2 text-muted"><Icon name="settings" size={15}/>Apps externos <Icon name="down" size={14} className="ml-auto"/></summary><p className="px-2 pb-3 text-muted">App Offline, Smartwatch e Switcher de Câmeras são produtos separados deste painel.</p></details><div className="mb-4 flex items-center justify-between gap-2 rounded-[3px] border border-line bg-inset px-2.5 py-2"><span className="flex items-center gap-2 text-muted"><i className="size-1.5 rounded-full bg-acid"/>Modo demonstração</span><span className="font-mono text-xs text-acid">DEMO</span></div></div>
      </div>
    </aside></>}
    <div className={isPublic?'':'lg:ml-[228px]'}>
      <header className="relative z-20 flex min-h-[68px] items-center justify-between gap-2 border-b border-line bg-rail px-3 sm:px-6 xl:px-8">
        {isPublic?<a href="#/" aria-label="Voltar ao painel" className="inline-flex min-h-11 items-center"><Brand/></a>:<div className="flex min-w-0 items-center gap-2 sm:gap-3"><Btn kind="ghost" className="px-2 lg:hidden" aria-label="Abrir navegação" aria-expanded={drawer} aria-controls="zenith-nav" onClick={()=>setDrawer(true)}><Icon name="menu"/></Btn><span className="hidden text-muted sm:inline">Workspace</span><Icon name="chevron" size={13} className="hidden text-muted sm:block"/><span className="truncate font-semibold">{title}</span></div>}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
          <div className="hidden items-center gap-2 font-mono text-xs uppercase tracking-wide text-muted xl:flex"><Icon name="calendar" size={15}/>{new Date().toLocaleDateString('pt-BR',{day:'2-digit',month:'short',year:'numeric'})}</div>
          {isPublic?<Btn onClick={()=>go(session==='ready'?'/':'/login')}>Painel <Icon name="arrowUp" size={15}/></Btn>:<>
          <div className="relative"><Btn kind="ghost" aria-label="Notificações" aria-expanded={notice} className="relative px-3" onClick={()=>{setNotice(!notice);setMenu(false)}}><Icon name="bell"/>{pending.length>0&&<i className="absolute top-2.5 right-2.5 size-1.5 rounded-full bg-acid"/>}</Btn>{notice&&<div className="absolute right-0 z-30 mt-2 w-60 rounded border border-line bg-panel p-3"><p className="mb-2 font-bold">Notificações</p><p className="mb-2 text-muted">{pending.length?`${pending.length} inscrição(ões) pendente(s).`:'Nenhuma pendência.'}</p><Btn onClick={()=>{setNotice(false);go('/inscricoes')}}>Ver inscrições</Btn></div>}</div>
          <div className="relative border-l border-line pl-1.5 sm:pl-2"><button onClick={()=>{setMenu(!menu);setNotice(false)}} aria-label={`Sessão: ${role}`} aria-expanded={menu} className="flex min-h-11 items-center gap-2 rounded-[3px] px-1.5 hover:bg-panel"><span className="grid size-8 place-items-center rounded-[3px] border border-[#475b34] bg-[#26331d] font-mono font-semibold text-acid">{profiles[role][1]}</span><span className="hidden text-left sm:block"><strong className="block leading-tight">{profiles[role][0]}</strong><span className="leading-tight text-muted">{role}</span></span><Icon name="down" size={15} className="text-muted"/></button>
          {menu&&<div className="absolute right-0 z-30 mt-2 grid w-64 gap-2 rounded border border-line bg-panel p-3"><Label name="Simular perfil"><select className={field} value={role} onChange={e=>{setRole(e.target.value as Role);setClubTab('Elenco');setPreview(null);setDraft(null);setScenario('normal');setMenu(false)}}>{roles.map(r=><option key={r}>{r}</option>)}</select></Label><Label name="Simular estado da tela"><select className={field} value={scenario} onChange={e=>{setScenario(e.target.value as Scenario);setMenu(false)}}><option value="normal">Dados disponíveis</option><option value="loading">Carregando</option><option value="empty">Vazio</option><option value="denied">Sem permissão</option><option value="error">Erro de operação</option></select></Label>{manager&&<Btn onClick={()=>go('/clubes/vertice')}>Testar rota de outro clube</Btn>}<Btn onClick={()=>{setSession('expired');setMenu(false)}}>Simular sessão expirada</Btn><Btn kind="ghost" onClick={()=>{setSession('out');setMenu(false);go('/login')}}>Sair da demonstração</Btn><Btn kind="ghost" onClick={()=>setMenu(false)}>Fechar</Btn></div>}</div>
          </>}
        </div>
      </header>
      <main tabIndex={-1} id="conteudo" className="mx-auto flex max-w-[1600px] flex-col gap-4 px-3 pt-6 pb-8 outline-none sm:gap-5 sm:px-6 xl:px-8">{workspace()}<footer className="mt-1 flex flex-wrap justify-between gap-2 border-t border-line pt-4 text-muted"><span>ZENITH SPORTS OS</span><span>Dados de demonstração · sem sincronização com API</span></footer></main>
    </div>
    {editor()}
    {toast&&<div role="status" className="fixed right-4 bottom-4 z-50 flex max-w-[calc(100%-2rem)] items-center gap-2 rounded border border-[#526c35] bg-[#1b2617] px-4 py-3 text-ink"><Icon name="check" className="text-acid"/>{toast}<Btn kind="ghost" className="px-2" onClick={()=>setToast('')} aria-label="Dispensar mensagem"><Icon name="x" size={15}/></Btn></div>}
  </div>
}

export default App
