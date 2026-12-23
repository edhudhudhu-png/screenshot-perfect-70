import { useEffect, useRef } from 'react';
import { createFileRoute } from '@tanstack/react-router';
import { StaySearch } from '@/components/hotel/stay-search';
import { ConceptSection, DestinationsSection, ExperiencesSection, AboutSection } from '@/components/hotel/sections';
import { pageHead } from '@/lib/hotel-content';
import { ScrollFrameSequence } from '@/components/hotel/scroll-frame-sequence';

export const Route = createFileRoute('/')({
  head: () => pageHead('O tempo é seu', 'Descubra a essência Vila Lamour. Hospitalidade, natureza e momentos que convidam a desacelerar.', ''),
  component: Index,
});

function HeroExploreButton() {
  const handleExplore = (event: React.MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById("conceito");
    if (!target) return;

    event.preventDefault();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (reduceMotion) {
      target.scrollIntoView({ behavior: "auto", block: "start" });
    } else {
      const startY = window.scrollY;
      const targetY = target.getBoundingClientRect().top + startY;
      const distance = targetY - startY;
      const duration = 1900;
      let startTime: number | null = null;

      const animateScroll = (time: number) => {
        if (startTime === null) startTime = time;
        const progress = Math.min((time - startTime) / duration, 1);
        // Smooth ease-in-out, like a deliberate, natural page scroll.
        const eased = progress < 0.5
          ? 4 * progress * progress * progress
          : 1 - Math.pow(-2 * progress + 2, 3) / 2;

        window.scrollTo(0, startY + distance * eased);
        if (progress < 1) {
          window.requestAnimationFrame(animateScroll);
        } else {
          window.history.replaceState(null, "", "#conceito");
        }
      };

      window.requestAnimationFrame(animateScroll);
    }
  };

  return (
    <div className="hero-explore-cta">
      <a className="explore-pill" href="#conceito" onClick={handleExplore} aria-label="Explorar Vila Lamour">
        <span className="explore-pill__viewport" aria-hidden="true">
          <span className="explore-pill__track">
            <span className="explore-pill__row">
              <span className="explore-pill__prefix">Explorar</span>
              <span className="explore-pill__serif">Vila Lamour</span>
            </span>
            <span className="explore-pill__row" aria-hidden="true">
              <span className="explore-pill__prefix">Explorar</span>
              <span className="explore-pill__serif">Vila Lamour</span>
            </span>
          </span>
        </span>
        <span className="explore-pill__icon" aria-hidden="true">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M7 17L17 7" />
            <path d="M7 7h10v10" />
          </svg>
        </span>
      </a>
    </div>
  );
}

function Index() {
  return (
    <>
      <div className="hero-scroll-scene">
        <section className="hero">
          <ScrollFrameSequence />
          <div className="hero-content">
            <div className="eyebrow">Vila Lamour · O tempo é seu</div>
            <h1>Há lugares que fazem<br />o tempo <em>desacelerar.</em></h1>
            <p className="hero-description">Descubra uma nova forma de viver cada momento.</p>
            <HeroExploreButton />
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
