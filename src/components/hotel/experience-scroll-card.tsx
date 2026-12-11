import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import { experiences } from '@/lib/hotel-content';

const stories = [
  { eyebrow: '01 · Bem-estar', description: 'Uma pausa para cuidar de você, no seu próprio ritmo. Ambientes acolhedores, água cristalina e tranquilidade para renovar as energias.', tags: ['Piscina e relaxamento', 'Conforto exclusivo'] },
  { eyebrow: '02 · Sabores', description: 'Sabores que convidam a permanecer à mesa. Ingredientes selecionados, café da manhã artesanal e experiências gastronômicas para aproveitar sem pressa.', tags: ['Café da manhã', 'Gastronomia local'] },
  { eyebrow: '03 · Conexão', description: 'A beleza de estar presente, perto do essencial. Descubra paisagens inspiradoras, respire fundo e deixe a natureza ditar o ritmo.', tags: ['Paisagens naturais', 'Tempo ao ar livre'] },
  { eyebrow: '04 · Exclusividade', description: 'Tempo de qualidade para o que realmente importa. Celebre datas especiais ou simplesmente aproveite a companhia de quem você ama.', tags: ['Momentos a dois', 'Experiências únicas'] },
];

export function ExperienceScrollCard() {
  const sectionRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLSpanElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const card = cardRef.current;
    if (!section || !card) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let current = -1;

    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const distance = Math.max(1, section.offsetHeight - window.innerHeight);
      const progress = reduceMotion ? 0 : Math.min(1, Math.max(0, -rect.top / distance));
      const scaled = progress * 3;
      const stage = Math.min(3, Math.floor(scaled + 0.00001));
      const local = stage === 3 ? 1 : scaled - stage;
      const eased = local * local * (3 - 2 * local);
      const next = Math.min(3, stage + 1);
      const xPositions = [-15, 15, -15, 15];
      const x = xPositions[stage] + (xPositions[next] - xPositions[stage]) * eased;
      const y = stage === 3 ? 18 : (stage % 2 === 0 ? -8 : 8) + (stage % 2 === 0 ? 16 : -16) * eased;
      const rotation = (stage + local) * 360;
      card.style.transform = `translate3d(${x}%, ${y}px, 0) rotateX(${stage % 2 ? -7 + eased * 14 : 7 - eased * 14}deg) rotateY(${rotation}deg) rotateZ(${stage % 2 ? 3 : -3}deg)`;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${(stage + 1) / 4})`;
      if (counterRef.current) counterRef.current.textContent = `Etapa 0${stage + 1} de 04 — ${experiences[stage].title}`;

      if (current !== stage) {
        current = stage;
        setActive(stage);
        if (imageRef.current) {
          imageRef.current.src = experiences[stage].image;
          imageRef.current.alt = `${experiences[stage].title} — fotografia ilustrativa`;
        }
        const data = stories[stage];
        const target = stage % 2 === 1 ? leftRef.current : rightRef.current;
        const hidden = stage % 2 === 1 ? rightRef.current : leftRef.current;
        if (target) {
          const eyebrow = target.querySelector<HTMLElement>('[data-eyebrow]');
          const title = target.querySelector<HTMLElement>('[data-title]');
          const description = target.querySelector<HTMLElement>('[data-description]');
          const tags = target.querySelector<HTMLElement>('[data-tags]');
          if (eyebrow) eyebrow.textContent = data.eyebrow;
          if (title) title.textContent = experiences[stage].title;
          if (description) description.textContent = data.description;
          if (tags) tags.replaceChildren(...data.tags.map(tag => {
            const span = document.createElement('span');
            span.textContent = `· ${tag}`;
            return span;
          }));
          target.classList.add('is-visible');
          target.classList.remove('is-hidden');
        }
        if (hidden) {
          hidden.classList.remove('is-visible');
          hidden.classList.add('is-hidden');
        }
      }
      if (sheenRef.current) sheenRef.current.style.setProperty('--sheen-position', `${(rotation % 360) / 3.6}%`);
    };

    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    update();
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, []);

  const goToStage = (index: number) => {
    const section = sectionRef.current;
    if (!section) return;
    const distance = section.offsetHeight - window.innerHeight;
    window.scrollTo({ top: window.scrollY + section.getBoundingClientRect().top + distance * (index / 3), behavior: 'smooth' });
  };

  const textPanel = (side: 'left' | 'right') => {
    const initial = side === 'right' ? 0 : 1;
    return (
      <div ref={side === 'left' ? leftRef : rightRef} className={`experience-story-copy experience-story-${side} ${side === 'right' ? 'is-visible' : 'is-hidden'}`}>
        <span data-eyebrow className="experience-story-eyebrow">{stories[initial].eyebrow}</span>
        <h3 data-title>{experiences[initial].title}</h3>
        <p data-description>{stories[initial].description}</p>
        <div data-tags className="experience-story-tags">{stories[initial].tags.map(tag => <span key={tag}>· {tag}</span>)}</div>
        <Link to="/experiencias" className="experience-story-link">Conheça as experiências <ArrowUpRight size={15}/></Link>
      </div>
    );
  };

  return (
    <section ref={sectionRef} className="experience-scroll-section" aria-label="Experiências Vila Lamour">
      <div className="experience-scroll-sticky">
        <div className="experience-scroll-topline">
          <span className="eyebrow">Vila Lamour · O tempo é seu</span>
          <span className="experience-scroll-hint">Role para descobrir <span aria-hidden="true">↓</span></span>
        </div>
        <div className="experience-scroll-layout">
          {textPanel('left')}
          <div className="experience-card-stage">
            <div className="experience-card-floor" />
            <div ref={cardRef} className="experience-card-3d">
              <div className="experience-card-edge" />
              <div className="experience-card-back">
                <span className="experience-card-monogram">VL</span>
                <span className="experience-card-back-kicker">O tempo é seu</span>
                <strong>Vila Lamour</strong>
                <span className="experience-card-back-rule" />
                <small>Hospitalidade para estar presente</small>
              </div>
              <div className="experience-card-front">
                <div className="experience-card-image">
                  <img ref={imageRef} src={experiences[0].image} alt="Descanso e bem-estar — fotografia ilustrativa" />
                  <div className="experience-card-image-shade" />
                  <span className="experience-card-location">Vila Lamour · Brasil</span>
                  <div ref={sheenRef} className="experience-card-sheen" />
                </div>
                <div className="experience-card-caption">
                  <span>Experiências para sentir</span>
                  <strong>Pequenos momentos.<br/>Grandes lembranças.</strong>
                  <span className="experience-card-index">0{active + 1} / 04</span>
                </div>
              </div>
            </div>
          </div>
          {textPanel('right')}
        </div>
        <div className="experience-scroll-footer">
          <span ref={counterRef}>Etapa 01 de 04 — Descanso e bem-estar</span>
          <nav className="experience-step-nav" aria-label="Navegar pelas experiências">
            {experiences.map((item, index) => <button key={item.title} type="button" aria-label={item.title} aria-current={active === index ? 'step' : undefined} className={active === index ? 'is-active' : ''} onClick={() => goToStage(index)} />)}
          </nav>
          <div className="experience-progress-track"><div ref={progressRef} className="experience-progress-fill" /></div>
        </div>
      </div>
    </section>
  );
}
