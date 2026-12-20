import { useState } from 'react'
import { SPORTS, sports, roles, type Role } from './zenith-data'
import { Brand, Btn, Icon, Label, field } from './zenith-ui'

type Props = {
  profile: Role | 'Mesário'
  fixed: boolean
  demoEmail?: string
  error: string
  onProfile: (profile: Role | 'Mesário') => void
  onLogin: (data: FormData) => void
}

export default function Login({ profile, fixed, demoEmail, error, onProfile, onLogin }: Props) {
  const desk = profile === 'Mesário'
  const [failure, setFailure] = useState('')
  return <main className="grid min-h-dvh lg:grid-cols-[1fr_480px]">
    <section className="hidden flex-col justify-between border-r border-line bg-rail p-10 lg:flex">
      <Brand />
      <div><p className="font-mono text-xs tracking-[.2em] text-acid">GESTÃO · COMPETIÇÃO · TEMPO REAL</p><h1 className="mt-3 font-display text-6xl leading-[.95] font-bold uppercase">O sistema operacional<br />do esporte.</h1></div>
      <ul className="grid grid-cols-5 border border-line">{sports.map(s => <li key={s} className="grid justify-items-center gap-2 border-r border-line py-4 text-muted last:border-0"><Icon name={SPORTS[s].icon} size={22} className="text-acid" /><span className="font-display font-bold uppercase">{s}</span></li>)}</ul>
    </section>
    <section className="grid place-items-center p-6">
      <form className="grid w-full max-w-sm gap-4" onSubmit={e => {
        e.preventDefault()
        setFailure('')
        try { onLogin(new FormData(e.currentTarget)) }
        catch { setFailure('Não foi possível abrir a sessão neste navegador.') }
      }}>
        <div className="lg:hidden"><Brand /></div>
        <div><h2 className="font-display text-3xl font-bold uppercase">Entrar</h2><p className="text-muted">{desk ? 'Mesário · acesso à partida' : 'Painel web · ambiente de demonstração'}</p></div>
        {(failure || error) && <p role="alert" className="border border-[#5a2c25] bg-[#1d1210] p-3 text-danger">{failure || error}</p>}
        {!fixed && <Label name="Perfil"><select className={field} value={profile} onChange={e => {
          setFailure('')
          onProfile(e.target.value as Props['profile'])
        }}>
          {roles.map(r => <option key={r} value={r}>{r === 'Administrador' ? 'Administrador Zenith' : r}</option>)}
          <option>Mesário</option>
        </select></Label>}
        {desk && <Label name="Seu nome"><input name="operator" required minLength={2} maxLength={60} className={field} /></Label>}
        <Label name={desk ? 'Usuário da partida' : 'E-mail'}><input key={profile} name="email" type={desk ? 'text' : 'email'} required defaultValue={demoEmail || ''} className={field} autoComplete="username" /></Label>
        <Label name="Senha" hint={desk ? 'Use a senha fornecida pelo organizador.' : demoEmail ? 'Conta de demonstração local.' : 'Use a senha fornecida pela Zenith.'}><input key={profile} name="password" type="password" required defaultValue={demoEmail ? 'zenith26' : ''} className={field} autoComplete="current-password" /></Label>
        <Btn type="submit" kind="lime">Entrar <Icon name="arrow" size={16} /></Btn>
        <a href="#/portal" className="flex items-center justify-center gap-2 text-muted hover:text-acid"><Icon name="globe" size={16} />Portal público (sem login)</a>
      </form>
    </section>
  </main>
}
