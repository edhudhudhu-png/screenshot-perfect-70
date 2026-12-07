import { createFileRoute } from '@tanstack/react-router';
import { CoverHeading, ExperiencesSection } from '@/components/hotel/sections';
import { images, pageHead } from '@/lib/hotel-content';
export const Route = createFileRoute('/experiencias')({
  head: () => pageHead('Experiências', 'Bem-estar, gastronomia, natureza e momentos especiais: conheça as inspirações da hospitalidade Vila Lamour.', images.dining),
  component: Experiences,
});
function Experiences() { return <><CoverHeading title="Viva o seu tempo." subtitle="Experiências que começam nos sentidos e ficam na memória." image={images.dining}/><ExperiencesSection full/></>; }