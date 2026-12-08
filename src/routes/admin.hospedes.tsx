import { useEffect, useState } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import { ArrowLeft, Search, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';

export const Route = createFileRoute('/admin/hospedes')({
  head: () => ({ meta: [{ title: 'Hóspedes — Vila Lamour' }, { name: 'robots', content: 'noindex, nofollow' }] }),
  component: AdminGuestsPage,
});

type Guest = {
  id: string;
  full_name: string;
  created_at: string;
  guest_private_details: { email: string | null; phone: string | null } | null;
};

function AdminGuestsPage() {
  const navigate = useNavigate();
  const [guests, setGuests] = useState<Guest[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [canViewPii, setCanViewPii] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) { navigate({ to: '/minha-conta' }); return; }
      const { data: permission, error: permissionError } = await supabase.rpc('current_user_has_network_permission', { p_permission_code: 'guests.read' });
      if (permissionError) throw permissionError;
      if (!permission) {
        if (active) { setError('Seu usuário não tem permissão administrativa para consultar hóspedes.'); setLoading(false); }
        return;
      }
      const { data: piiPermission } = await supabase.rpc('current_user_has_network_permission', { p_permission_code: 'guests.pii.read' });
      const { data, error: listError } = await supabase.from('guests')
        .select('id, full_name, created_at, guest_private_details(email, phone)')
        .order('created_at', { ascending: false });
      if (listError) throw listError;
      if (!active) return;
      setCanViewPii(Boolean(piiPermission));
      setGuests((data ?? []) as unknown as Guest[]);
      setLoading(false);
    };
    void load().catch((cause) => {
      if (active) { setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os hóspedes.'); setLoading(false); }
    });
    return () => { active = false; };
  }, [navigate]);

  const filtered = guests.filter((guest) => {
    const details = guest.guest_private_details;
    return `${guest.full_name} ${canViewPii ? details?.email ?? '' : ''} ${canViewPii ? details?.phone ?? '' : ''}`
      .toLocaleLowerCase('pt-BR').includes(query.toLocaleLowerCase('pt-BR'));
  });

  return (
    <main className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/admin" className="admin-brand"><span className="admin-brand-name">VILA LAMOUR</span><span className="admin-brand-caption">PAINEL DE GESTÃO</span></Link>
        <nav className="admin-nav"><Link to="/admin"><ArrowLeft/><span>Voltar ao painel</span></Link><a className="active"><Users/><span>Hóspedes</span></a></nav>
      </aside>
      <section className="admin-main">
        <header className="admin-topbar"><div className="admin-breadcrumb">Vila Lamour / Administração / Hóspedes</div></header>
        <div className="admin-content-wrap">
          <div className="admin-welcome">
            <div><div className="admin-eyebrow">RELACIONAMENTO</div><h1>Hóspedes</h1><p>Consulte as contas criadas pelos próprios hóspedes.</p></div>
            <span className="admin-demo-badge">DADOS REAIS · ACESSO RESTRITO</span>
          </div>
          <div className="admin-notice"><span className="admin-notice-dot"/><p>O acesso é controlado pelas permissões administrativas da rede. Dados pessoais só aparecem para usuários autorizados.</p></div>
          <div className="guest-admin-toolbar">
            <div><strong>{guests.length}</strong><span> hóspedes cadastrados</span></div>
            <label><Search size={17}/><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nome, e-mail ou telefone"/></label>
          </div>
          {loading ? <div className="admin-panel guest-admin-empty">Carregando hóspedes...</div>
            : error ? <div className="admin-panel guest-admin-empty">{error}</div>
            : filtered.length ? <div className="admin-panel guest-admin-list">
              {filtered.map((guest) => <article key={guest.id}>
                <div className="guest-admin-avatar">{guest.full_name.slice(0, 1).toUpperCase() || 'H'}</div>
                <div><strong>{guest.full_name || 'Nome não informado'}</strong><small>{canViewPii ? `${guest.guest_private_details?.email ?? 'E-mail não informado'} · ${guest.guest_private_details?.phone ?? 'Telefone não informado'}` : 'Dados de contato restritos ao perfil autorizado'}</small></div>
                <time>{new Date(guest.created_at).toLocaleDateString('pt-BR')}</time>
              </article>)}
            </div> : <div className="admin-panel guest-admin-empty"><Users size={25}/><strong>Nenhum hóspede encontrado</strong><span>Os cadastros realizados aparecerão nesta lista.</span></div>}
        </div>
      </section>
    </main>
  );
}
