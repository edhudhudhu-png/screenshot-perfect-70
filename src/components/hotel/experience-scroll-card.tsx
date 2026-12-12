import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight } from 'lucide-react';
import { experiences } from '@/lib/hotel-content';

const stories = [
  { eyebrow: '01 · Bem-estar', description: 'Permita-se desacelerar. Ambientes acolhedores, água cristalina e o verde ao redor criam o cenário ideal para deixar a rotina de lado, respirar com calma e renovar as energias.', tags: ['Piscina e relaxamento', 'Conforto exclusivo'] },
  { eyebrow: '02 · Sabores', description: 'Cada refeição merece ser apreciada. Descubra combinações especiais, ingredientes selecionados e momentos à mesa que transformam uma boa estadia em uma lembrança ainda mais gostosa.', tags: ['Café da manhã', 'Gastronomia local'] },
  { eyebrow: '03 · Conexão', description: 'Redescubra o prazer das coisas simples. Contemple a paisagem, aproveite o ar livre e sinta a tranquilidade de estar em um lugar onde a natureza convida você a viver o presente.', tags: ['Paisagens naturais', 'Tempo ao ar livre'] },
  { eyebrow: '04 · Exclusividade', description: 'Há momentos que merecem ser vividos sem pressa. Surpreenda alguém especial, celebre uma data importante ou simplesmente aproveite a companhia de quem faz tudo valer a pena.', tags: ['Momentos a dois', 'Experiências únicas'] },
];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const lerp = (start: number, end: number, amount: number) => start + (end - start) * amount;
const easeInOutCubic = (value: number) => value < 0.5 ? 4 * value ** 3 : 1 - Math.pow(-2 * value + 2, 3) / 2;

