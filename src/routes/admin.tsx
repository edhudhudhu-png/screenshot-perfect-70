import { useEffect, useMemo, useState } from 'react';
import { createFileRoute, Link } from '@tanstack/react-router';
import {
  Bell,
  Building2,
  Check,
  ChevronRight,
  CircleHelp,
  Compass,
  ExternalLink,
  FileText,
  Globe2,
  LayoutDashboard,
  LifeBuoy,
  ListChecks,
  MapPin,
  Search,
  Settings2,
  Sparkles,
  X,
  Users,
} from 'lucide-react';

export const Route = createFileRoute('/admin')({
  head: () => ({
    meta: [
      { title: 'Painel administrativo — Vila Lamour' },
      { name: 'robots', content: 'noindex, nofollow' },
    ],
  }),
  component: AdminPage,
});

const checklist = [
  { id: 'hotel', title: 'Cadastrar os dados oficiais do hotel', detail: 'Nome, descrição, endereço e informações institucionais.', icon: Building2, target: 'admin-content' },
  { id: 'contact', title: 'Configurar canais de contato', detail: 'Telefone, e-mail, WhatsApp e redes sociais oficiais.', icon: LifeBuoy, target: 'admin-content' },
  { id: 'destinations', title: 'Adicionar destinos e unidades', detail: 'Inclua apenas locais confirmados e suas informações.', icon: MapPin, target: 'admin-destinations' },
  { id: 'experiences', title: 'Revisar experiências', detail: 'Cadastre serviços, descrições e imagens autorizadas.', icon: Sparkles, target: 'admin-experiences' },
  { id: 'booking', title: 'Conectar o sistema de reservas', detail: 'Integre o motor de reservas antes de receber solicitações reais.', icon: Globe2, target: 'admin-integrations' },
] as const;

const searchItems = [
  { title: 'Visão geral', description: 'Resumo e atalhos do painel', target: 'admin-overview', keywords: 'início dashboard resumo' },
  { title: 'Configuração inicial', description: 'Checklist para preparar o site', target: 'admin-onboarding', keywords: 'checklist começar configuração' },
  { title: 'Conteúdo do site', description: 'Dados institucionais e contato', target: 'admin-content', keywords: 'hotel contato telefone email' },
  { title: 'Destinos e unidades', description: 'Locais e informações de hospedagem', target: 'admin-destinations', keywords: 'destinos hotéis unidades' },
  { title: 'Experiências', description: 'Serviços e experiências oferecidas', target: 'admin-experiences', keywords: 'experiências serviços atividades' },
  { title: 'Integrações', description: 'Reservas e ferramentas externas', target: 'admin-integrations', keywords: 'reservas motor integração' },
  { title: 'Hóspedes', description: 'Contas, perfis e cadastros de hóspedes', target: 'admin-guests', keywords: 'clientes hóspedes usuários contas perfil' },
] as const;

