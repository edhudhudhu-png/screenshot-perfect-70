import { useEffect, useState, type ReactNode } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { ArrowUpRight, ChevronDown, Menu, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { StaySearch } from './stay-search';
type MotionEngine = {
  gsap: typeof import('gsap').gsap;
  ScrollTrigger: typeof import('gsap/ScrollTrigger').ScrollTrigger;
  Lenis: typeof import('lenis').default;
};

let motionEnginePromise: Promise<MotionEngine> | undefined;

function loadMotionEngine() {
  motionEnginePromise ??= Promise.all([
    import('gsap'),
    import('gsap/ScrollTrigger'),
    import('lenis'),
  ]).then(([gsapModule, scrollModule, lenisModule]) => ({
    gsap: gsapModule.gsap,
    ScrollTrigger: scrollModule.ScrollTrigger,
    Lenis: lenisModule.default,
  }));
  return motionEnginePromise;
}

const navigation = [{ label: 'Início', to: '/' }, { label: 'Destinos', to: '/destinos' }, { label: 'Experiências', to: '/experiencias' }, { label: 'Sobre nós', to: '/sobre' }] as const;
export function Wordmark() { return <span className="wordmark"><span className="wordmark-main">VILA LAMOUR</span><span className="wordmark-sub">O tempo é seu</span></span>; }
export function SiteShell({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);
  const [menu, setMenu] = useState(false);
  const [booking, setBooking] = useState(false);
  const [language, setLanguage] = useState(false);
  const pathname = useRouterState({ select: s => s.location.pathname });
  useEffect(() => { const listener = () => setScrolled(window.scrollY > 35); listener(); window.addEventListener('scroll', listener, { passive: true }); return () => window.removeEventListener('scroll', listener); }, []);
  useEffect(() => { setMenu(false); setLanguage(false); }, [pathname]);
  useEffect(() => {
    if (!menu) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenu(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menu]);
  useEffect(() => {
    if (
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      window.matchMedia('(pointer: coarse)').matches ||
      window.innerWidth < 768
    ) return;
    let cancelled = false;
    let dispose = () => {};

    loadMotionEngine().then(({ gsap, ScrollTrigger, Lenis }) => {
      if (cancelled) return;

      gsap.registerPlugin(ScrollTrigger);
      const constantSpeed = (progress: number) => progress;
      const lenis = new Lenis({
        duration: 1.35,
        easing: constantSpeed,
        smoothWheel: true,
        anchors: { duration: 1.35, easing: constantSpeed },
      });
      lenis.on('scroll', ScrollTrigger.update);

      const tick = (time: number) => lenis.raf(time * 1000);
      gsap.ticker.add(tick);

      dispose = () => {
        gsap.ticker.remove(tick);
        lenis.destroy();
      };
    });

    return () => {
      cancelled = true;
      dispose();
    };
  }, []);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let cancelled = false;
    let revertAnimations = () => {};
    let refreshFrame = 0;

    loadMotionEngine().then(({ gsap, ScrollTrigger }) => {
      if (cancelled) return;
      gsap.registerPlugin(ScrollTrigger);

      const context = gsap.context(() => {
        if (document.querySelector('.hero')) {
          gsap.from('.hero-content > *', {
            y: 25,
            opacity: 0,
            duration: 1.1,
            stagger: .12,
            ease: 'power2.out',
            clearProps: 'all',
          });
        }

        gsap.utils.toArray<HTMLElement>('[data-reveal]').forEach(element => {
          gsap.from(element, {
            y: 30,
            opacity: 0,
            duration: .9,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: element,
              start: 'top 92%',
              once: true,
            },
            clearProps: 'all',
          });
        });

      });

      revertAnimations = () => context.revert();

      const refresh = () => {
        if (!cancelled) ScrollTrigger.refresh();
      };

      refreshFrame = window.requestAnimationFrame(refresh);
      document.fonts?.ready.then(refresh);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(refreshFrame);
      revertAnimations();
    };
  }, [pathname]);
  return <>
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''} ${menu ? 'is-open' : ''}`}>
      <div className="header-inner">
        <Link to="/" aria-label="Vila Lamour — início" className="header-brand-link">
          <Wordmark/>
          <span className="header-brand-rule" aria-hidden="true"/>
        </Link>

        <nav className="desktop-nav" aria-label="Navegação principal">
          {navigation.map(item => <Link key={item.to} to={item.to} className={pathname === item.to ? 'active' : ''} aria-current={pathname === item.to ? 'page' : undefined}>{item.label}</Link>)}
        </nav>

        <div className="header-actions">
          <div className="language-control">
            <Button variant="navigation" aria-expanded={language} aria-label="Idioma: português" onClick={() => setLanguage(!language)}>PT <ChevronDown size={12}/></Button>
            {language && <div className="language-menu">Português · Brasil<br/><span className="opacity-60">Outros idiomas em breve</span></div>}
          </div>
          <Link to="/minha-conta" className="account-header-link">Minha conta</Link>
          <Button variant="hero" className="header-reserve-button" onClick={() => setBooking(true)}>Reservar <ArrowUpRight/></Button>
          <Button variant="navigation" className="mobile-toggle" aria-label={menu ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menu} aria-controls="mobile-primary-navigation" onClick={() => setMenu(!menu)}>{menu ? <X/> : <Menu/>}</Button>
        </div>

        {menu && <nav id="mobile-primary-navigation" className="mobile-nav" aria-label="Navegação mobile">
          {navigation.map(item => <Link to={item.to} key={item.to} className={pathname === item.to ? 'active' : ''} aria-current={pathname === item.to ? 'page' : undefined}>{item.label}</Link>)}
          <Link to="/minha-conta">Minha conta</Link>
          <button type="button" onClick={() => { setMenu(false); setBooking(true); }}>Solicitar reserva <ArrowUpRight size={15}/></button>
        </nav>}
      </div>
      <div className="header-hairline" aria-hidden="true"/>
    </header>

    <main>{children}</main>
    <footer className="site-footer">
      <div className="footer-main">
        <div className="footer-brand"><Link to="/"><Wordmark/></Link><p className="footer-tagline">A arte de viver o agora.</p></div>
        <div className="footer-column"><h3>Explore</h3>{navigation.map(item => <Link key={item.to} to={item.to}>{item.label}</Link>)}</div>
        <div className="footer-column"><h3>Destinos</h3><Link to="/destinos">Conheça os cenários</Link><span>Destinos demonstrativos</span></div>
        <div className="footer-column"><h3>Vamos conversar</h3><span>Contato a confirmar</span><span>Redes sociais em breve</span><span>Informações demonstrativas</span></div>
      </div>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} Vila Lamour. Todos os direitos reservados.</span><span>Fotografias ilustrativas · Uma experiência de apresentação</span><span>Feito para sentir.</span></div>
    </footer>

    <Dialog open={booking} onOpenChange={setBooking}>
      <DialogContent className="booking-dialog">
        <DialogTitle>Reserve tempo para você.</DialogTitle>
        <DialogDescription>Pesquisa demonstrativa, sem reservas reais.</DialogDescription>
        <div className="dialog-search"><StaySearch id="booking"/></div>
      </DialogContent>
    </Dialog>
  </>;
}