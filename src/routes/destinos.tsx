import { createFileRoute } from '@tanstack/react-router';
import { CoverHeading, DestinationsSection } from '@/components/hotel/sections';
import { StaySearch } from '@/components/hotel/stay-search';
import { images, pageHead } from '@/lib/hotel-content';
export const Route = createFileRoute('/destinos')({
  head: () => pageHead('Destinos', 'Explore os cenários ilustrativos de hospitalidade Vila Lamour. Um convite para encontrar o seu lugar.', images.coast),
  component: Destinations,
});
function Destinations() { return <><CoverHeading title="Seu próximo lugar." subtitle="Novos horizontes. O mesmo convite para desacelerar." image={images.coast}/><section className="destination-booking-section"><div className="destination-booking-heading"><span className="eyebrow">Sua próxima pausa começa aqui</span><h2>Encontre o seu refúgio.</h2><p>Escolha o destino, as datas e quem vai compartilhar esse momento.</p></div><StaySearch id="destinations"/></section><DestinationsSection full/></>; }