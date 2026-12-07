import { createFileRoute } from '@tanstack/react-router';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { StaySearch } from '@/components/hotel/stay-search';
import { ConceptSection, DestinationsSection, ExperiencesSection, AboutSection } from '@/components/hotel/sections';
import { images, pageHead } from '@/lib/hotel-content';
import { ScrollFrameSequence } from '@/components/hotel/scroll-frame-sequence';

export const Route = createFileRoute('/')({
  head: () => pageHead('O tempo é seu', 'Descubra a essência Vila Lamour. Hospitalidade, natureza e momentos que convidam a desacelerar.', images.coast),
  component: Index,
});
function Index() {
  return <><div className="hero-scroll-scene"><section className="hero"><img className="hero-image" src={images.coast} alt="Cenário ilustrativo de hotel com varanda, piscina e vista para o mar" fetchPriority="high"/><ScrollFrameSequence/><div className="hero-content"><div className="eyebrow">Vila Lamour · O tempo é seu</div><h1>Há lugares que fazem<br/>o tempo <em>desacelerar.</em></h1><p className="hero-description">Descubra uma nova forma de viver cada momento.</p><Button asChild variant="hero"><a href="#conceito">Descubra o Vila Lamour <ArrowRight/></a></Button></div><div className="hero-bottom"><a href="#conceito"><ArrowDown size={15}/> Permita-se descobrir</a><span>Hospitalidade com alma</span><span>Imagem ilustrativa</span></div></section></div><div className="search-band"><StaySearch/></div><ConceptSection/><DestinationsSection/><ExperiencesSection/><AboutSection/></>;
}
