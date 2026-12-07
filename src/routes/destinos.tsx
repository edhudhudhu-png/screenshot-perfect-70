import { createFileRoute } from '@tanstack/react-router';
import { CoverHeading, DestinationsSection } from '@/components/hotel/sections';
import { images, pageHead } from '@/lib/hotel-content';
export const Route = createFileRoute('/destinos')({
  head: () => pageHead('Destinos', 'Explore os cenários ilustrativos de hospitalidade Vila Lamour. Um convite para encontrar o seu lugar.', images.coast),
  component: Destinations,
});
function Destinations() { return <><CoverHeading title="Seu próximo lugar." subtitle="Novos horizontes. O mesmo convite para desacelerar." image={images.coast}/><DestinationsSection full/></>; }