export function ExperienceScrollCard() {
  const sectionRef = useRef<HTMLElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const mouseTiltRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const leftRef = useRef<HTMLDivElement>(null);
  const rightRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const floorRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    const card = cardRef.current;
    if (!section || !card) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    let current = -1;

    const setStory = (index: number) => {
      if (current === index) return;
      current = index;
      setActive(index);
      const data = stories[index];
      if (imageRef.current) {
        imageRef.current.style.opacity = '0';
        window.setTimeout(() => {
          if (!imageRef.current) return;
          imageRef.current.src = experiences[index].image;
          imageRef.current.alt = experiences[index].title;
          imageRef.current.style.opacity = '1';
        }, 160);
      }
      const target = index % 2 === 1 ? leftRef.current : rightRef.current;
      const hidden = index % 2 === 1 ? rightRef.current : leftRef.current;
      if (target) {
        target.querySelector<HTMLElement>('[data-eyebrow]')!.textContent = data.eyebrow;
        target.querySelector<HTMLElement>('[data-title]')!.textContent = experiences[index].title;
        target.querySelector<HTMLElement>('[data-description]')!.textContent = data.description;
        const tags = target.querySelector<HTMLElement>('[data-tags]');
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
    };

    const update = () => {
      frame = 0;
      const rect = section.getBoundingClientRect();
      const distance = Math.max(1, section.offsetHeight - window.innerHeight);
      const progress = reduceMotion ? 0 : clamp(-rect.top / distance, 0, 1);
      const desktop = window.innerWidth >= 1024;
      const xMax = desktop ? 23 : 0;
      const yMax = desktop ? 85 : 30;
      let x = -xMax, y = -yMax, z = 0, rotX = 10, rotY = 18, rotZ = -4;

      if (progress <= 0.08) {
        // Pausa de leitura da primeira experiência.
      } else if (progress <= 0.32) {
        const t = easeInOutCubic((progress - 0.08) / 0.24);
        x = lerp(-xMax, xMax, t);
        y = lerp(-yMax, -yMax * 0.33, t);
        z = Math.sin(t * Math.PI) * 55;
        rotX = lerp(10, -8, t);
        rotY = lerp(18, 342, t);
        rotZ = lerp(-4, 4.5, t);
      } else if (progress <= 0.40) {
        x = xMax; y = -yMax * 0.33; rotX = -8; rotY = 342; rotZ = 4.5;
      } else if (progress <= 0.64) {
        const t = easeInOutCubic((progress - 0.40) / 0.24);
        x = lerp(xMax, -xMax, t);
        y = lerp(-yMax * 0.33, yMax * 0.33, t);
        z = Math.sin(t * Math.PI) * 55;
        rotX = lerp(-8, 9, t);
        rotY = lerp(342, 738, t);
        rotZ = lerp(4.5, -4, t);
      } else if (progress <= 0.72) {
        x = -xMax; y = yMax * 0.33; rotX = 9; rotY = 738; rotZ = -4;
      } else if (progress <= 0.92) {
        const t = easeInOutCubic((progress - 0.72) / 0.20);
        x = lerp(-xMax, xMax, t);
        y = lerp(yMax * 0.33, yMax, t);
        z = Math.sin(t * Math.PI) * 55;
        rotX = lerp(9, -8, t);
        rotY = lerp(738, 1062, t);
        rotZ = lerp(-4, 4, t);
      } else {
        x = xMax; y = yMax; rotX = -8; rotY = 1062; rotZ = 4;
      }

      card.style.transform = `translate3d(${x.toFixed(2)}%, ${y.toFixed(1)}px, ${z.toFixed(1)}px) rotateX(${rotX.toFixed(1)}deg) rotateY(${rotY.toFixed(1)}deg) rotateZ(${rotZ.toFixed(1)}deg)`;
      if (sheenRef.current) sheenRef.current.style.setProperty('--sheen-position', `${((rotY % 360) / 360 * 100).toFixed(1)}% `);
      if (floorRef.current) floorRef.current.style.transform = `scaleX(${(1 - Math.abs(Math.sin(rotY * Math.PI / 180)) * 0.35).toFixed(2)})`;

      const stage = progress < 0.20 ? 0 : progress < 0.52 ? 1 : progress < 0.82 ? 2 : 3;
      setStory(stage);
    };

    const onScroll = () => { if (!frame) frame = window.requestAnimationFrame(update); };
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
    const positions = [0, 0.36, 0.68, 1];
    window.scrollTo({ top: window.scrollY + section.getBoundingClientRect().top + distance * positions[index], behavior: 'smooth' });
  };

  const handleCardMove = (event: MouseEvent<HTMLDivElement>) => {
    const wrapper = mouseTiltRef.current;
    if (!wrapper || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = wrapper.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    const y = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    wrapper.style.transform = `rotateX(${-y * 8}deg) rotateY(${x * 8}deg) scale3d(1.015, 1.015, 1.015)`;
    wrapper.style.setProperty('--pointer-x', `${((event.clientX - rect.left) / rect.width) * 100}%`);
    wrapper.style.setProperty('--pointer-y', `${((event.clientY - rect.top) / rect.height) * 100}%`);
  };

  const resetCardTilt = () => {
    if (mouseTiltRef.current) mouseTiltRef.current.style.transform = 'rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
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
            <div ref={floorRef} className="experience-card-floor" />
            <div ref={mouseTiltRef} className="experience-card-mouse-tilt" onMouseMove={handleCardMove} onMouseLeave={resetCardTilt}>
            <div ref={cardRef} className="experience-card-3d">
              <div className="experience-card-edge-layer" style={{ transform: 'translateZ(-12px)' }} />
              <div className="experience-card-edge-layer" style={{ transform: 'translateZ(-8px)' }} />
              <div className="experience-card-edge-layer" style={{ transform: 'translateZ(-4px)' }} />
              <div className="experience-card-edge-layer" style={{ transform: 'translateZ(0px)' }} />
              <div className="experience-card-edge-layer" style={{ transform: 'translateZ(4px)' }} />
              <div className="experience-card-edge-layer" style={{ transform: 'translateZ(8px)' }} />
              <div className="experience-card-edge-layer" style={{ transform: 'translateZ(11px)' }} />
              <div className="experience-card-back">
                <span className="experience-card-monogram">VL</span>
                <span className="experience-card-back-kicker">O tempo é seu</span>
                <strong>Vila Lamour</strong>
                <span className="experience-card-back-rule" />
                <small>Hospitalidade para estar presente</small>
              </div>
              <div className="experience-card-front">
                <div className="experience-card-image">
                  <img ref={imageRef} src={experiences[0].image} alt="Descanso e bem-estar" />
                  <div className="experience-card-image-shade" />
                  <span className="experience-card-location">Vila Lamour · Brasil</span>
                  <div ref={sheenRef} className="experience-card-sheen" />
                  <div className="experience-card-glare" />
                </div>
                <div className="experience-card-caption">
                  <span>Experiências para sentir</span>
                  <strong>Pequenos momentos.<br/>Grandes lembranças.</strong>
                  <span className="experience-card-index">0{active + 1} / 04</span>
                </div>
              </div>
            </div>
            </div>
          </div>
          {textPanel('right')}
        </div>
        <div className="experience-scroll-footer">
          <nav className="experience-step-nav" aria-label="Navegar pelas experiências">
            {experiences.map((item, index) => <button key={item.title} type="button" aria-label={item.title} aria-current={active === index ? 'step' : undefined} className={active === index ? 'is-active' : ''} onClick={() => goToStage(index)} />)}
          </nav>
        </div>
      </div>
    </section>
  );
}
