import coast from '@/assets/vila-coast.asset.json';
import veranda from '@/assets/vila-veranda.asset.json';
import wellness from '@/assets/vila-wellness.asset.json';
import dining from '@/assets/vila-dining.asset.json';
export const images = { coast: coast.url, veranda: veranda.url, wellness: wellness.url, dining: dining.url };
export const experiences = [
  { title: 'Descanso e bem-estar', text: 'Uma pausa para cuidar de você, no seu próprio ritmo.', image: images.wellness },
  { title: 'Gastronomia', text: 'Sabores que convidam a permanecer à mesa.', image: images.dining },
  { title: 'Natureza', text: 'A beleza de estar presente, perto do essencial.', image: images.coast },
  { title: 'Momentos especiais', text: 'Tempo de qualidade para o que realmente importa.', image: images.veranda },
];
export function pageHead(title: string, description: string, image: string) {
  return { meta: [{ title: `${title} | Vila Lamour` }, { name: 'description', content: description }, { property: 'og:title', content: `${title} | Vila Lamour` }, { property: 'og:description', content: description }, { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary_large_image' }, ...(image.startsWith('https://') ? [{ property: 'og:image', content: image }, { name: 'twitter:image', content: image }] : [])] };
}
