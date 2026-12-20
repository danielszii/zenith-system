import { useState } from 'react'
import { newPassword, formatOf, type Competition } from './zenith-data'
import { Btn, Icon, Label, Modal, PageTitle, Panel, Tag, field } from './zenith-ui'

export type Championship = {
  name: string
  rules: string
  contact: string
  email: string
  password: string
}

type Props = {
  events: Championship[]
  competitions: Competition[]
  save: (event: Championship) => void
  configure: (name: string, id?: string) => void
}

export default function Championships({ events, competitions, save, configure }: Props) {
  const [editing, setEditing] = useState<string | null>(null)
  const [access, setAccess] = useState('')
  const [error, setError] = useState('')
  const draft = events.find(event => event.name === editing)
  const account = events.find(event => event.name === access)
  const edit = (name = '') => { setEditing(name); setError('') }

  return <>
    <PageTitle title="Campeonatos" context="Zenith" sub="Cadastre o campeonato, configure cada modalidade e libere o acesso do responsável." action={<Btn kind="lime" onClick={() => edit()}><Icon name="plus" size={16} />Novo campeonato</Btn>} />
    {events.map(event => {
      const list = competitions.filter(c => c.championship === event.name)
      const ready = !!(list.length && event.rules && event.email && event.contact)
      return <Panel key={event.name} title={event.name} action={<Tag tone={event.password ? 'lime' : 'neutral'}>{event.password ? 'Acesso ativo' : ready ? 'Pronto para liberar' : 'Em configuração'}</Tag>}>
        <div className="grid gap-4 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0 break-words"><strong>{event.contact || 'Responsável pendente'}</strong><p className="text-sm text-muted">{event.email || 'Informe o responsável e o regulamento geral.'}</p></div>
            <Btn size="sm" onClick={() => edit(event.name)}>Dados e regulamento</Btn>
          </div>
          <div className="divide-y divide-line border-y border-line">
            {list.map(c => <div key={c.id} className="flex flex-wrap items-center gap-3 py-3">
              <Tag>{c.sport}</Tag><span className="flex-1 font-semibold">{c.name}</span>
              <span className="text-sm text-muted">{formatOf(c.sport, c.settings)}</span>
              <Btn size="sm" onClick={() => configure(event.name, c.id)}>Configurar</Btn>
            </div>)}
            {!list.length && <p className="py-3 text-muted">Adicione a primeira modalidade antes de liberar o acesso.</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            <Btn onClick={() => configure(event.name)}><Icon name="plus" size={16} />Adicionar modalidade</Btn>
            <Btn kind={ready ? 'lime' : 'normal'} disabled={!ready} onClick={() => {
              if (!event.password) save({ ...event, password: newPassword() })
              setAccess(event.name)
            }}>{event.password ? 'Ver acesso do organizador' : 'Liberar acesso'}</Btn>
          </div>
        </div>
      </Panel>
    })}
    {editing !== null && <Modal title={draft ? 'Dados e regulamento' : 'Novo campeonato'} onClose={() => setEditing(null)}>
      <form className="grid gap-4" onSubmit={e => {
        e.preventDefault()
        const data = new FormData(e.currentTarget)
        const get = (key: string) => String(data.get(key) || '').trim()
        const name = get('name'), rules = get('rules'), contact = get('contact'), email = get('email').toLowerCase()
        if (!name || !rules || !contact || !email) return setError('Preencha todos os campos.')
        if (!draft && events.some(x => x.name.toLowerCase() === name.toLowerCase())) return setError('Já existe um campeonato com esse nome.')
        if (events.some(x => x.name !== name && x.email === email)) return setError('Este e-mail já está vinculado a outro campeonato.')
        save({ name, rules, contact, email, password: draft?.email === email ? draft.password : '' })
        setEditing(null)
      }}>
        <Label name="Campeonato"><input name="name" className={field} required readOnly={!!draft} defaultValue={draft?.name} placeholder="JIFS Regional 2026" /></Label>
        <Label name="Responsável"><input name="contact" className={field} required defaultValue={draft?.contact} /></Label>
        <Label name="E-mail do organizador" hint={draft?.password ? 'Alterar o e-mail revoga o acesso atual.' : 'Este e-mail será o login do campeonato.'}><input type="email" name="email" className={field} required defaultValue={draft?.email} /></Label>
        <Label name="Regulamento geral e regras especiais"><textarea name="rules" className={field + ' py-2'} rows={5} required defaultValue={draft?.rules} /></Label>
        {error && <p role="alert" className="text-danger">{error}</p>}
        <Btn kind="lime" type="submit">Salvar campeonato</Btn>
      </form>
    </Modal>}
    {account && <Modal title="Acesso do organizador" onClose={() => setAccess('')}>
      <div className="grid gap-4">
        <h3 className="font-display text-xl font-bold">{account.name}</h3>
        <Label name="E-mail"><input className={field} readOnly value={account.email} /></Label>
        <Label name="Senha"><input className={field} readOnly value={account.password} /></Label>
        <p className="text-sm text-muted">Acesso local de demonstração. Teste em outra aba deste navegador.</p>
        <a href="#/organizador" target="_blank" rel="noopener" className="text-acid">Abrir login do organizador ↗</a>
        <div className="flex flex-wrap gap-2">
          <Btn onClick={() => save({ ...account, password: newPassword() })}>Gerar nova senha</Btn>
          <Btn kind="danger" onClick={() => { save({ ...account, password: '' }); setAccess('') }}>Revogar acesso</Btn>
        </div>
      </div>
    </Modal>}
  </>
}
