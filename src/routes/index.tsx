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
  return (
    <div className="hero-explore-cta">
      <a className="explore-pill" href="#conceito" aria-label="Explorar Vila Lamour">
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
