import { useEffect, useState } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, Search, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export const Route = createFileRoute('/admin/hospedes')({
  head: () => ({ meta: [{ title: 'Hóspedes — Vila Lamour' }, { name: 'robots', content: 'noindex, nofollow' }] }),
  component: AdminGuestsPage,
});

type Guest = { id: string; full_name: string; email: string; phone: string; created_at: string };

function AdminGuestsPage() {
  const navigate = useNavigate();
  const [guests, setGuests] = useState<Guest[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!supabase) { setError('O banco de dados ainda não foi configurado neste ambiente.'); setLoading(false); return; }
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { navigate({ to: '/minha-conta' }); return; }
      const { data: role, error: roleError } = await supabase.from('user_roles').select('role').eq('user_id', auth.user.id).eq('role', 'admin').maybeSingle();
      if (roleError || !role) { setError('Seu usuário não tem permissão administrativa para consultar hóspedes.'); setLoading(false); return; }
      const { data, error: listError } = await supabase.from('profiles').select('id, full_name, email, phone, created_at').order('created_at', { ascending: false });
      if (!active) return;
      if (listError) setError(listError.message); else setGuests((data ?? []) as Guest[]);
      setLoading(false);
    };
    void load();
    return () => { active = false; };
  }, [navigate]);

  const filtered = guests.filter(guest => `${guest.full_name} ${guest.email} ${guest.phone}`.toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR')));

  return <main className="admin-shell"><aside className="admin-sidebar"><Link to="/admin" className="admin-brand"><span className="admin-brand-name">VILA LAMOUR</span><span className="admin-brand-caption">PAINEL DE GESTÃO</span></Link><nav className="admin-nav"><Link to="/admin"><ArrowLeft/><span>Voltar ao painel</span></Link><a className="active"><Users/><span>Hóspedes</span></a></nav></aside><section className="admin-main"><header className="admin-topbar"><div className="admin-breadcrumb">Vila Lamour / Administração / Hóspedes</div></header><div className="admin-content-wrap"><div className="admin-welcome"><div><div className="admin-eyebrow">RELACIONAMENTO</div><h1>Hóspedes</h1><p>Consulte os perfis cadastrados na área Minha Conta.</p></div><span className="admin-demo-badge">DADOS REAIS · ACESSO RESTRITO</span></div><div className="admin-notice"><span className="admin-notice-dot"/><p>O acesso é limitado a usuários com função administrativa. Nenhuma hospedagem ou avaliação fictícia é exibida.</p></div><div className="guest-admin-toolbar"><div><strong>{guests.length}</strong><span> hóspedes cadastrados</span></div><label><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Buscar por nome ou e-mail"/></label></div>{loading ? <div className="admin-panel guest-admin-empty">Carregando hóspedes...</div> : error ? <div className="admin-panel guest-admin-empty">{error}</div> : filtered.length ? <div className="admin-panel guest-admin-list">{filtered.map(guest => <article key={guest.id}><div className="guest-admin-avatar">{guest.full_name.slice(0,1).toUpperCase() || 'H'}</div><div><strong>{guest.full_name || 'Nome não informado'}</strong><small>{guest.email} · {guest.phone || 'Telefone não informado'}</small></div><time>{new Date(guest.created_at).toLocaleDateString('pt-BR')}</time></article>)}</div> : <div className="admin-panel guest-admin-empty"><Users size={25}/><strong>Nenhum hóspede encontrado</strong><span>Os cadastros realizados aparecerão nesta lista.</span></div>}</div></section></main>;
}