function AdminPage() {
  const [completed, setCompleted] = useState<string[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const progress = Math.round((completed.length / checklist.length) * 100);
  const filteredItems = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase('pt-BR');
    if (!normalized) return searchItems;
    return searchItems.filter((item) => `${item.title} ${item.description} ${item.keywords}`.toLocaleLowerCase('pt-BR').includes(normalized));
  }, [query]);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((open) => !open);
        setQuery('');
      }
      if (event.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, []);

  const jumpTo = (target: string) => {
    document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setSearchOpen(false);
  };

  return (
    <div className="admin-shell">
      <aside className="admin-sidebar">
        <Link to="/" className="admin-brand" aria-label="Vila Lamour — voltar ao site">
          <span className="admin-brand-name">VILA LAMOUR</span>
          <span className="admin-brand-caption">PAINEL DE GESTÃO</span>
        </Link>

        <div className="admin-nav-label">ESPAÇO DE TRABALHO</div>
        <nav className="admin-nav" aria-label="Menu administrativo">
          <a className="active" href="#admin-overview"><LayoutDashboard/><span>Visão geral</span></a>
          <a href="#admin-onboarding"><ListChecks/><span>Configuração inicial</span><span className="admin-nav-count">{checklist.length - completed.length}</span></a>
          <a href="#admin-content"><FileText/><span>Conteúdo do site</span></a>
          <a href="#admin-destinations"><Compass/><span>Destinos e unidades</span></a>
          <a href="#admin-experiences"><Sparkles/><span>Experiências</span></a>
          <a href="#admin-integrations"><Settings2/><span>Integrações</span></a>
          <Link to="/admin/hospedes"><Users/><span>Hóspedes</span></Link>
        </nav>

        <div className="admin-sidebar-bottom">
          <div className="admin-help-card">
            <CircleHelp size={18}/>
            <strong>Precisa de ajuda?</strong>
            <p>Consulte a equipe responsável pela configuração do projeto.</p>
          </div>
          <Link to="/" className="admin-back-link"><ExternalLink size={16}/> Ver site público</Link>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">Vila Lamour <ChevronRight size={14}/> Administração</div>
          <div className="admin-top-actions">
            <button className="admin-search-trigger" onClick={() => { setSearchOpen(true); setQuery(''); }} aria-label="Abrir busca global">
              <Search size={16}/><span>Buscar no painel</span><kbd>⌘ / Ctrl K</kbd>
            </button>
            <button className="admin-icon-button" aria-label="Notificações"><Bell size={18}/></button>
            <div className="admin-avatar" aria-label="Perfil administrativo">VL</div>
          </div>
        </header>

        <div className="admin-content-wrap">
          <section id="admin-overview" className="admin-welcome">
            <div>
              <div className="admin-eyebrow">CENTRAL DE GESTÃO</div>
              <h1>O próximo capítulo começa aqui.</h1>
              <p>Organize as informações da Vila Lamour e prepare a experiência digital do hotel.</p>
            </div>
            <span className="admin-demo-badge">AMBIENTE DEMONSTRATIVO</span>
          </section>

          <div className="admin-notice">
            <span className="admin-notice-dot"/>
            <p>Esta central ainda tem seções demonstrativas. A área de hóspedes já utiliza dados reais e exige permissões administrativas.</p>
          </div>

          <section className="admin-stat-grid" aria-label="Estado da configuração">
            <article className="admin-stat-card">
              <span className="admin-stat-icon"><Building2 size={18}/></span>
              <span className="admin-stat-label">Dados do hotel</span>
              <strong>A configurar</strong>
              <span className="admin-stat-foot">Informações oficiais pendentes</span>
            </article>
            <article className="admin-stat-card">
              <span className="admin-stat-icon"><MapPin size={18}/></span>
              <span className="admin-stat-label">Destinos</span>
              <strong>A configurar</strong>
              <span className="admin-stat-foot">Nenhum cadastro conectado</span>
            </article>
            <article className="admin-stat-card">
              <span className="admin-stat-icon"><Sparkles size={18}/></span>
              <span className="admin-stat-label">Experiências</span>
              <strong>A configurar</strong>
              <span className="admin-stat-foot">Conteúdo a revisar</span>
            </article>
            <article className="admin-stat-card">
              <span className="admin-stat-icon"><Globe2 size={18}/></span>
              <span className="admin-stat-label">Reservas</span>
              <strong>Não conectado</strong>
              <span className="admin-stat-foot">Integração necessária</span>
            </article>
          </section>

          <section id="admin-onboarding" className="admin-panel admin-onboarding">
            <div className="admin-panel-heading">
              <div>
                <div className="admin-eyebrow">PRIMEIROS PASSOS</div>
                <h2>Prepare sua presença digital</h2>
                <p>Complete as etapas abaixo para organizar a estrutura do site.</p>
              </div>
              <div className="admin-progress-number">{completed.length}<span> / {checklist.length}</span></div>
            </div>
            <div className="admin-progress-track"><span style={{ width: `${progress}%` }}/></div>
            <div className="admin-progress-caption">{progress}% concluído · O progresso é temporário nesta prévia.</div>
            <div className="admin-checklist">
              {checklist.map((task) => {
                const Icon = task.icon;
                const checked = completed.includes(task.id);
                return (
                  <div className={`admin-check-item ${checked ? 'is-complete' : ''}`} key={task.id}>
                    <button
                      className="admin-check-toggle"
                      onClick={() => setCompleted((current) => checked ? current.filter((id) => id !== task.id) : [...current, task.id])}
                      aria-pressed={checked}
                      aria-label={`${checked ? 'Marcar como pendente' : 'Marcar como concluído'}: ${task.title}`}
                    >{checked && <Check size={15}/>}</button>
                    <span className="admin-check-icon"><Icon size={18}/></span>
                    <span className="admin-check-copy"><strong>{task.title}</strong><small>{task.detail}</small></span>
                    <button className="admin-task-link" onClick={() => jumpTo(task.target)} aria-label={`Ver seção relacionada: ${task.title}`}><ChevronRight size={18}/></button>
                  </div>
                );
              })}
            </div>
          </section>

          <section id="admin-guests" className="admin-panel admin-placeholder-panel" style={{ marginTop: 20 }}>
            <div className="admin-panel-heading compact"><div><div className="admin-eyebrow">RELACIONAMENTO</div><h2>Área de hóspedes</h2></div><Users size={20}/></div>
            <p>Consulte os perfis cadastrados pelos próprios hóspedes. O acesso aos dados é restrito a administradores autorizados.</p>
            <Link to="/admin/hospedes" className="admin-task-link" style={{ display: "inline-flex", width: "auto", gap: 8, marginTop: 12 }}>Abrir gestão de hóspedes <ChevronRight size={16}/></Link>
          </section>

          <section className="admin-lower-grid">
            <article id="admin-content" className="admin-panel admin-placeholder-panel">
              <div className="admin-panel-heading compact">
                <div><div className="admin-eyebrow">INSTITUCIONAL</div><h2>Conteúdo do site</h2></div>
                <FileText size={20}/>
              </div>
              <p>Cadastre a apresentação oficial, os dados de contato e as informações institucionais da Vila Lamour.</p>
              <span className="admin-status">Configuração pendente</span>
            </article>
            <article id="admin-destinations" className="admin-panel admin-placeholder-panel">
              <div className="admin-panel-heading compact">
                <div><div className="admin-eyebrow">HOSPEDAGEM</div><h2>Destinos e unidades</h2></div>
                <MapPin size={20}/>
              </div>
              <p>Adicione destinos confirmados, unidades disponíveis e suas informações verificadas.</p>
              <span className="admin-status">Nenhum cadastro conectado</span>
            </article>
            <article id="admin-experiences" className="admin-panel admin-placeholder-panel">
              <div className="admin-panel-heading compact">
                <div><div className="admin-eyebrow">CURADORIA</div><h2>Experiências</h2></div>
                <Sparkles size={20}/>
              </div>
              <p>Organize experiências, serviços e imagens que representem a proposta de hospitalidade.</p>
              <span className="admin-status">Conteúdo a revisar</span>
            </article>
            <article id="admin-integrations" className="admin-panel admin-placeholder-panel">
              <div className="admin-panel-heading compact">
                <div><div className="admin-eyebrow">CONECTIVIDADE</div><h2>Integrações</h2></div>
                <Globe2 size={20}/>
              </div>
              <p>Conecte o motor de reservas e os canais externos quando os fornecedores forem definidos.</p>
              <span className="admin-status">Integração pendente</span>
            </article>
          </section>

          <footer className="admin-footer"><span>Vila Lamour · Painel administrativo demonstrativo</span><span>O tempo é seu.</span></footer>
        </div>
      </main>

      {searchOpen && (
        <div className="admin-command-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSearchOpen(false); }}>
          <section className="admin-command" role="dialog" aria-modal="true" aria-label="Busca global">
            <div className="admin-command-input-wrap">
              <Search size={19}/>
              <input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="O que você está procurando?" aria-label="Buscar no painel"/>
              <button onClick={() => setSearchOpen(false)} aria-label="Fechar busca"><X size={18}/></button>
            </div>
            <div className="admin-command-label">NAVEGAR PELO PAINEL</div>
            <div className="admin-command-results">
              {filteredItems.length ? filteredItems.map((item) => (
                <button key={item.target} onClick={() => jumpTo(item.target)}>
                  <span><strong>{item.title}</strong><small>{item.description}</small></span><ChevronRight size={17}/>
                </button>
              )) : <p className="admin-command-empty">Nenhum resultado encontrado.</p>}
            </div>
            <div className="admin-command-footer"><span>↑↓ para navegar · ESC para fechar</span><span>Atalho <kbd>Ctrl</kbd> / <kbd>⌘</kbd> + <kbd>K</kbd></span></div>
          </section>
        </div>
      )}
    </div>
  );
}
