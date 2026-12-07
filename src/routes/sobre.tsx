import { createFileRoute } from '@tanstack/react-router';
import { CoverHeading, AboutSection, ConceptSection } from '@/components/hotel/sections';
import { images, pageHead } from '@/lib/hotel-content';
export const Route = createFileRoute('/sobre')({
  head: () => pageHead('Nossa essência', 'Conheça a filosofia Vila Lamour: acolhimento, conforto e atenção aos detalhes. O tempo é seu.', images.veranda),
  component: About,
});
function About() { return <><CoverHeading title="Hospitalidade com alma." subtitle="O cuidado nos detalhes. A beleza de estar presente." image={images.veranda}/><AboutSection full/><ConceptSection/></>; }