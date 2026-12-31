import { useEffect, useState, type FormEvent } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowRight, Check, Eye, EyeOff, LockKeyhole, Mail, ShieldCheck, UserRound, Star } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export const Route = createFileRoute('/minha-conta')({
  head: () => ({ meta: [{ title: 'Minha conta — Vila Lamour' }, { name: 'robots', content: 'noindex, nofollow' }] }),
  component: GuestAccountPage,
});

type Mode = 'login' | 'register' | 'recovery';
type Review = { id: string; rating: number; title: string | null; body: string | null; status: string };
type Stay = {
  id: string;
  hotel_id: string;
  lead_guest_id: string;
  status: string;
  check_in_date: string;
  check_out_date: string;
  hotel: { name: string; city: string | null } | null;
  review?: Review;
};
type ReviewDraft = { rating: number; body: string };

function GuestAccountPage() {
  const [mode, setMode] = useState<Mode>('login');
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState({ full_name: '', phone: '', birth_date: '' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newPasswordConfirm, setNewPasswordConfirm] = useState('');
  const [pendingEmailConfirmation, setPendingEmailConfirmation] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [accountLoading, setAccountLoading] = useState(false);
  const [stays, setStays] = useState<Stay[]>([]);
  const [reviewDrafts, setReviewDrafts] = useState<Record<string, ReviewDraft>>({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    // INITIAL_SESSION is emitted by Supabase when the listener is registered.
    // Using a single source avoids getSession() racing with a newer auth event.
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === 'PASSWORD_RECOVERY') {
        setMode('recovery');
        setError('');
        setMessage('');
      }
      if (event === 'SIGNED_OUT') {
        setStays([]);
        setProfile({ full_name: '', phone: '', birth_date: '' });
      }
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session || !supabase) {
      setStays([]);
      return;
    }
    let active = true;
    const loadAccount = async () => {
      setAccountLoading(true);
      setError('');
      try {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles').select('full_name, phone, birth_date').eq('id', session.user.id).maybeSingle();
        if (profileError) throw profileError;
        if (active && profileData) setProfile({
          full_name: profileData.full_name ?? '',
          phone: profileData.phone ?? '',
          birth_date: profileData.birth_date ?? '',
        });

        const { data: bookings, error: bookingsError } = await supabase
          .from('bookings').select('id').eq('created_by_profile_id', session.user.id);
        if (bookingsError) throw bookingsError;
        const bookingIds = (bookings ?? []).map((booking) => booking.id);
        if (!bookingIds.length) {
          if (active) setStays([]);
          return;
        }

        const { data: reservations, error: reservationsError } = await supabase
          .from('reservations')
          .select('id, hotel_id, lead_guest_id, status, check_in_date, check_out_date, hotel:hotels!reservations_hotel_id_fkey(name, city)')
          .in('booking_id', bookingIds);
        if (reservationsError) throw reservationsError;
        const reservationIds = (reservations ?? []).map((reservation) => reservation.id);
        if (!reservationIds.length) {
          if (active) setStays([]);
          return;
        }

        const { data: reviews, error: reviewsError } = await supabase.from('reviews')
          .select('id, reservation_id, rating, title, body, status')
          .eq('created_by_profile_id', session.user.id)
          .in('reservation_id', reservationIds);
        if (reviewsError) throw reviewsError;
        const reviewByReservation = new Map<string, Review>((reviews ?? []).map((review) => [review.reservation_id, review as Review] as const));
        const nextStays = (reservations ?? []).map((reservation) => ({
          ...reservation,
          hotel: Array.isArray(reservation.hotel) ? reservation.hotel[0] ?? null : reservation.hotel,
          review: reviewByReservation.get(reservation.id),
        })) as Stay[];
        nextStays.sort((a, b) => b.check_in_date.localeCompare(a.check_in_date));
        if (active) setStays(nextStays);
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : 'Não foi possível carregar seus dados.');
      } finally {
        if (active) setAccountLoading(false);
      }
    };
    void loadAccount();
    return () => { active = false; };
  }, [session]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase) return;
    setBusy(true); setError(''); setMessage('');
    try {
      if (mode === 'register') {
        if (profile.full_name.trim().length < 3) throw new Error('Informe seu nome completo.');
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) throw new Error('Digite um e-mail válido.');
        if (password.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres.');
        if (password !== passwordConfirm) throw new Error('As senhas não coincidem.');
        if (!termsAccepted) throw new Error('Você precisa aceitar os Termos de Uso e a Política de Privacidade.');
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: {
            data: { full_name: profile.full_name.trim(), phone: profile.phone.trim(), birth_date: profile.birth_date },
            emailRedirectTo: window.location.origin + '/minha-conta',
          },
        });
        if (authError) throw authError;
        if (data.session) {
          setPendingEmailConfirmation(false);
          setMessage('Cadastro realizado. Sua conta já está pronta.');
        } else {
          setPendingEmailConfirmation(true);
          setVerificationCode('');
          setMode('verify');
          setMessage('Enviamos um código de confirmação para seu e-mail. Digite-o abaixo para ativar sua conta.');
        }
      } else if (mode === 'verify') {
        if (!/^\\d{6}$/.test(verificationCode.trim())) throw new Error('Digite o código de 6 dígitos recebido por e-mail.');
        const { error: verifyError } = await supabase.auth.verifyOtp({
          email: email.trim().toLowerCase(),
          token: verificationCode.trim(),
          type: 'signup',
        });
        if (verifyError) throw verifyError;
        setPendingEmailConfirmation(false);
        setVerificationCode('');
        setMessage('E-mail confirmado! Sua conta está ativada. Agora você já pode entrar.');
        setMode('login');
      } else if (mode === 'recovery') {
        if (session) {
          if (password.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres.');
          if (password !== passwordConfirm) throw new Error('As senhas não coincidem.');
          const { error: authError } = await supabase.auth.updateUser({ password });
          if (authError) throw authError;
          setPassword(''); setPasswordConfirm(''); setMode('login');
          setMessage('Senha atualizada. Você já pode continuar usando sua conta.');
        } else {
          const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), { redirectTo: window.location.origin + '/minha-conta' });
          if (authError) throw authError;
          setMessage('Se o endereço estiver cadastrado, você receberá um link para redefinir a senha.');
        }
      } else {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
        if (authError) throw authError;
        setMessage('Acesso realizado com sucesso.');
      }
    } catch (cause) {
      const authCode = cause && typeof cause === 'object' && 'code' in cause
        ? String((cause as { code?: unknown }).code ?? '')
        : '';
      if (mode === 'login' && authCode === 'email_not_confirmed') {
        setPendingEmailConfirmation(true);
        setError('Este e-mail ainda não foi confirmado. Reenvie o link de confirmação para liberar seu acesso.');
      } else {
        setError(cause instanceof Error ? cause.message : 'Não foi possível concluir. Tente novamente.');
      }
    } finally { setBusy(false); }
  };

  const resendConfirmation = async () => {
    if (!email.trim()) {
      setError('Informe o e-mail usado no cadastro.');
      return;
    }
    setBusy(true); setError(''); setMessage('');
    try {
      const { error: resendError } = await supabase.auth.resend({
        type: 'signup',
        email: email.trim().toLowerCase(),
        options: { emailRedirectTo: window.location.origin + '/minha-conta' },
      });
      if (resendError) throw resendError;
      setMessage('Enviamos um novo link de confirmação. Confira sua caixa de entrada e o spam.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível reenviar o e-mail.');
    } finally {
      setBusy(false);
    }
  };

  const updateAccountPassword = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (newPassword.length < 8) {
      setError('A nova senha precisa ter pelo menos 8 caracteres.');
      return;
    }
    if (newPassword !== newPasswordConfirm) {
      setError('As novas senhas não coincidem.');
      return;
    }
    setBusy(true); setError(''); setMessage('');
    try {
      const { error: passwordError } = await supabase.auth.updateUser({ password: newPassword });
      if (passwordError) throw passwordError;
      setNewPassword('');
      setNewPasswordConfirm('');
      setMessage('Sua senha foi alterada com segurança.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível alterar sua senha.');
    } finally {
      setBusy(false);
    }
  };

  const saveProfile = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!supabase || !session) return;
    setBusy(true); setError(''); setMessage('');
    try {
      if (profile.full_name.trim().length < 3) throw new Error('Informe seu nome completo.');
      const { error: saveError } = await supabase.from('profiles').update({
        full_name: profile.full_name.trim(),
        phone: profile.phone.trim(),
        birth_date: profile.birth_date || null,
      }).eq('id', session.user.id);
      if (saveError) throw saveError;
      setMessage('Seus dados foram atualizados.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar seus dados.');
    } finally {
      setBusy(false);
    }
  };

  const submitReview = async (stay: Stay) => {
    if (!supabase || !session) return;
    const draft = reviewDrafts[stay.id] ?? { rating: 5, body: '' };
    setBusy(true); setError(''); setMessage('');
    try {
      const { data, error: reviewError } = await supabase.from('reviews').insert({
        reservation_id: stay.id,
        hotel_id: stay.hotel_id,
        guest_id: stay.lead_guest_id,
        created_by_profile_id: session.user.id,
        rating: draft.rating,
        body: draft.body.trim() || null,
        status: 'pending',
      }).select('id, rating, title, body, status').single();
      if (reviewError) throw reviewError;
      setStays((current) => current.map((item) => item.id === stay.id ? { ...item, review: data } : item));
      setMessage('Obrigado por compartilhar sua experiência. Sua avaliação foi enviada para análise.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível enviar sua avaliação.');
    } finally {
      setBusy(false);
    }
  };

  const signOut = async () => {
    setBusy(true); setError(''); setMessage('');
    try {
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) throw signOutError;
      setMessage('Você saiu da sua conta.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível sair da conta.');
    } finally {
      setBusy(false);
    }
  };
  const formatDate = (value: string) => new Date(value + 'T00:00:00').toLocaleDateString('pt-BR');
  const nights = (start: string, end: string) => Math.max(1, Math.round((new Date(end + 'T00:00:00').getTime() - new Date(start + 'T00:00:00').getTime()) / 86400000));
  const statusLabel: Record<string, string> = {
    draft: 'Rascunho', pending: 'Aguardando confirmação', awaiting_payment: 'Aguardando pagamento',
    confirmed: 'Confirmada', checked_in: 'Em andamento', completed: 'Concluída',
    cancelled: 'Cancelada', rejected: 'Recusada', no_show: 'Não compareceu', expired: 'Expirada',
  };

  return (
    <main className="guest-account-page">
      {mode === 'register' && !session && isSupabaseConfigured ? (
        <section className="guest-signup-card" aria-label="Criar conta Vila Lamour">
          <aside className="guest-signup-welcome">
            <div className="guest-signup-glow guest-signup-glow--one"/>
            <div className="guest-signup-glow guest-signup-glow--two"/>
            <div className="guest-signup-welcome-content">
              <div className="guest-signup-brand">
                <span className="guest-signup-brand-mark"><ShieldCheck size={20}/></span>
                <span>VILA LAMOUR</span>
              </div>
              <h1>Comece sua jornada em poucos segundos.</h1>
              <p>Crie sua conta gratuita para gerenciar reservas, acompanhar históricos e receber benefícios exclusivos.</p>
              <ul>
                <li><span><Check size={14}/></span>Reservas e check-in mais rápidos</li>
                <li><span><Check size={14}/></span>Histórico completo sempre à mão</li>
                <li><span><Check size={14}/></span>Seus dados protegidos com segurança</li>
              </ul>
            </div>
            <div className="guest-signup-aside-footer">Já tem uma conta? <button type="button" onClick={() => { setMode('login'); setError(''); setMessage(''); }}>Entrar agora</button></div>
          </aside>
          <div className="guest-signup-form-panel">
            <header className="guest-signup-heading">
              <h2>Criar conta</h2>
              <p>Preencha os dados abaixo para se cadastrar.</p>
            </header>
            <form className="guest-signup-form" onSubmit={submit} noValidate>
              <label>Nome completo
                <input type="text" required minLength={3} value={profile.full_name} onChange={e => setProfile(v => ({ ...v, full_name: e.target.value }))} autoComplete="name" placeholder="Ex.: Maria Silva"/>
                {error.toLowerCase().includes('nome') && <small className="guest-signup-field-error">{error}</small>}
              </label>
              <label>E-mail
                <input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="voce@exemplo.com"/>
              </label>
              <div className="guest-signup-password-row">
                <label>Senha
                  <div className="guest-signup-password"><input type={showPassword ? 'text' : 'password'} required minLength={8} value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" placeholder="Mínimo 8 caracteres"/><button type="button" className="guest-eye" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>
                </label>
                <label>Confirmar senha
                  <input type={showPassword ? 'text' : 'password'} required minLength={8} value={passwordConfirm} onChange={e => setPasswordConfirm(e.target.value)} autoComplete="new-password" placeholder="Repita a senha"/>
                </label>
              </div>
              <div className="guest-signup-strength" aria-live="polite">
                <div>{[0,1,2,3].map(index => <span key={index} className={password.length >= 8 && index < Math.min(4, (password.length >= 8 ? 1 : 0) + (/[A-Z]/.test(password) ? 1 : 0) + (/[0-9]/.test(password) ? 1 : 0) + (/[^A-Za-z0-9]/.test(password) ? 1 : 0)) ? 'is-filled' : ''}/>)}</div>
                <small>{password.length === 0 ? 'Força da senha: digite ao menos 8 caracteres' : password.length < 8 ? 'Força da senha: muito curta' : (password.length >= 8 ? 1 : 0) + (/[A-Z]/.test(password) ? 1 : 0) + (/[0-9]/.test(password) ? 1 : 0) + (/[^A-Za-z0-9]/.test(password) ? 1 : 0) >= 4 ? 'Força da senha: forte' : 'Força da senha: ' + ((password.length >= 8 ? 1 : 0) + (/[A-Z]/.test(password) ? 1 : 0) + (/[0-9]/.test(password) ? 1 : 0) + (/[^A-Za-z0-9]/.test(password) ? 1 : 0) >= 3 ? 'boa' : 'média')}</small>
              </div>
              <label className="guest-signup-terms">
                <input type="checkbox" checked={termsAccepted} onChange={e => setTermsAccepted(e.target.checked)}/>
                <span>Concordo com os <a href="/termos" target="_blank" rel="noreferrer">Termos de Uso</a> e a <a href="/privacidade" target="_blank" rel="noreferrer">Política de Privacidade</a>.</span>
              </label>
              <button className="guest-signup-submit" disabled={busy}>{busy ? 'Criando sua conta...' : 'Criar minha conta'} <ArrowRight size={16}/></button>
            </form>
            {error && <p className="guest-signup-feedback is-error" role="alert">{error}</p>}
            {message && <p className="guest-signup-feedback" role="status">{message}</p>}
            {pendingEmailConfirmation && <button type="button" className="guest-text-button" disabled={busy} onClick={() => void resendConfirmation()}>Reenviar e-mail de confirmação</button>}
          </div>
        </section>
      ) : mode === 'verify' && !session && isSupabaseConfigured ? (
        <div className="guest-login-shell">
          <header className="guest-login-header">
            <Link to="/" className="guest-login-brand"><span>VILA LAMOUR</span><small>O TEMPO É SEU</small></Link>
            <nav className="guest-login-nav" aria-label="Navegação principal">
              <Link to="/">Início</Link>
              <a href="/#destinos">Destinos</a>
              <a href="/#experiencias">Experiências</a>
              <a href="/#sobre">Sobre nós</a>
            </nav>
            <div className="guest-login-actions"><span>PT</span><a href="/#destinos" className="guest-login-reserve">Reservar <span aria-hidden="true">↗</span></a></div>
          </header>
          <main className="guest-login-main">
            <section className="guest-login-card" aria-label="Confirmar e-mail">
              <div className="guest-login-card-heading">
                <p className="guest-login-card-brand">VILA LAMOUR</p>
                <p className="guest-login-card-eyebrow">SÓ MAIS UM PASSO</p>
                <h1>Confirme seu e-mail.</h1>
                <p className="guest-login-description">Enviamos um código de 6 dígitos para <strong>{email}</strong>. Digite o código abaixo para ativar sua conta.</p>
              </div>
              <form className="guest-login-form" onSubmit={submit} noValidate>
                <label>Código de confirmação
                  <div className="guest-login-input-wrap"><ShieldCheck size={16}/><input type="text" required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} value={verificationCode} onChange={e => setVerificationCode(e.target.value.replace(/\\D/g, '').slice(0, 6))} placeholder="000000" aria-label="Código de confirmação de 6 dígitos"/></div>
                </label>
                <button className="guest-login-submit" disabled={busy || verificationCode.length !== 6}><span>{busy ? 'Verificando...' : 'Confirmar e-mail'}</span><ArrowRight size={17}/></button>
              </form>
              {error && <p className="guest-login-feedback is-error" role="alert">{error}</p>}
              {message && <p className="guest-login-feedback" role="status">{message}</p>}
              <button type="button" className="guest-text-button" disabled={busy} onClick={() => void resendConfirmation()}>Reenviar código</button>
              <p className="guest-login-switch">Digitou o e-mail errado? <button type="button" onClick={() => { setMode('register'); setVerificationCode(''); setError(''); setMessage(''); }}>Voltar ao cadastro</button></p>
              <div className="guest-login-card-footer">O TEMPO É SEU.</div>
            </section>
          </main>
        </div>
      ) : mode === 'login' && !session && isSupabaseConfigured ? (
        <div className="guest-login-shell">
          <header className="guest-login-header">
            <Link to="/" className="guest-login-brand"><span>VILA LAMOUR</span><small>O TEMPO É SEU</small></Link>
            <nav className="guest-login-nav" aria-label="Navegação principal">
              <Link to="/">Início</Link>
              <a href="/#destinos">Destinos</a>
              <a href="/#experiencias">Experiências</a>
              <a href="/#sobre">Sobre nós</a>
            </nav>
            <div className="guest-login-actions"><span>PT</span><a href="/#destinos" className="guest-login-reserve">Reservar <span aria-hidden="true">↗</span></a></div>
          </header>
          <main className="guest-login-main">
            <section className="guest-login-card" aria-label="Entrar na sua conta">
              <div className="guest-login-card-heading">
                <p className="guest-login-card-brand">VILA LAMOUR</p>
                <p className="guest-login-card-eyebrow">HOSPITALIDADE PARA ESTAR PRESENTE</p>
                <h1>Sua próxima estadia começa aqui.</h1>
                <p className="guest-login-description">Entre para acessar seus dados e acompanhar suas hospedagens.</p>
              </div>
              <form className="guest-login-form" onSubmit={submit} noValidate>
                <label>E-mail
                  <div className="guest-login-input-wrap"><Mail size={16}/><input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="voce@email.com"/></div>
                </label>
                <label>Senha
                  <div className="guest-login-input-wrap"><LockKeyhole size={16}/><input type={showPassword ? 'text' : 'password'} required minLength={8} value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" placeholder="Sua senha"/><button type="button" className="guest-login-eye" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>
                  <div className="guest-login-forgot-row"><button type="button" onClick={() => { setMode('recovery'); setError(''); setMessage(''); }}>Esqueceu sua senha?</button></div>
                </label>
                <button className="guest-login-submit" disabled={busy}><span>{busy ? 'Aguarde...' : 'Entrar na minha conta'}</span><ArrowRight size={17}/></button>
              </form>
              <p className="guest-login-switch">Ainda não tem uma conta? <button type="button" onClick={() => { setMode('register'); setError(''); setMessage(''); }}>Cadastre-se</button></p>
              {error && <p className="guest-login-feedback is-error" role="alert">{error}</p>}
              {message && <p className="guest-login-feedback" role="status">{message}</p>}
              {pendingEmailConfirmation && <button type="button" className="guest-text-button" disabled={busy} onClick={() => void resendConfirmation()}>Reenviar e-mail de confirmação</button>}
              <div className="guest-login-card-footer">O TEMPO É SEU.</div>
            </section>
          </main>
        </div>
      ) : (
      <section className="guest-account-card">
        <div className="guest-account-mark">VILA LAMOUR</div>
        <div className="guest-account-eyebrow">HOSPITALIDADE PARA ESTAR PRESENTE</div>
        {!isSupabaseConfigured ? (
          <div className="guest-account-state"><h1>Minha conta</h1><p>A conexão com o banco de dados ainda não está configurada.</p></div>
        ) : mode === 'recovery' ? (
          <>
            <h1>{session ? 'Escolha uma nova senha.' : 'Recupere seu acesso.'}</h1>
            <p className="guest-account-intro">{session ? 'Crie uma nova senha para proteger sua conta.' : 'Informe seu e-mail e enviaremos as instruções de recuperação.'}</p>
            <form className="guest-form" onSubmit={submit}>
              {!session && <label>E-mail<div className="guest-input-wrap"><Mail size={17}/><input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="voce@email.com"/></div></label>}
              {session && <><label>Nova senha<div className="guest-input-wrap"><LockKeyhole size={17}/><input type={showPassword ? 'text' : 'password'} required minLength={8} value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" placeholder="Mínimo de 8 caracteres"/><button type="button" className="guest-eye" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label><label>Confirmar senha<input type="password" required minLength={8} value={passwordConfirm} onChange={e => setPasswordConfirm(e.target.value)} autoComplete="new-password"/></label></>}
              <button className="guest-primary-button" disabled={busy}>{busy ? 'Aguarde...' : session ? 'Atualizar senha' : 'Enviar link de recuperação'} <ArrowRight size={16}/></button>
            </form>
            <button className="guest-text-button" onClick={() => { setMode('login'); setError(''); setMessage(''); }}>Voltar para o login</button>
          </>
        ) : session ? (
          <>
            <h1>Bem-vindo(a) de volta.</h1>
            <p className="guest-account-intro">Seus dados e suas experiências, em um só lugar.</p>
            <form className="guest-form" onSubmit={saveProfile}>
              <label>Nome completo<input required value={profile.full_name} onChange={e => setProfile(v => ({ ...v, full_name: e.target.value }))} autoComplete="name"/></label>
              <label>Telefone<input value={profile.phone} onChange={e => setProfile(v => ({ ...v, phone: e.target.value }))} autoComplete="tel" inputMode="tel"/></label>
              <label>Data de nascimento<input type="date" required max={new Date().toISOString().slice(0, 10)} value={profile.birth_date} onChange={e => setProfile(v => ({ ...v, birth_date: e.target.value }))} autoComplete="bday"/></label>
              <label>E-mail<input value={session.user.email ?? ''} disabled/></label>
              <button className="guest-primary-button" disabled={busy || accountLoading}>{busy ? 'Salvando...' : 'Salvar meus dados'} <ArrowRight size={16}/></button>
            </form>
            {!session.user.email_confirmed_at && (
              <p className="guest-feedback" role="status">Seu e-mail ainda não foi confirmado. Confirme o endereço para manter sua conta protegida.</p>
            )}
            <section className="guest-account-history">
              <span>HISTÓRICO DE HOSPEDAGENS</span>
              {accountLoading ? <p>Carregando suas hospedagens...</p> : stays.length ? stays.map((stay) => (
                <article className="guest-stay-card" key={stay.id}>
                  <div className="guest-stay-heading"><strong>{stay.hotel?.name ?? 'Hospedagem Vila Lamour'}</strong><small>{statusLabel[stay.status] ?? stay.status}</small></div>
                  {stay.hotel?.city && <p>{stay.hotel.city}</p>}
                  <p>{formatDate(stay.check_in_date)} — {formatDate(stay.check_out_date)} · {nights(stay.check_in_date, stay.check_out_date)} {nights(stay.check_in_date, stay.check_out_date) === 1 ? 'diária' : 'diárias'}</p>
                  {stay.review ? <div className="guest-stay-review"><span>{'★'.repeat(stay.review.rating)}{'☆'.repeat(5 - stay.review.rating)} · {stay.review.status === 'published' ? 'Avaliação publicada' : 'Avaliação enviada para análise'}</span>{stay.review.body && <p>{stay.review.body}</p>}</div> : stay.status === 'completed' ? (
                    <div className="guest-review-form">
                      <label>Sua avaliação
                        <select value={(reviewDrafts[stay.id] ?? { rating: 5, body: '' }).rating} onChange={e => setReviewDrafts(v => ({ ...v, [stay.id]: { ...(v[stay.id] ?? { rating: 5, body: '' }), rating: Number(e.target.value) } }))}>
                          <option value={5}>5 — Adorei</option><option value={4}>4 — Gostei</option><option value={3}>3 — Foi boa</option><option value={2}>2 — Poderia melhorar</option><option value={1}>1 — Não gostei</option>
                        </select>
                      </label>
                      <label>Conte como foi sua experiência
                        <textarea rows={3} maxLength={4000} value={(reviewDrafts[stay.id] ?? { rating: 5, body: '' }).body} onChange={e => setReviewDrafts(v => ({ ...v, [stay.id]: { ...(v[stay.id] ?? { rating: 5, body: '' }), body: e.target.value } }))} placeholder="O que mais marcou sua estadia?"/>
                      </label>
                      <button type="button" className="guest-primary-button" disabled={busy} onClick={() => void submitReview(stay)}>Enviar avaliação <Star size={16}/></button>
                    </div>
                  ) : null}
                </article>
              )) : <p>Suas hospedagens aparecerão aqui assim que houver reservas realizadas com esta conta.</p>}
            </section>
            <section className="guest-account-history" aria-labelledby="guest-account-security">
              <span id="guest-account-security">SEGURANÇA DA CONTA</span>
              <form className="guest-form" onSubmit={updateAccountPassword}>
                <label>Nova senha
                  <div className="guest-input-wrap"><LockKeyhole size={17}/><input type={showPassword ? 'text' : 'password'} required minLength={8} value={newPassword} onChange={e => setNewPassword(e.target.value)} autoComplete="new-password" placeholder="Mínimo de 8 caracteres"/></div>
                </label>
                <label>Confirmar nova senha
                  <input type={showPassword ? 'text' : 'password'} required minLength={8} value={newPasswordConfirm} onChange={e => setNewPasswordConfirm(e.target.value)} autoComplete="new-password" placeholder="Repita a nova senha"/>
                </label>
                <button className="guest-primary-button" disabled={busy}>{busy ? 'Atualizando...' : 'Alterar senha'} <ShieldCheck size={16}/></button>
              </form>
            </section>
            <button className="guest-text-button" onClick={signOut}>Sair da conta</button>
          </>

        ) : (
          <>
            <h1>Sua próxima estadia começa aqui.</h1>
            <p className="guest-account-intro">Entre para acessar seus dados e acompanhar suas hospedagens.</p>
            <form className="guest-form" onSubmit={submit}>
              <label>E-mail<div className="guest-input-wrap"><Mail size={17}/><input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="voce@email.com"/></div></label>
              <label>Senha<div className="guest-input-wrap"><LockKeyhole size={17}/><input type={showPassword ? 'text' : 'password'} required minLength={8} value={password} onChange={e => setPassword(e.target.value)} autoComplete="current-password" placeholder="Sua senha"/><button type="button" className="guest-eye" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
              <button type="button" className="guest-text-button guest-forgot" onClick={() => { setMode('recovery'); setError(''); setMessage(''); }}>Esqueceu sua senha?</button>
              <button className="guest-primary-button" disabled={busy}>{busy ? 'Aguarde...' : 'Entrar na minha conta'} <ArrowRight size={16}/></button>
            </form>
            <p className="guest-switch">Ainda não tem uma conta? <button onClick={() => { setMode('register'); setError(''); setMessage(''); }}>Cadastre-se</button></p>
          </>
        )}
        {error && <p className="guest-feedback is-error" role="alert">{error}</p>}
        {message && <p className="guest-feedback" role="status">{message}</p>}
        <div className="guest-account-foot">O TEMPO É SEU.</div>
      </section>
      )}
    </main>
  );
}
