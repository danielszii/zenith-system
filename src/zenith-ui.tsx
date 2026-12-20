import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { clock, dateLabel, dates, type Club, type Match, type Sport } from './zenith-data'

const icons: Record<string,string> = {
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z', trophy:'M7 3h10v7a5 5 0 0 1-10 0z M7 5H3v2a4 4 0 0 0 4 4 M17 5h4v2a4 4 0 0 1-4 4 M12 15v5 M8 21h8',
  shield:'M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11z', users:'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M16 4a4 4 0 0 1 0 8 M22 21v-2a4 4 0 0 0-3-4 M13 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0z',
  calendar:'M3 6h18v15H3z M3 10h18 M7 3v5 M17 3v5 M8 15h2 M14 15h2', activity:'M2 12h5l3-8 4 16 3-8h5', file:'M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6 M9 16h6', bracket:'M3 4h5v6H3 M3 14h5v6H3 M8 7h5v10H8 M13 12h8',
  globe:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M2 12h20 M12 2c5 5 5 15 0 20-5-5-5-15 0-20z', arrowUp:'M7 17 17 7 M7 7h10v10', arrow:'M4 12h15 M13 6l6 6-6 6', chevron:'m9 18 6-6-6-6', down:'m6 9 6 6 6-6', plus:'M12 5v14 M5 12h14', bell:'M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9 M10 21h4',
  settings:'M4 7h16 M4 17h16 M9 4v6 M15 14v6', bed:'M3 18V7 M3 15h18v3 M6 15v-5h6v5 M12 11h7a2 2 0 0 1 2 2v2', menu:'M3 6h18 M3 12h18 M3 18h18', x:'m6 6 12 12 M18 6 6 18', map:'M20 10c0 5-8 11-8 11s-8-6-8-11a8 8 0 0 1 16 0z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  search:'M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0z m-2 5 6 6', lock:'M5 10h14v11H5z M8 10V6a4 4 0 0 1 8 0v4 M12 14v3', download:'M12 3v12 m-4-4 4 4 4-4 M4 16v5h16v-5', check:'m5 12 4 4L19 6', alert:'M12 3 2 21h20z M12 9v5 M12 17h.01', radio:'M8 8a6 6 0 0 0 0 8 M16 8a6 6 0 0 1 0 8 M5 5a10 10 0 0 0 0 14 M19 5a10 10 0 0 1 0 14 M12 11v2',
  ball:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M12 8l4 3-2 5h-4l-2-5z M12 8V2 M16 11l6-2 M14 16l4 4 M10 16l-4 4 M8 11 2 9',
  volley:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M7 3c0 6 4 9 5 9m0 0c4 0 7-2 9-5m-9 5c0 4 0 7 3 9 M3 12c3 3 6 3 9 2',
  basket:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M5 5l14 14 M5 19 19 5 M2 12c6 0 10-4 10-10 M12 22c0-6 4-10 10-10',
  hand:'M8 12V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-2a1.5 1.5 0 0 1 3 0v6a7 7 0 0 1-12 5l-4-5a2 2 0 0 1 3-2l1 1',
  edit:'m4 16 12-12 4 4L8 20H4z M13 7l4 4', image:'M3 3h18v18H3z M3 17l6-6 4 4 3-3 5 5 M16 7h.01', clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M12 6v6l4 2',
}
export function Icon({name,size=18,className=''}:{name:string;size?:number;className?:string}) {
  return <svg aria-hidden="true" className={`shrink-0 ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name]||icons.grid}/></svg>
}
export const sportIcon = (s: Sport) => ({Futsal:'ball',Futebol:'ball',Vôlei:'volley',Basquete:'basket',Handebol:'hand'})[s]
export function Mark({className=''}:{className?:string}) {
  return <svg aria-hidden="true" className={className} viewBox="205 100 980 925" fill="currentColor"><path d="M206 599C206 326 424 102 694 102v111c-211 0-381 170-381 386Zm488-386c189 0 344 145 369 330h-98c-22-128-135-223-271-223Zm488 327c17 257-201 483-488 483V918c224 0 393-169 381-378ZM694 919c-198 0-357-142-374-320h100c17 127 130 224 274 222Z M500 396h319L708 503H400Zm138 235h323L851 735H529Z"/></svg>
}
export function Brand() {
  return <span className="flex w-[158px] items-center gap-2" aria-label="Zenith Sports OS"><Mark className="w-9 shrink-0 text-acid"/><span className="grid flex-1 gap-1"><svg aria-hidden="true" viewBox="254 207 1534 224" fill="currentColor"><path d="M373 229h238L414 383h142l-61 47H254l192-154H311zm284 0h192l-14 45H684l-9 30h106l-14 44H663l-11 35h151l-14 47H557l48-162q12-39 52-39zm213 0h68q13 0 24 16l73 99 35-115h78l-58 201h-70q-10 0-19-10l-77-105-33 115h-80zm302 0h79l-58 201h-79zm102 0h213l-31 45h-57l-44 156h-81l44-156h-57zm230 0h80l-20 72h110l20-67 94-27-66 223h-85l23-81h-110l-23 81h-81z"/></svg><span aria-hidden="true" className="text-center font-mono text-[12px] leading-none tracking-[.12em] text-acid">SPORTS OS</span></span></span>
}
export const field = 'min-h-11 w-full rounded-[3px] border border-line bg-base px-3 text-ink placeholder:text-muted'
export function Btn({children,kind='normal',className='',...props}:ButtonHTMLAttributes<HTMLButtonElement>&{kind?:'normal'|'lime'|'ghost'|'danger'}) {
  return <button {...props} className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-[3px] px-3.5 text-sm font-bold disabled:cursor-not-allowed disabled:opacity-50 ${kind==='lime'?'bg-acid text-base hover:bg-[#d0ff65]':kind==='ghost'?'text-muted hover:bg-line hover:text-ink':kind==='danger'?'border border-[#78534b] text-[#ffb7a8] hover:bg-[#301c17]':'border border-line bg-panel text-ink hover:border-muted'} ${className}`}>{children}</button>
}
export function Tag({children,tone='neutral',dot=false}:{children:ReactNode;tone?:'lime'|'neutral'|'warn';dot?:boolean}) {
  return <span className={`inline-flex w-fit items-center gap-1.5 rounded-[2px] border px-2 py-0.5 font-mono text-xs font-medium uppercase tracking-[.045em] ${tone==='lime'?'border-[#3c501d] bg-[#202c13] text-acid':tone==='warn'?'border-[#5c4629] bg-[#292015] text-alert':'border-line bg-inset text-muted'}`}>{dot&&<i className="size-1.5 rounded-full bg-current"/>}{children}</span>
}
export function Panel({children,className=''}:{children:ReactNode;className?:string}) {
  return <section className={`min-w-0 rounded-[5px] border border-line bg-panel ${className}`}>{children}</section>
}
export function TitleRow({icon,title,action,meta}:{icon:string;title:string;action?:ReactNode;meta?:ReactNode}) {
  return <div className="flex min-h-16 flex-wrap items-center justify-between gap-x-3 border-b border-line px-4 sm:px-5"><div className="flex items-center gap-2.5"><Icon name={icon} className="text-acid"/><h2 className="font-display text-[24px] leading-none font-bold tracking-wide uppercase">{title}</h2>{meta}</div>{action}</div>
}
export function Crest({club}:{club?:Club}) {
  const color=club?.color||'#a6afa7'
  return <span aria-hidden="true" className="relative inline-grid size-9 shrink-0 place-items-center" style={{color}}><svg viewBox="0 0 40 44" className="absolute h-9 w-9" fill="none"><path d="M20 2 35 8v13c0 10-9 17-15 21C14 38 5 31 5 21V8z" fill="currentColor" fillOpacity=".13" stroke="currentColor" strokeWidth="1.4"/><path d="M10 11l10-4 10 4M14 33l6 4 6-4" stroke="currentColor" opacity=".65"/></svg><span className="relative font-display text-base font-bold italic">{club?.initials||'?'}</span></span>
}
export function Empty({type='empty',action,detail}:{type?:'empty'|'error'|'denied';action?:ReactNode;detail?:string}) {
  const text={empty:['Nenhum registro encontrado','Altere os filtros ou adicione um registro para começar.'],error:['Erro de operação','Não foi possível concluir esta operação de demonstração.'],denied:['Acesso negado','Seu perfil de demonstração não tem permissão para acessar este recurso.']}[type]
  return <Panel className="grid justify-items-center gap-3 p-8 text-center"><Icon name={type==='denied'?'lock':type==='error'?'alert':'file'} size={28} className="text-acid"/><h2 className="font-display text-3xl font-bold uppercase">{text[0]}</h2><p className="text-muted">{detail||text[1]}</p>{action}</Panel>
}
export function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}) {
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{ const node=ref.current; node?.showModal(); return ()=>{node?.close()} },[])
  return <dialog ref={ref} aria-label={title} onCancel={e=>{e.preventDefault();onClose()}} className="m-auto max-h-[90dvh] w-[min(94vw,620px)] overflow-y-auto rounded-[5px] border border-line bg-panel p-0 text-ink backdrop:bg-black/75"><div className="flex items-center justify-between border-b border-line px-5 py-2"><h2 className="font-display text-3xl font-bold uppercase">{title}</h2><Btn kind="ghost" aria-label="Fechar" onClick={onClose}><Icon name="x"/></Btn></div><div className="p-5">{children}</div></dialog>
}
export function Label({name,children}:{name:string;children:ReactNode}) {
  return <label className="grid gap-2 font-semibold">{name}{children}</label>
}
export function HeroArt() {
  return <svg aria-hidden="true" className="absolute inset-y-0 right-0 h-full w-full md:w-[69%] max-md:opacity-35" viewBox="0 0 740 215" preserveAspectRatio="xMaxYMid slice">
    <defs><pattern id="technical-grid" width="27" height="27" patternUnits="userSpaceOnUse"><path d="M 27 0 H 0 V 27" fill="none" stroke="#353e29" strokeWidth=".7"/></pattern><linearGradient id="mesh-fade"><stop stopColor="#11160e" stopOpacity="0"/><stop offset="1" stopColor="#242e12" stopOpacity=".68"/></linearGradient><linearGradient id="orbit-stroke"><stop stopColor="#567b21" stopOpacity="0"/><stop offset=".64" stopColor="#a6e127"/><stop offset="1" stopColor="#c4ff35"/></linearGradient></defs>
    <path d="M0 0h740v215H0z" fill="url(#mesh-fade)"/><path d="M110 0h630v215H110z" fill="url(#technical-grid)" opacity=".65"/>
    <g fill="none" stroke="#8fa764" opacity=".42"><path d="M365 24h290v168H365z M510 24v168 M365 69h57v78h-57 M655 69h-57v78h57 M365 89h22v36h-22 M655 89h-22v36h22"/><circle cx="510" cy="108" r="29"/><path d="M414 87a23 23 0 0 1 0 42 M605 87a23 23 0 0 0 0 42"/><path strokeDasharray="2 5" d="M327 108h380 M510 6v202"/><path d="M351 24h28m-14-14v28 M641 192h28m-14-14v28"/></g>
    <g fill="none"><path d="M58 224C266 212 358 200 452 158S632 65 769-36" stroke="url(#orbit-stroke)" strokeWidth="15"/><path d="M39 210c216-11 309-27 399-67S609 49 757-43" stroke="#d1ff9b" strokeOpacity=".75" strokeWidth="1"/><path d="M145 231C355 214 458 191 557 136S691 52 775 8" stroke="#829947" strokeDasharray="3 5"/></g>
    {[[441,142],[571,72],[662,16]].map(([x,y])=><g key={x}><circle cx={x} cy={y} r="5" fill="#192016" stroke="#bcff30"/><circle cx={x} cy={y} r="1.6" fill="#bcff30"/><path d={`M${x} ${y-6}v-11h20`} stroke="#bcff30" strokeOpacity=".5" fill="none"/></g>)}
    <g fill="#b9c7a3" fontFamily="monospace" fontSize="11" letterSpacing="1"><text x="390" y="45">QUADRA / 01</text><text x="672" y="177">19.92 S</text></g>
  </svg>
}
export function LiveCard({m,club,competition,onClick}:{m:Match;club:(id:string)=>Club|undefined;competition:string;onClick:()=>void}) {
  return <button onClick={onClick} aria-label={`Abrir ${club(m.home)?.name} contra ${club(m.away)?.name}`} className="w-full rounded-[4px] border border-line bg-inset p-3.5 text-left hover:border-acid"><div className="mb-3 flex flex-wrap items-center justify-between gap-x-2 gap-y-1"><span className="flex items-center gap-1.5 font-mono text-xs uppercase tracking-wide text-muted"><Icon name={sportIcon(m.sport)} size={15}/>{m.sport} <span className="text-acid">/</span> {competition}</span><span className="font-mono text-xs text-acid">{m.sport==='Vôlei'?`${m.period}º SET`:`${clock(m.seconds)} · ${m.period}º ${m.sport==='Basquete'?'Q':'T'}`}</span></div><div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2"><div className="flex min-w-0 items-center gap-1.5"><Crest club={club(m.home)}/><span className="font-bold">{club(m.home)?.name}</span></div><span className="font-display text-[34px] leading-none font-bold tracking-wide tabular-nums">{m.score[0]} <i className="not-italic text-muted">:</i> {m.score[1]}</span><div className="flex min-w-0 items-center justify-end gap-1.5 text-right"><span className="font-bold">{club(m.away)?.name}</span><Crest club={club(m.away)}/></div></div></button>
}
export function ScheduleRow({m,club,onClick}:{m:Match;club:(id:string)=>Club|undefined;onClick:()=>void}) {
  return <button onClick={onClick} className="flex min-h-[72px] w-full items-center gap-3 border-b border-line px-4 py-2 text-left last:border-b-0 hover:bg-inset sm:px-5"><span className="grid w-13 shrink-0 gap-1 border-r border-line font-mono"><span className="text-xs uppercase text-muted">{m.day===dates()?'Hoje':m.day===dates(1)?'Amanhã':dateLabel(m.day)}</span><strong className="text-acid">{m.time}</strong></span><span className="min-w-0 flex-1"><strong className="block">{club(m.home)?.name} <span className="font-normal text-muted">×</span> {club(m.away)?.name}</strong><span className="mt-1 flex items-center gap-1.5 text-muted"><Icon name="map" size={14}/>{m.court}</span></span><Tag>{m.sport}</Tag><Icon name="chevron" size={15} className="max-sm:hidden text-muted"/></button>
}
