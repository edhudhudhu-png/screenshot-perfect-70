import { useState, type FormEvent } from 'react';
import { ArrowRight, CalendarDays, ChevronDown, MapPin, Minus, Plus, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

type Stay = { destination: string; checkIn: string; checkOut: string };
const destinations = [
  { value: 'Vila Lamour · Serra & Vinhedos', title: 'Serra & Vinhedos', detail: 'Chalés privativos · Campos do Jordão' },
  { value: 'Vila Lamour · Costa Esmeralda', title: 'Costa Esmeralda', detail: 'Bangalôs frente mar · Santa Catarina' },
  { value: 'Vila Lamour · Vale Histórico', title: 'Vale Histórico', detail: 'Fazenda boutique & spa · Interior de SP' },
];

export function StaySearch({ id = 'stay' }: { id?: string }) {
  const [stay, setStay] = useState<Stay>({ destination: destinations[0].value, checkIn: '', checkOut: '' });
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [suites, setSuites] = useState(1);
  const [destinationOpen, setDestinationOpen] = useState(false);
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);
  const today = new Date();
  const minDate = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const update = (key: keyof Stay, value: string) => setStay(previous => ({ ...previous, [key]: value }));
  const format = (value: string) => value ? new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`)) : 'Não selecionado';
  const guestSummary = `${adults} ${adults === 1 ? 'adulto' : 'adultos'}${children ? ` · ${children} ${children === 1 ? 'criança' : 'crianças'}` : ''} · ${suites} ${suites === 1 ? 'suíte' : 'suítes'}`;
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setDestinationOpen(false); setGuestsOpen(false); setResultOpen(true); }
  const Counter = ({ label, hint, value, min, max, onChange }: { label: string; hint: string; value: number; min: number; max: number; onChange: (next: number) => void }) => <div className="stay-counter"><div><strong>{label}</strong><span>{hint}</span></div><div className="stay-counter-controls"><button type="button" aria-label={`Diminuir ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}><Minus size={13}/></button><output>{value}</output><button type="button" aria-label={`Aumentar ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}><Plus size={13}/></button></div></div>;
  return <>
    <form className="stay-search" onSubmit={submit}>
      <div className="search-field stay-destination-field">
        <label htmlFor={`${id}-destination-trigger`}><MapPin size={13}/> Destino</label>
        <button id={`${id}-destination-trigger`} type="button" className="stay-search-trigger" aria-expanded={destinationOpen} onClick={() => { setDestinationOpen(!destinationOpen); setGuestsOpen(false); }}>
          <span>{stay.destination}</span><ChevronDown size={15} className={destinationOpen ? 'is-rotated' : ''}/>
        </button>
        {destinationOpen && <div className="stay-search-popover destination-options"><span className="stay-popover-kicker">Selecione o refúgio</span>{destinations.map(destination => <button type="button" key={destination.value} className={stay.destination === destination.value ? 'selected' : ''} onClick={() => { update('destination', destination.value); setDestinationOpen(false); }}><strong>{destination.title}</strong><small>{destination.detail}</small></button>)}</div>}
      </div>
      <div className="search-field"><label htmlFor={`${id}-in`}><CalendarDays size={13}/> Check-in</label><input id={`${id}-in`} type="date" min={minDate} required value={stay.checkIn} onChange={e => { update('checkIn', e.target.value); if (stay.checkOut <= e.target.value) update('checkOut', ''); }}/></div>
      <div className="search-field"><label htmlFor={`${id}-out`}><CalendarDays size={13}/> Check-out</label><input id={`${id}-out`} type="date" required disabled={!stay.checkIn} min={stay.checkIn ? new Date(new Date(`${stay.checkIn}T12:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10) : minDate} value={stay.checkOut} onChange={e => update('checkOut', e.target.value)}/></div>
      <div className="search-field stay-guests-field">
        <label><Users size={13}/> Hóspedes</label>
        <button type="button" className="stay-search-trigger" aria-expanded={guestsOpen} onClick={() => { setGuestsOpen(!guestsOpen); setDestinationOpen(false); }}><span>{guestSummary}</span><ChevronDown size={15} className={guestsOpen ? 'is-rotated' : ''}/></button>
        {guestsOpen && <div className="stay-search-popover guests-options"><span className="stay-popover-kicker">Sua hospedagem</span><Counter label="Adultos" hint="A partir de 13 anos" value={adults} min={1} max={10} onChange={setAdults}/><Counter label="Crianças" hint="De 0 a 12 anos" value={children} min={0} max={6} onChange={setChildren}/><Counter label="Suítes" hint="Acomodações" value={suites} min={1} max={5} onChange={setSuites}/></div>}
      </div>
      <Button variant="hotel" type="submit">Pesquisar agora <ArrowRight size={15}/></Button>
    </form>
    <Dialog open={resultOpen} onOpenChange={setResultOpen}><DialogContent className="booking-dialog"><DialogTitle>O seu próximo momento.</DialogTitle><DialogDescription>Prévia da pesquisa · nenhuma reserva foi realizada.</DialogDescription><dl><dt>Destino</dt><dd>{stay.destination}</dd><dt>Check-in</dt><dd>{format(stay.checkIn)}</dd><dt>Check-out</dt><dd>{format(stay.checkOut)}</dd><dt>Hóspedes</dt><dd>{guestSummary}</dd></dl><p>Esta é uma experiência demonstrativa. A disponibilidade e o sistema de reservas serão integrados em uma próxima etapa.</p><Button variant="hotel" onClick={() => setResultOpen(false)}>Continuar explorando <ArrowRight/></Button></DialogContent></Dialog>
  </>;
}
