import { useEffect, useRef, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { images, experiences } from '@/lib/hotel-content';
export function ConceptSection() {
  return <section className="section-wrap concept" id="conceito"><div className="concept-photo" data-reveal><img className="image-cover" src={images.veranda} alt="Varanda acolhedora com tecidos naturais e vista para o mar" loading="lazy"/><div className="photo-caption">Uma pausa. Um novo olhar. · Imagem ilustrativa</div></div><div className="concept-copy" data-reveal><div className="eyebrow">A essência Vila Lamour</div><h2>Há viagens que<br/>continuam dentro<br/>da gente.</h2><p>No Vila Lamour, cada estadia é um convite para desacelerar, descobrir novos lugares e aproveitar o que realmente importa.</p><Button asChild variant="editorial"><Link to="/sobre">Conheça nossa essência <ArrowUpRight/></Link></Button><p className="signature">O tempo é seu.</p></div></section>;
}
export function DestinationsSection({ full = false }: { full?: boolean }) {
  return <section className="section-wrap destinations-section"><div className="section-heading" data-reveal><div><div className="eyebrow">Novos caminhos, novas memórias</div><h2 className="section-title">Encontre o seu lugar.</h2></div>{!full && <Button asChild variant="editorial"><Link to="/destinos">Explore os destinos <ArrowUpRight/></Link></Button>}</div><div className="destination-grid">{[{ title: 'Entre o azul e a calma', text: 'O horizonte como companhia.', image: images.coast }, { title: 'Um refúgio para sentir', text: 'A natureza convida a ficar.', image: images.wellness }].map(item => <Link to="/destinos" className="photo-link" key={item.title} data-reveal><img className="image-cover" src={item.image} alt={item.title + ' — cenário ilustrativo'} loading="lazy"/><div className="photo-link-copy"><span className="demo-label">Destino demonstrativo</span><h3>{item.title}</h3><p>{item.text}</p><ArrowUpRight className="photo-link-arrow" size={23}/></div></Link>)}</div><p className="demo-note">Cenários e fotografias ilustrativos. Os hotéis e destinos oficiais da rede serão apresentados em breve.</p></section>;
}
const experienceStories = [
  {
    title: 'Descanso e bem-estar',
    text: 'Uma pausa para cuidar de você, no seu próprio ritmo.',
    story: 'Desacelere sem culpa. Um ambiente acolhedor, momentos de silêncio e pequenos rituais de cuidado transformam o descanso em uma experiência que continua com você depois da viagem.',
    image: experiences[0].image,
    number: '01',
    detail: 'O prazer de não ter pressa',
  },
  {
    title: 'Gastronomia',
    text: 'Sabores que convidam a permanecer à mesa.',
    story: 'A memória também é feita de sabores. Descubra combinações, aromas e encontros à mesa — experiências que celebram ingredientes, afeto e o prazer de compartilhar.',
    image: experiences[1].image,
    number: '02',
    detail: 'Sabores para guardar na memória',
  },
  {
    title: 'Natureza',
    text: 'A beleza de estar presente, perto do essencial.',
    story: 'Respire novos ares e permita que a paisagem dite o ritmo. Entre luz natural, horizontes abertos e caminhos tranquilos, redescubra a beleza das coisas simples.',
    image: experiences[2].image,
    number: '03',
    detail: 'Encontre seu próprio horizonte',
  },
  {
    title: 'Momentos especiais',
    text: 'Tempo de qualidade para o que realmente importa.',
    story: 'Alguns momentos merecem ser vividos por inteiro. Celebre encontros, viagens a dois e ocasiões especiais em cenários que fazem cada lembrança ganhar significado.',
    image: experiences[3].image,
    number: '04',
    detail: 'O agora merece ser celebrado',
  },
];

export function ExperiencesSection({ full = false }: { full?: boolean }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const stepsRef = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const steps = stepsRef.current.filter((step): step is HTMLDivElement => step !== null);
    if (!steps.length || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
      const visible = entries
        .filter(entry => entry.isIntersecting)
        .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (!visible) return;
      const index = steps.indexOf(visible.target as HTMLDivElement);
      if (index >= 0) setActiveIndex(index);
    }, { rootMargin: '-24% 0px -24% 0px', threshold: [0.15, 0.35, 0.55, 0.75] });

    steps.forEach(step => observer.observe(step));
    return () => observer.disconnect();
  }, []);

  const active = experienceStories[activeIndex];

  return (
    <section className={`experience-band experience-story-section ${full ? 'is-full' : ''}`} aria-label="Experiências Vila Lamour">
      <div className="section-wrap">
        <div className="section-heading experience-story-heading" data-reveal>
          <div>
            <div className="eyebrow">Viva com todos os sentidos</div>
            <h2 className="section-title">Pequenos momentos.<br/>Grandes lembranças.</h2>
          </div>
          {!full && <Button asChild variant="editorial"><Link to="/experiencias">Descubra as experiências <ArrowUpRight/></Link></Button>}
        </div>

        <div className="experience-story-layout">
          <div className="experience-card-column">
            <div className="experience-card-sticky">
              <div className="experience-card-stage" aria-live="polite" aria-atomic="true">
                <article className="experience-3d-card" key={active.number}>
                  <div className="experience-card-photo">
                    <img src={active.image} alt={`Imagem ilustrativa: ${active.title}`} loading="lazy" decoding="async"/>
                    <span className="experience-card-location"><span aria-hidden="true">✦</span> VILA LAMOUR · EXPERIÊNCIAS</span>
                    <span className="experience-card-index">{active.number} / 04</span>
                  </div>
                  <div className="experience-card-info">
                    <span className="experience-card-kicker">UM CONVITE PARA SENTIR</span>
                    <h3>{active.title}</h3>
                    <p>{active.detail}</p>
                    <Link to="/experiencias" className="experience-card-link">Explorar experiência <ArrowUpRight size={16}/></Link>
                  </div>
                  <span className="experience-card-sheen" aria-hidden="true"/>
                </article>
                <div className="experience-card-floor" aria-hidden="true"/>
              </div>
              <div className="experience-card-progress" aria-label={`Experiência ${active.number} de quatro`}>
                {experienceStories.map((item, index) => (
                  <span key={item.number} className={index === activeIndex ? 'is-active' : ''}/>
                ))}
              </div>
            </div>
          </div>

          <div className="experience-story-steps">
            {experienceStories.map((item, index) => (
              <div
                className={`experience-story-step ${index === activeIndex ? 'is-active' : ''}`}
                key={item.number}
                ref={element => { stepsRef.current[index] = element; }}
                aria-current={index === activeIndex ? 'step' : undefined}
              >
                <span className="experience-story-number">{item.number} — 04</span>
                <h3>{item.title}</h3>
                <p className="experience-story-lead">{item.text}</p>
                <p className="experience-story-copy">{item.story}</p>
                <span className="experience-story-rule" aria-hidden="true"/>
              </div>
            ))}
          </div>
        </div>
        <p className="demo-label experience-story-note">Experiências e imagens ilustrativas · Conteúdos inspiracionais</p>
      </div>
    </section>
  );
}
export function AboutSection({ full = false }: { full?: boolean }) {
  return <section className="section-wrap about-section" data-reveal><div className="eyebrow">Hospitalidade com alma</div><h2>Mais do que hospedagem.<br/>Uma forma de sentir o tempo.</h2><p>Hospitalidade é acolher. É abrir espaço para o conforto, para as descobertas e para os detalhes que tornam um momento especial. Essa é a essência que inspira o Vila Lamour.</p>{full ? <p>Um convite para estar presente, viver no seu ritmo e encontrar beleza nas pequenas coisas. Porque o tempo mais precioso é aquele que faz sentido para você.</p> : <Button asChild variant="editorial"><Link to="/sobre">Sobre o Vila Lamour <ArrowRight/></Link></Button>}</section>;
}
export function CoverHeading({ title, subtitle, image }: { title: string; subtitle: string; image: string }) {
  return <section className="cover-heading"><img className="image-cover" src={image} alt="Cenário ilustrativo de hospitalidade Vila Lamour" loading="eager" fetchPriority="high" decoding="async"/><div className="cover-heading-copy"><div className="eyebrow">Vila Lamour · O tempo é seu</div><h1>{title}</h1><p>{subtitle}</p></div></section>;
}
