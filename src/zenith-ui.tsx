import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import type { Club } from './zenith-data'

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
  edit:'m4 16 12-12 4 4L8 20H4z M13 7l4 4', image:'M3 3h18v18H3z M3 17l6-6 4 4 3-3 5 5 M16 7h.01', clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z M12 6v6l4 2', play:'M7 4v16l13-8z', pause:'M7 4h3v16H7z M14 4h3v16h-3z', flag:'M5 21V4 M5 4h12l-2 4 2 4H5', list:'M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01', printer:'M6 9V3h12v6 M6 18H3v-8h18v8h-3 M6 14h12v7H6z', link:'M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1 M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1',
}
export function Icon({ name, size = 18, className = '' }: { name: string; size?: number; className?: string }) {
  return <svg aria-hidden="true" className={`shrink-0 ${className}`} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={icons[name] || icons.grid} /></svg>
}
export function Mark({className=''}:{className?:string}) {
  return <svg aria-hidden="true" className={className} viewBox="205 100 980 925" fill="currentColor"><path d="M206 599C206 326 424 102 694 102v111c-211 0-381 170-381 386Zm488-386c189 0 344 145 369 330h-98c-22-128-135-223-271-223Zm488 327c17 257-201 483-488 483V918c224 0 393-169 381-378ZM694 919c-198 0-357-142-374-320h100c17 127 130 224 274 222Z M500 396h319L708 503H400Zm138 235h323L851 735H529Z"/></svg>
}
export function Brand({compact=false,className=''}:{compact?:boolean;className?:string}) {
  return <span className={`flex items-center gap-2.5 ${className}`} aria-label="Zenith Sports OS"><Mark className="w-8 shrink-0 text-acid"/>{!compact&&<span className="grid w-[112px] gap-[5px]"><svg aria-hidden="true" viewBox="254 207 1534 224" fill="currentColor"><path d="M373 229h238L414 383h142l-61 47H254l192-154H311zm284 0h192l-14 45H684l-9 30h106l-14 44H663l-11 35h151l-14 47H557l48-162q12-39 52-39zm213 0h68q13 0 24 16l73 99 35-115h78l-58 201h-70q-10 0-19-10l-77-105-33 115h-80zm302 0h79l-58 201h-79zm102 0h213l-31 45h-57l-44 156h-81l44-156h-57zm230 0h80l-20 72h110l20-67 94-27-66 223h-85l23-81h-110l-23 81h-81z"/></svg><span aria-hidden="true" className="text-center font-mono text-[8.5px] leading-none tracking-[.42em] text-acid">SPORTS OS</span></span>}</span>
}

export const field = 'min-h-10 w-full rounded-[2px] border border-line2 bg-base px-3 text-ink placeholder:text-dim hover:border-muted disabled:opacity-60'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'normal' | 'lime' | 'ghost' | 'danger' | 'outline'; size?: 'sm' | 'md' | 'lg' }
export function Btn({ children, kind = 'normal', size = 'md', className = '', ...props }: BtnProps) {
  const tone = {
    normal: 'border border-line2 bg-panel text-ink hover:border-muted',
    lime: 'border border-acid bg-acid text-base hover:bg-[#c9fb62]',
    ghost: 'border border-transparent text-muted hover:bg-panel hover:text-ink',
    danger: 'border border-[#5a2c25] bg-[#1d1210] text-danger hover:border-danger',
    outline: 'border border-[#4f6a1f] bg-[#141c0c] text-acid hover:border-acid',
  }[kind]
  const dim = { sm: 'min-h-8 gap-1.5 px-2.5 text-[13px]', md: 'min-h-10 gap-2 px-3.5 text-sm', lg: 'min-h-14 gap-2 px-4 text-base' }[size]
  return <button {...props} className={`inline-flex items-center justify-center rounded-[2px] font-semibold whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-40 ${tone} ${dim} ${className}`}>{children}</button>
}

export function Tag({ children, tone = 'neutral', dot = false }: { children: ReactNode; tone?: 'lime' | 'neutral' | 'warn' | 'danger' | 'solid'; dot?: boolean }) {
  const t = { lime: 'border-[#3f5419] text-acid', neutral: 'border-line2 text-muted', warn: 'border-[#5b4718] text-alert', danger: 'border-[#5a2c25] text-danger', solid: 'border-acid bg-acid text-base' }[tone]
  return <span className={`inline-flex w-fit items-center gap-1.5 rounded-[2px] border px-1.5 py-[3px] font-mono text-[11px] leading-none font-medium tracking-[.06em] whitespace-nowrap uppercase ${t}`}>{dot && <i className={`size-1.5 rounded-full bg-current ${tone === 'lime' ? 'animate-pulse' : ''}`} />}{children}</span>
}

export function Panel({ title, action, children, className = '', bodyClass = '' }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; bodyClass?: string }) {
  return <section className={`min-w-0 rounded-[3px] border border-line bg-panel ${className}`}>
    {title && <div className="flex min-h-11 flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-1.5"><h2 className="font-display text-[15px] font-bold tracking-[.05em] uppercase">{title}</h2>{action}</div>}
    <div className={bodyClass}>{children}</div>
  </section>
}

