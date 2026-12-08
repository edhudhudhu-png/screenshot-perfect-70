import { useEffect, useState, type FormEvent } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export const Route = createFileRoute('/minha-conta')({
  head: () => ({ meta: [{ title: 'Minha conta — Vila Lamour' }, { name: 'robots', content: 'noindex, nofollow' }] }),
  component: GuestAccountPage,
});

type Mode = 'login' | 'register' | 'recovery';

function GuestAccountPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>('login');
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState({ full_name: '', phone: '' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => { setSession(nextSession); if (event === 'PASSWORD_RECOVERY') setMode('recovery'); });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session || !supabase) return;
    supabase.from('profiles').select('full_name, phone').eq('id', session.user.id).maybeSingle()
      .then(({ data }) => { if (data) setProfile({ full_name: data.full_name ?? '', phone: data.phone ?? '' }); });
  }, [session]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setError(''); setMessage('');
    try {
      if (mode === 'register') {
        if (password !== passwordConfirm) throw new Error('As senhas não coincidem.');
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: profile.full_name.trim(), phone: profile.phone.trim() }, emailRedirectTo: window.location.origin + '/minha-conta' },
        });
        if (authError) throw authError;
        if (data.session) setMessage('Cadastro realizado. Sua conta já está pronta.');
        else setMessage('Cadastro iniciado! Verifique seu e-mail para confirmar a conta antes de entrar.');
      } else if (mode === 'recovery') {
        if (session) {
          if (password.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres.');
          if (password !== passwordConfirm) throw new Error('As senhas não coincidem.');
          const { error: authError } = await supabase.auth.updateUser({ password });
          if (authError) throw authError;
          setPassword(''); setPasswordConfirm(''); setMode('login');
          setMessage('Senha atualizada. Você já pode continuar usando sua conta.');
        } else {
          const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo: window.location.origin + '/minha-conta' });
          if (authError) throw authError;
          setMessage('Se o endereço estiver cadastrado, você receberá um link para redefinir a senha.');
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) throw authError;
        setMessage('Acesso realizado com sucesso.');
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível concluir. Tente novamente.');
    } finally { setBusy(false); }
  };

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !session) return;
    setBusy(true); setError(''); setMessage('');
    const { error: saveError } = await supabase.from('profiles').update({ full_name: profile.full_name.trim(), phone: profile.phone.trim() }).eq('id', session.user.id);
    if (saveError) setError(saveError.message); else setMessage('Seus dados foram atualizados.');
    setBusy(false);
  };

  const signOut = async () => { await supabase?.auth.signOut(); setMessage('Você saiu da sua conta.'); };

  return (
    <main className="guest-account-page">
      <Link to="/" className="guest-back"><ArrowLeft size={16}/> Voltar ao Vila Lamour</Link>
      <section className="guest-account-card">
        <div className="guest-account-mark">VILA LAMOUR</div>
        <div className="guest-account-eyebrow">HOSPITALIDADE PARA ESTAR PRESENTE</div>
        {!isSupabaseConfigured ? (
          <div className="guest-account-state"><h1>Minha conta</h1><p>A autenticação ainda não está configurada neste ambiente. Configure <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code> e aplique a migração do banco para ativar o cadastro.</p></div>
        ) : session ? (
          <>
            <h1>Bem-vindo(a) de volta.</h1>
            <p className="guest-account-intro">Seus dados e suas futuras experiências, em um só lugar.</p>
            <form className="guest-form" onSubmit={saveProfile}>
              <label>Nome completo<input required value={profile.full_name} onChange={e => setProfile(v => ({ ...v, full_name: e.target.value }))} autoComplete="name"/></label>
              <label>Telefone<input value={profile.phone} onChange={e => setProfile(v => ({ ...v, phone: e.target.value }))} autoComplete="tel" inputMode="tel"/></label>
              <label>E-mail<input value={session.user.email ?? ''} disabled/></label>
              <button className="guest-primary-button" disabled={busy}>{busy ? 'Salvando...' : 'Salvar meus dados'} <ArrowRight size={16}/></button>
            </form>
            <div className="guest-account-history"><span>HISTÓRICO DE HOSPEDAGENS</span><p>Suas hospedagens aparecerão aqui quando o sistema de reservas estiver conectado.</p></div>
            <button className="guest-text-button" onClick={signOut}>Sair da conta</button>
          </>
        ) : (
          <>
            <h1>{mode === 'register' ? 'Crie sua conta.' : mode === 'recovery' ? (session ? 'Escolha uma nova senha.' : 'Recupere seu acesso.') : 'Sua próxima estadia começa aqui.'}</h1>
            <p className="guest-account-intro">{mode === 'register' ? 'Cadastre-se para acompanhar suas experiências na Vila Lamour.' : mode === 'recovery' ? (session ? 'Crie uma nova senha para proteger sua conta.' : 'Informe seu e-mail e enviaremos as instruções de recuperação.') : 'Entre para acessar seus dados e acompanhar suas hospedagens.'}</p>
            <form className="guest-form" onSubmit={submit}>
              {mode === 'register' && <>
                <label>Nome completo<div className="guest-input-wrap"><UserRound size={17}/><input required value={profile.full_name} onChange={e => setProfile(v => ({ ...v, full_name: e.target.value }))} autoComplete="name" placeholder="Seu nome completo"/></div></label>
                <label>Telefone<div className="guest-input-wrap"><input value={profile.phone} onChange={e => setProfile(v => ({ ...v, phone: e.target.value }))} autoComplete="tel" inputMode="tel" placeholder="(00) 00000-0000"/></div></label>
              </>}
              {!(mode === 'recovery' && session) && <label>E-mail<div className="guest-input-wrap"><Mail size={17}/><input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="voce@email.com"/></div></label>}
              {(mode !== 'recovery' || session) && <label>Senha<div className="guest-input-wrap"><LockKeyhole size={17}/><input type={showPassword ? 'text' : 'password'} required minLength={8} value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} placeholder="Mínimo de 8 caracteres"/><button type="button" className="guest-eye" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>}
              {(mode === 'register' || (mode === 'recovery' && session)) && <label>Confirmar senha<div className="guest-input-wrap"><LockKeyhole size={17}/><input type={showPassword ? 'text' : 'password'} required minLength={8} value={passwordConfirm} onChange={e => setPasswordConfirm(e.target.value)} autoComplete="new-password" placeholder="Digite a senha novamente"/></div></label>}
              {mode === 'login' && <button type="button" className="guest-text-button guest-forgot" onClick={() => { setMode('recovery'); setError(''); setMessage(''); }}>Esqueceu sua senha?</button>}
              <button className="guest-primary-button" disabled={busy}>{busy ? 'Aguarde...' : mode === 'register' ? 'Criar minha conta' : mode === 'recovery' ? 'Enviar link de recuperação' : 'Entrar na minha conta'} <ArrowRight size={16}/></button>
            </form>
            {mode === 'recovery' ? <button className="guest-text-button" onClick={() => setMode('login')}>Voltar para o login</button> : <p className="guest-switch">{mode === 'register' ? 'Já tem uma conta?' : 'Ainda não tem uma conta?'} <button onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setError(''); setMessage(''); }}>{mode === 'register' ? 'Entrar' : 'Cadastre-se'}</button></p>}
          </>
        )}
        {error && <p className="guest-feedback is-error" role="alert">{error}</p>}
        {message && <p className="guest-feedback" role="status">{message}</p>}
        <div className="guest-account-foot">O TEMPO É SEU.</div>
      </section>
    </main>
  );
}
