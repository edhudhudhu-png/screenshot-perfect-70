import { useEffect, useRef } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { ArrowDown } from 'lucide-react';
import { StaySearch } from '@/components/hotel/stay-search';
import { ConceptSection, DestinationsSection, ExperiencesSection, AboutSection } from '@/components/hotel/sections';
import { images, pageHead } from '@/lib/hotel-content';
import { ScrollFrameSequence } from '@/components/hotel/scroll-frame-sequence';

export const Route = createFileRoute('/')({
  head: () => pageHead('O tempo é seu', 'Descubra a essência Vila Lamour. Hospitalidade, natureza e momentos que convidam a desacelerar.', images.coast),
  component: Index,
});

function HeroExploreButton() {
  const magneticAreaRef = useRef<HTMLDivElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const magneticArea = magneticAreaRef.current;
    const wrapper = wrapperRef.current;
    const button = buttonRef.current;

    if (!magneticArea || !wrapper || !button) return;

    const handleAreaMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const rect = magneticArea.getBoundingClientRect();
      const deltaX = (event.clientX - (rect.left + rect.width / 2)) * 0.12;
      const deltaY = (event.clientY - (rect.top + rect.height / 2)) * 0.12;
      wrapper.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0)`;
    };

    const resetPosition = () => {
      wrapper.style.transform = 'translate3d(0, 0, 0)';
    };

    const handleButtonMove = (event: PointerEvent) => {
      const rect = button.getBoundingClientRect();
      button.style.setProperty('--mouse-x', `${event.clientX - rect.left}px`);
      button.style.setProperty('--mouse-y', `${event.clientY - rect.top}px`);
    };

    magneticArea.addEventListener('pointermove', handleAreaMove);
    magneticArea.addEventListener('pointerleave', resetPosition);
    button.addEventListener('pointermove', handleButtonMove);

    return () => {
      magneticArea.removeEventListener('pointermove', handleAreaMove);
      magneticArea.removeEventListener('pointerleave', resetPosition);
      button.removeEventListener('pointermove', handleButtonMove);
    };
  }, []);

  return (
    <div className="hero-cta-magnetic-area" ref={magneticAreaRef}>
      <div className="hero-cta-wrapper" ref={wrapperRef}>
        <a className="hero-cta" href="#conceito" ref={buttonRef} aria-label="Explorar Vila Lamour">
          <span className="hero-cta-silk" aria-hidden="true" />
          <span className="hero-cta-spotlight" aria-hidden="true" />
          <span className="hero-cta-text-window" aria-hidden="true">
            <span className="hero-cta-text-roll">
              <span className="hero-cta-label">Explorar <em>Vila Lamour</em></span>
              <span className="hero-cta-label hero-cta-label-hover">Explorar <em>Vila Lamour</em></span>
            </span>
          </span>
          <span className="hero-cta-icon" aria-hidden="true">
            <svg className="hero-cta-arrow hero-cta-arrow-current" viewBox="0 0 24 24" fill="none">
              <path d="M7 17 17 7M17 7H8M17 7v9" />
            </svg>
            <svg className="hero-cta-arrow hero-cta-arrow-next" viewBox="0 0 24 24" fill="none">
              <path d="M7 17 17 7M17 7H8M17 7v9" />
            </svg>
          </span>
        </a>
      </div>
    </div>
  );
}

function Index() {
  return (
    <>
      <div className="hero-scroll-scene">
        <section className="hero">
          <img className="hero-image" src={images.coast} alt="Cenário ilustrativo de hotel com varanda, piscina e vista para o mar" fetchPriority="high" />
          <ScrollFrameSequence />
          <div className="hero-content">
            <div className="eyebrow">Vila Lamour · O tempo é seu</div>
            <h1>Há lugares que fazem<br />o tempo <em>desacelerar.</em></h1>
            <p className="hero-description">Descubra uma nova forma de viver cada momento.</p>
            <HeroExploreButton />
          </div>
          <div className="hero-bottom">
            <a href="#conceito"><ArrowDown size={15} /> Permita-se descobrir</a>
            <span>Hospitalidade com alma</span>
            <span>Imagem ilustrativa</span>
          </div>
        </section>
      </div>
      <div className="search-band"><StaySearch /></div>
      <ConceptSection />
      <DestinationsSection />
      <ExperiencesSection />
      <AboutSection />
    </>
  );
}