export function PageTitle({ title, context, sub, action }: { title: string; context?: string; sub?: ReactNode; action?: ReactNode }) {
  return <div className="flex flex-wrap items-end justify-between gap-3">
    <div className="min-w-0"><h1 className="font-display text-[28px] leading-none font-bold tracking-[.02em] uppercase sm:text-[32px]">{title}{context && <><span className="px-2 text-dim">//</span><span className="text-acid">{context}</span></>}</h1>{sub && <p className="mt-2 text-muted">{sub}</p>}</div>
    {action && <div className="flex flex-wrap gap-2">{action}</div>}
  </div>
}

export function Crest({ club }: { club?: Club }) {
  return <span aria-hidden="true" className="inline-flex h-7 w-11 shrink-0 items-center justify-center border border-line2 bg-base font-mono text-[11px] font-semibold tracking-wide" style={{ boxShadow: `inset 3px 0 0 ${club?.color || '#5f6a62'}` }}>{club?.code || '—'}</span>
}

export function Digit({ children, big = false }: { children: ReactNode; big?: boolean }) {
  return <span className={`inline-grid place-items-center border border-line2 bg-base font-display font-bold tabular-nums ${big ? 'h-16 min-w-16 px-2 text-[46px]' : 'h-12 min-w-12 px-1.5 text-[34px]'} leading-none`}>{children}</span>
}

export function Table({ head, children, min = 640, label }: { head: (string | [string, string])[]; children: ReactNode; min?: number; label: string }) {
  return <div className="overflow-x-auto"><table aria-label={label} className="w-full text-left" style={{ minWidth: min }}>
    <thead><tr className="border-b border-line">{head.map(h => { const [text, cls] = Array.isArray(h) ? h : [h, '']; return <th key={text} scope="col" className={`px-3 py-2.5 font-mono text-[11px] font-medium tracking-[.08em] text-muted uppercase first:pl-4 last:pr-4 ${cls}`}>{text}</th> })}</tr></thead>
    <tbody className="divide-y divide-line [&_td]:px-3 [&_td]:py-2.5 [&_td:first-child]:pl-4 [&_td:last-child]:pr-4 [&_th]:px-3">{children}</tbody>
  </table></div>
}

export function Skeleton() {
  return <div className="grid gap-4" aria-busy="true"><span role="status" className="sr-only">Carregando</span>
    <div className="h-8 w-72 animate-pulse bg-panel" />
    <div className="grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">{[1, 2, 3, 4].map(i => <div key={i} className="h-24 animate-pulse bg-panel" />)}</div>
    <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">{[1, 2].map(i => <div key={i} className="grid gap-px border border-line bg-line">{[1, 2, 3, 4].map(j => <div key={j} className="h-12 animate-pulse bg-panel" />)}</div>)}</div>
  </div>
}

export function Empty({ type = 'empty', action, detail, title }: { type?: 'empty' | 'error' | 'denied'; action?: ReactNode; detail?: string; title?: string }) {
  const text = { empty: ['Nada por aqui', 'Nenhum registro corresponde aos filtros ou à modalidade ativa.', 'list'], error: ['Erro de operação', 'A API retornou 503 ao carregar este módulo. Nenhum dado foi alterado.', 'alert'], denied: ['Acesso negado', 'Seu perfil não tem permissão para este recurso (HTTP 403).', 'lock'] }[type]
  return <section className={`flex flex-wrap items-start gap-4 rounded-[3px] border p-5 ${type === 'error' ? 'border-[#5a2c25] bg-[#170f0d]' : type === 'denied' ? 'border-[#5b4718] bg-[#16130b]' : 'border-dashed border-line2'}`}>
    <Icon name={text[2]} size={22} className={type === 'error' ? 'text-danger' : type === 'denied' ? 'text-alert' : 'text-dim'} />
    <div className="min-w-0 flex-1"><h2 className="font-display text-xl font-bold uppercase">{title || text[0]}</h2><p className="mt-1 text-muted">{detail || text[1]}</p>{action && <div className="mt-3 flex flex-wrap gap-2">{action}</div>}</div>
  </section>
}

export function Modal({ title, onClose, children, wide = false }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const node = ref.current; node?.showModal(); return () => node?.close() }, [])
  return <dialog ref={ref} aria-label={title} onCancel={e => { e.preventDefault(); onClose() }} className={`m-auto max-h-[92dvh] overflow-y-auto rounded-[3px] border border-line2 bg-panel p-0 text-ink backdrop:bg-black/80 ${wide ? 'w-[min(94vw,760px)]' : 'w-[min(94vw,560px)]'}`}>
    <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-panel py-1 pr-2 pl-5"><h2 className="font-display text-xl font-bold tracking-wide uppercase">{title}</h2><Btn kind="ghost" aria-label="Fechar" onClick={onClose}><Icon name="x" /></Btn></div>
    <div className="p-5">{children}</div>
  </dialog>
}

export function Label({ name, children, hint }: { name: string; children: ReactNode; hint?: string }) {
  return <label className="grid gap-1.5"><span className="font-mono text-[11px] tracking-[.08em] text-muted uppercase">{name}</span>{children}{hint && <span className="text-[13px] text-dim">{hint}</span>}</label>
}
