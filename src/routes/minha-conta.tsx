import { useEffect, useState, type FormEvent } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import { ArrowLeft, ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound, Star } from 'lucide-react';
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
  const [profile, setProfile] = useState({ full_name: '', phone: '' });
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [accountLoading, setAccountLoading] = useState(false);
  const [guestId, setGuestId] = useState<string | null>(null);
  const [stays, setStays] = useState<Stay[]>([]);
  const [reviewDrafts, setReviewDrafts] = useState<Record<string, ReviewDraft>>({});
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === 'PASSWORD_RECOVERY') setMode('recovery');
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session || !supabase) {
      setGuestId(null);
      setStays([]);
      return;
    }
    let active = true;
    const loadAccount = async () => {
      setAccountLoading(true);
      setError('');
      try {
        const { data: profileData, error: profileError } = await supabase
          .from('profiles').select('full_name, phone').eq('id', session.user.id).maybeSingle();
        if (profileError) throw profileError;
        if (active && profileData) setProfile({ full_name: profileData.full_name ?? '', phone: profileData.phone ?? '' });

        const { data: existingGuest, error: guestLookupError } = await supabase
          .from('guests').select('id').eq('created_by_profile_id', session.user.id).limit(1).maybeSingle();
        if (guestLookupError) throw guestLookupError;

        let currentGuest = existingGuest;
        if (!currentGuest) {
          const { data: createdGuest, error: createGuestError } = await supabase
            .from('guests')
            .insert({ created_by_profile_id: session.user.id, full_name: profileData?.full_name || 'Hóspede' })
            .select('id').single();
          if (createGuestError) throw createGuestError;
          currentGuest = createdGuest;
        }
        if (!active) return;
        setGuestId(currentGuest.id);

        const { error: detailsError } = await supabase.from('guest_private_details').upsert({
          guest_id: currentGuest.id,
          email: session.user.email ?? '',
          phone: profileData?.phone ?? '',
        }, { onConflict: 'guest_id' });
        if (detailsError) throw detailsError;

        const { data: guestLinks, error: linksError } = await supabase
          .from('reservation_guests').select('reservation_id').eq('guest_id', currentGuest.id);
        if (linksError) throw linksError;
        const reservationIds = [...new Set((guestLinks ?? []).map((link) => link.reservation_id))];
        if (!reservationIds.length) {
          if (active) setStays([]);
          return;
        }

        const [{ data: reservations, error: reservationsError }, { data: reviews, error: reviewsError }] = await Promise.all([
          supabase.from('reservations')
            .select('id, hotel_id, status, check_in_date, check_out_date, hotel:hotels!reservations_hotel_id_fkey(name, city)')
            .in('id', reservationIds),
          supabase.from('reviews').select('id, reservation_id, rating, title, body, status')
            .eq('guest_id', currentGuest.id).in('reservation_id', reservationIds),
        ]);
        if (reservationsError) throw reservationsError;
        if (reviewsError) throw reviewsError;
        const reviewByReservation = new Map((reviews ?? []).map((review) => [review.reservation_id, review]));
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
    if (!supabase || !session || !guestId) return;
    setBusy(true); setError(''); setMessage('');
    try {
      const values = { full_name: profile.full_name.trim(), phone: profile.phone.trim() };
      const { error: profileError } = await supabase.from('profiles').update(values).eq('id', session.user.id);
      if (profileError) throw profileError;
      const { error: guestError } = await supabase.from('guests').update({ full_name: values.full_name }).eq('id', guestId);
      if (guestError) throw guestError;
      const { error: detailsError } = await supabase.from('guest_private_details').upsert({
        guest_id: guestId, email: session.user.email ?? '', phone: values.phone,
      }, { onConflict: 'guest_id' });
      if (detailsError) throw detailsError;
      setMessage('Seus dados foram atualizados.');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Não foi possível salvar seus dados.');
    } finally { setBusy(false); }
  };

  const submitReview = async (stay: Stay) => {
    if (!supabase || !session || !guestId) return;
    const draft = reviewDrafts[stay.id] ?? { rating: 5, body: '' };
    setBusy(true); setError(''); setMessage('');
    const { data, error: reviewError } = await supabase.from('reviews').insert({
      reservation_id: stay.id,
      hotel_id: stay.hotel_id,
      guest_id: guestId,
      created_by_profile_id: session.user.id,
      rating: draft.rating,
      body: draft.body.trim() || null,
      status: 'pending',
    }).select('id, rating, title, body, status').single();
    if (reviewError) setError(reviewError.message);
    else {
      setStays((current) => current.map((item) => item.id === stay.id ? { ...item, review: data } : item));
      setMessage('Obrigado por compartilhar sua experiência. Sua avaliação foi enviada para análise.');
    }
    setBusy(false);
  };

  const signOut = async () => { await supabase?.auth.signOut(); setMessage('Você saiu da sua conta.'); };
  const formatDate = (value: string) => new Date(value + 'T00:00:00').toLocaleDateString('pt-BR');
  const nights = (start: string, end: string) => Math.max(1, Math.round((new Date(end + 'T00:00:00').getTime() - new Date(start + 'T00:00:00').getTime()) / 86400000));
  const statusLabel: Record<string, string> = {
    draft: 'Rascunho', pending: 'Aguardando confirmação', awaiting_payment: 'Aguardando pagamento',
    confirmed: 'Confirmada', checked_in: 'Em andamento', completed: 'Concluída',
    cancelled: 'Cancelada', rejected: 'Recusada', no_show: 'Não compareceu', expired: 'Expirada',
  };

  return (
    <main className="guest-account-page">
      <Link to="/" className="guest-back"><ArrowLeft size={16}/> Voltar ao Vila Lamour</Link>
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
              <label>E-mail<input value={session.user.email ?? ''} disabled/></label>
              <button className="guest-primary-button" disabled={busy || accountLoading || !guestId}>{busy ? 'Salvando...' : 'Salvar meus dados'} <ArrowRight size={16}/></button>
            </form>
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
              )) : <p>Suas hospedagens concluídas e futuras aparecerão aqui quando houver reservas vinculadas à sua conta.</p>}
            </section>
            <button className="guest-text-button" onClick={signOut}>Sair da conta</button>
          </>
        ) : (
          <>
            <h1>{mode === 'register' ? 'Crie sua conta.' : 'Sua próxima estadia começa aqui.'}</h1>
            <p className="guest-account-intro">{mode === 'register' ? 'Cadastre-se para acompanhar suas experiências na Vila Lamour.' : 'Entre para acessar seus dados e acompanhar suas hospedagens.'}</p>
            <form className="guest-form" onSubmit={submit}>
              {mode === 'register' && <>
                <label>Nome completo<div className="guest-input-wrap"><UserRound size={17}/><input required value={profile.full_name} onChange={e => setProfile(v => ({ ...v, full_name: e.target.value }))} autoComplete="name" placeholder="Seu nome completo"/></div></label>
                <label>Telefone<div className="guest-input-wrap"><input value={profile.phone} onChange={e => setProfile(v => ({ ...v, phone: e.target.value }))} autoComplete="tel" inputMode="tel" placeholder="(00) 00000-0000"/></div></label>
              </>}
              <label>E-mail<div className="guest-input-wrap"><Mail size={17}/><input type="email" required value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" placeholder="voce@email.com"/></div></label>
              <label>Senha<div className="guest-input-wrap"><LockKeyhole size={17}/><input type={showPassword ? 'text' : 'password'} required minLength={8} value={password} onChange={e => setPassword(e.target.value)} autoComplete={mode === 'register' ? 'new-password' : 'current-password'} placeholder="Mínimo de 8 caracteres"/><button type="button" className="guest-eye" onClick={() => setShowPassword(v => !v)} aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div></label>
              {mode === 'register' && <label>Confirmar senha<div className="guest-input-wrap"><LockKeyhole size={17}/><input type={showPassword ? 'text' : 'password'} required minLength={8} value={passwordConfirm} onChange={e => setPasswordConfirm(e.target.value)} autoComplete="new-password" placeholder="Digite a senha novamente"/></div></label>}
              {mode === 'login' && <button type="button" className="guest-text-button guest-forgot" onClick={() => { setMode('recovery'); setError(''); setMessage(''); }}>Esqueceu sua senha?</button>}
              <button className="guest-primary-button" disabled={busy}>{busy ? 'Aguarde...' : mode === 'register' ? 'Criar minha conta' : 'Entrar na minha conta'} <ArrowRight size={16}/></button>
            </form>
            <p className="guest-switch">{mode === 'register' ? 'Já tem uma conta?' : 'Ainda não tem uma conta?'} <button onClick={() => { setMode(mode === 'register' ? 'login' : 'register'); setError(''); setMessage(''); }}>{mode === 'register' ? 'Entrar' : 'Cadastre-se'}</button></p>
          </>
        )}
        {error && <p className="guest-feedback is-error" role="alert">{error}</p>}
        {message && <p className="guest-feedback" role="status">{message}</p>}
        <div className="guest-account-foot">O TEMPO É SEU.</div>
      </section>
    </main>
  );
}
