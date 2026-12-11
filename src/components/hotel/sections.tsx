import { Link } from '@tanstack/react-router';
import { ArrowUpRight, ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { images } from '@/lib/hotel-content';
import { ExperienceScrollCard } from '@/components/hotel/experience-scroll-card';
export function ConceptSection() {
  return <section className="section-wrap concept" id="conceito"><div className="concept-photo" data-reveal><img className="image-cover" src={images.veranda} alt="Varanda acolhedora com tecidos naturais e vista para o mar" loading="lazy"/><div className="photo-caption">Uma pausa. Um novo olhar. · Imagem ilustrativa</div></div><div className="concept-copy" data-reveal><div className="eyebrow">A essência Vila Lamour</div><h2>Há viagens que<br/>continuam dentro<br/>da gente.</h2><p>No Vila Lamour, cada estadia é um convite para desacelerar, descobrir novos lugares e aproveitar o que realmente importa.</p><Button asChild variant="editorial"><Link to="/sobre">Conheça nossa essência <ArrowUpRight/></Link></Button><p className="signature">O tempo é seu.</p></div></section>;
}
export function DestinationsSection({ full = false }: { full?: boolean }) {
  return <section className="section-wrap destinations-section"><div className="section-heading" data-reveal><div><div className="eyebrow">Novos caminhos, novas memórias</div><h2 className="section-title">Encontre o seu lugar.</h2></div>{!full && <Button asChild variant="editorial"><Link to="/destinos">Explore os destinos <ArrowUpRight/></Link></Button>}</div><div className="destination-grid">{[{ title: 'Entre o azul e a calma', text: 'O horizonte como companhia.', image: images.coast }, { title: 'Um refúgio para sentir', text: 'A natureza convida a ficar.', image: images.wellness }].map(item => <Link to="/destinos" className="photo-link" key={item.title} data-reveal><img className="image-cover" src={item.image} alt={item.title + ' — cenário ilustrativo'} loading="lazy"/><div className="photo-link-copy"><span className="demo-label">Destino demonstrativo</span><h3>{item.title}</h3><p>{item.text}</p><ArrowUpRight className="photo-link-arrow" size={23}/></div></Link>)}</div><p className="demo-note">Cenários e fotografias ilustrativos. Os hotéis e destinos oficiais da rede serão apresentados em breve.</p></section>;
}
export function ExperiencesSection({ full = false }: { full?: boolean }) {
  return <section className="experience-band"><div className="experience-intro section-wrap"><div><div className="eyebrow">Viva com todos os sentidos</div><h2 className="section-title">Pequenos momentos.<br/>Grandes lembranças.</h2></div>{!full && <Button asChild variant="editorial"><Link to="/experiencias">Descubra as experiências <ArrowUpRight/></Link></Button>}</div><ExperienceScrollCard /></section>;
}
export function AboutSection({ full = false }: { full?: boolean }) {
  return <section className="section-wrap about-section" data-reveal><div className="eyebrow">Hospitalidade com alma</div><h2>Mais do que hospedagem.<br/>Uma forma de sentir o tempo.</h2><p>Hospitalidade é acolher. É abrir espaço para o conforto, para as descobertas e para os detalhes que tornam um momento especial. Essa é a essência que inspira o Vila Lamour.</p>{full ? <p>Um convite para estar presente, viver no seu ritmo e encontrar beleza nas pequenas coisas. Porque o tempo mais precioso é aquele que faz sentido para você.</p> : <Button asChild variant="editorial"><Link to="/sobre">Sobre o Vila Lamour <ArrowRight/></Link></Button>}</section>;
}
export function CoverHeading({ title, subtitle, image }: { title: string; subtitle: string; image: string }) {
  return <section className="cover-heading"><img className="image-cover" src={image} alt="Cenário ilustrativo de hospitalidade Vila Lamour" loading="eager" fetchPriority="high" decoding="async"/><div className="cover-heading-copy"><div className="eyebrow">Vila Lamour · O tempo é seu</div><h1>{title}</h1><p>{subtitle}</p></div></section>;
}
