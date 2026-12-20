import { useEffect, useState } from 'react'
import { clock, type Club, type Match } from './zenith-data'
import { Btn, Crest, Icon, Label, Modal, Panel, Tag, TitleRow, field } from './zenith-ui'

export default function Court({m,update,club,name,canEdit,back}:{m:Match;update:(fn:(m:Match)=>Match)=>void;club:(id:string)=>Club|undefined;name:string;canEdit:boolean;back:()=>void}) {
  const [run,setRun]=useState(false),[dialog,setDialog]=useState(''),[note,setNote]=useState(''),[imageKind,setImageKind]=useState('Súmula')
  const [imageError,setImageError]=useState('')
  const volley=m.sport==='Vôlei', basket=m.sport==='Basquete', active=canEdit&&m.status==='live'
  useEffect(()=>{if(!run||!active)return;const timer=window.setInterval(()=>update(prev=>({...prev,seconds:prev.seconds+1})),1000);return()=>window.clearInterval(timer)},[run,active,update])
  const log=(prev:Match,text:string)=>[`${clock(prev.seconds)} · ${text}`,...prev.log]
  function score(side:number,value:number) {
    update(prev=>{ const key=volley?'points':'score'; const pair=[...prev[key]] as [number,number];pair[side]=Math.max(0,pair[side]+value)
      return {...prev,[key]:pair,log:log(prev,`${club(side?prev.away:prev.home)?.name}: ${value>0?'+':''}${value} ${volley||basket?'ponto(s)':'gol'}`)}
    })
  }
  const setTarget=m.period===5?15:25
  const setWinner=m.points[0]>=setTarget&&m.points[0]-m.points[1]>=2?0:m.points[1]>=setTarget&&m.points[1]-m.points[0]>=2?1:-1
  function finishSet() {
    if (setWinner===-1) return
    update(prev=>{
      const next=[...prev.score] as Match['score']
      next[setWinner]++
      return {...prev,score:next,sets:[...prev.sets,prev.points.join(' × ')],points:[0,0],period:Math.max(...next)>=3?prev.period:prev.period+1,log:log(prev,'Set concluído')}
    })
  }
  const periodLabel=volley?(m.period===5?'Tie-break':`${m.period}º set`):basket?`${m.period}º quarto`:`${m.period}º tempo`
  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3"><Btn onClick={back}><Icon name="arrow" className="rotate-180"/>Partidas</Btn><span className="font-mono text-muted">{m.id} / {name}</span></div>
    <Panel className="overflow-hidden"><TitleRow icon="activity" title="CourtScore" meta={<Tag tone={active?'lime':'neutral'} dot>{m.status==='live'?'Ao vivo':m.status==='done'?'Encerrada':'Agendada'}</Tag>}/>
      <div className="grid gap-5 p-4 sm:p-6">
        <div className="text-center"><Tag>{m.sport} / {periodLabel}</Tag>{!volley&&<div className="mt-1 font-display text-5xl font-bold text-acid tabular-nums">{clock(m.seconds)}</div>}{volley&&<p className="mt-2 text-muted">{m.sets.length ? `Sets: ${m.sets.join(' · ')}` : 'Parciais do set atual'} · alvo de {setTarget} pontos</p>}</div>
        <div className="grid grid-cols-2 gap-2 sm:gap-5">{[m.home,m.away].map((id,i)=><div key={`${id}-${i}`} className="grid min-w-0 justify-items-center gap-2 rounded-[4px] border border-line bg-base p-2 text-center sm:p-5"><Crest club={club(id)}/><h3 className="font-display text-2xl font-bold uppercase">{club(id)?.name||'A definir'}</h3><strong className="font-display text-6xl leading-none text-acid tabular-nums">{volley?m.points[i]:m.score[i]}</strong>{volley&&<p className="text-muted">{m.score[i]} set(s) vencido(s)</p>}
        {active&&(!volley||Math.max(...m.score)<3)&&<><div className="flex flex-wrap justify-center gap-1.5">{(basket?[1,2,3,-1]:[1,-1]).map(val=><Btn kind={val>0?'lime':'normal'} key={val} aria-label={`${club(id)?.name}: ${val>0?'+':''}${val}`} onClick={()=>score(i,val)}>{val>0?'+':''}{val}</Btn>)}</div>{!volley&&!basket&&<div className="flex flex-wrap justify-center gap-1">{['Falta','Amarelo','Vermelho',...(m.sport==='Handebol'?['2 min']:[])].map(text=><Btn key={text} onClick={()=>update(prev=>({...prev,log:log(prev,`${club(id)?.name}: ${text}`)}))}>{text}</Btn>)}</div>}</>}</div>)}</div>
        {canEdit&&<div className="flex flex-wrap items-center justify-center gap-2">
          {m.status==='next'&&<Btn kind="lime" onClick={()=>{update(prev=>({...prev,status:'live',log:log(prev,'Partida iniciada')}));setRun(!volley)}}>Iniciar partida</Btn>}
          {active&&<>{!volley&&<><Btn onClick={()=>setRun(!run)}>{run?'Pausar relógio':'Rodar relógio'}</Btn><Btn disabled={m.period>=(basket?4:2)} onClick={()=>update(prev=>({...prev,period:prev.period+1,seconds:0,log:log(prev,'Novo período')}))}>Próximo período</Btn></>}
          {volley&&<Btn disabled={setWinner<0||Math.max(...m.score)>=3} onClick={finishSet}>Concluir set</Btn>}
          <Btn onClick={()=>setDialog('Observação')}>Adicionar observação</Btn><Btn kind="danger" onClick={()=>setDialog('Encerrar partida')}>Encerrar partida</Btn></>}
          {m.status==='done'&&<Btn onClick={()=>setDialog('Retificar resultado')}><Icon name="edit"/>Retificar resultado</Btn>}
        </div>}
      </div>
    </Panel>
    <Panel><TitleRow icon="file" title="Eventos e súmula"/><div className="grid gap-2 p-5">{m.log.length?m.log.map((item,i)=><p className="border-b border-line pb-2 last:border-0" key={i}>{item}</p>):<p className="text-muted">Nenhum evento adicional registrado.</p>}</div></Panel>
    {m.status==='done'&&<Panel><TitleRow icon="image" title="Galeria pós-jogo"/><div className="space-y-3 p-5"><p className="text-muted">Fotos da súmula e da partida não alteram o resultado. Anexos são mantidos apenas nesta demonstração.</p>{canEdit&&<div className="grid gap-3 sm:grid-cols-2"><Label name="Categoria da foto"><select value={imageKind} onChange={e=>setImageKind(e.target.value)} className={field}><option>Súmula</option><option>Partida</option></select></Label><Label name="Adicionar fotos"><input type="file" accept="image/*" multiple className={`${field} py-2`} onChange={e=>{const files=Array.from(e.target.files||[]);setImageError(files.some(f=>!f.type.startsWith('image/'))?'Foram ignorados arquivos que não são imagens.':'');const photos=files.filter(f=>f.type.startsWith('image/')).map(f=>({url:URL.createObjectURL(f),label:f.name,kind:imageKind}));update(prev=>({...prev,photos:[...prev.photos,...photos]}));e.target.value=''}}/></Label></div>}{imageError&&<p role="alert" className="text-alert">{imageError}</p>}
    {m.photos.length?<div className="grid gap-3 sm:grid-cols-3">{m.photos.map(p=><figure key={p.url}><a href={p.url} target="_blank" rel="noreferrer"><img src={p.url} alt={`${p.kind} — ${p.label}`} className="h-36 w-full rounded object-cover" onError={e=>{e.currentTarget.hidden=true;e.currentTarget.nextElementSibling?.removeAttribute('hidden')}}/><span hidden className="min-h-11 text-alert">Imagem indisponível · abrir arquivo</span></a><figcaption className="break-all text-muted">{p.kind} · {p.label}</figcaption></figure>)}</div>:<p className="text-muted">Ainda não há fotos.</p>}</div></Panel>}
    {dialog&&<Modal title={dialog} onClose={()=>setDialog('')}>
      <form className="grid gap-4" onSubmit={e=>{e.preventDefault();const data=new FormData(e.currentTarget)
        if(dialog==='Encerrar partida'){setRun(false);update(prev=>({...prev,status:'done',log:log(prev,'Partida encerrada')}))}
        if(dialog==='Observação'){update(prev=>({...prev,log:log(prev,String(data.get('reason')).trim())}));setNote('')}
        if(dialog==='Retificar resultado'){const pair:[number,number]=[Number(data.get('home')),Number(data.get('away'))];update(prev=>({...prev,score:pair,log:log(prev,`Retificação de ${prev.score.join(' × ')} para ${pair.join(' × ')}: ${data.get('reason')}`)}))}
        setDialog('')
      }}>
        {dialog==='Encerrar partida'?<p>O resultado {m.score.join(' × ')} será exibido nos resultados e no boletim. Depois do encerramento, alterações exigem retificação.</p>:<>
          {dialog==='Retificar resultado'&&<div className="grid grid-cols-2 gap-3">{[m.home,m.away].map((id,i)=><Label key={i} name={club(id)?.name||'Equipe'}><input className={field} type="number" name={i?'away':'home'} min="0" max={volley?3:999} defaultValue={m.score[i]} required/></Label>)}</div>}
          <Label name={dialog==='Observação'?'Observação':'Motivo da retificação'}><textarea required minLength={3} name="reason" defaultValue={dialog==='Observação'?note:''} onChange={e=>{if(dialog==='Observação')setNote(e.target.value);e.target.setCustomValidity(e.target.value.trim().length<3?'Informe pelo menos três caracteres.':'')}} className={`${field} py-2`} rows={3}/></Label>
        </>}<div className="flex justify-end gap-2"><Btn type="button" onClick={()=>setDialog('')}>Cancelar</Btn><Btn kind={dialog==='Encerrar partida'?'danger':'lime'} type="submit">Confirmar</Btn></div></form>
    </Modal>}
  </div>
}
