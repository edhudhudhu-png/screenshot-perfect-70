import { useState, type FormEvent } from 'react';
import { ArrowRight, CalendarDays, MapPin, Users } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

type Stay = { destination: string; checkIn: string; checkOut: string; guests: string };
export function StaySearch({ id = 'stay' }: { id?: string }) {
  const [stay, setStay] = useState<Stay>({ destination: 'Destino demonstrativo', checkIn: '', checkOut: '', guests: '2' });
  const [open, setOpen] = useState(false);
  const now = new Date();
  const minDate = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const update = (key: keyof Stay, value: string) => setStay(previous => ({ ...previous, [key]: value }));
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setOpen(true); }
  const format = (value: string) => new Intl.DateTimeFormat('pt-BR', { timeZone: 'UTC' }).format(new Date(`${value}T12:00:00Z`));
  return <><form className="stay-search" onSubmit={submit}>
    <div className="search-field"><label htmlFor={`${id}-destination`}><MapPin size={12} /> Destino</label><select id={`${id}-destination`} value={stay.destination} onChange={e => update('destination', e.target.value)}><option>Destino demonstrativo</option></select></div>
    <div className="search-field"><label htmlFor={`${id}-in`}><CalendarDays size={12} /> Check-in</label><input id={`${id}-in`} type="date" min={minDate} required aria-label="Check-in" value={stay.checkIn} onChange={e => { update('checkIn', e.target.value); if (stay.checkOut <= e.target.value) update('checkOut', ''); }} /></div>
    <div className="search-field"><label htmlFor={`${id}-out`}><CalendarDays size={12} /> Check-out</label><input id={`${id}-out`} type="date" required aria-label="Check-out" disabled={!stay.checkIn} min={stay.checkIn ? new Date(new Date(`${stay.checkIn}T12:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10) : minDate} value={stay.checkOut} onChange={e => update('checkOut', e.target.value)} /></div>
    <div className="search-field"><label htmlFor={`${id}-guests`}><Users size={12} /> Hóspedes</label><select id={`${id}-guests`} value={stay.guests} onChange={e => update('guests', e.target.value)}>{[1,2,3,4,5,6,7,8].map(n => <option key={n} value={n}>{n} {n === 1 ? 'hóspede' : 'hóspedes'}</option>)}</select></div>
    <Button variant="hotel" type="submit">Pesquisar agora <ArrowRight size={14}/></Button>
  </form><Dialog open={open} onOpenChange={setOpen}><DialogContent className="booking-dialog"><DialogTitle>O seu próximo momento.</DialogTitle><DialogDescription>Prévia de pesquisa · nenhuma reserva foi realizada.</DialogDescription>{stay.checkIn && stay.checkOut && <dl><dt>Destino</dt><dd>{stay.destination}</dd><dt>Check-in</dt><dd>{format(stay.checkIn)}</dd><dt>Check-out</dt><dd>{format(stay.checkOut)}</dd><dt>Hóspedes</dt><dd>{stay.guests}</dd></dl>}<p>Esta é uma experiência demonstrativa. Os hotéis, a disponibilidade e o sistema de reservas serão integrados em uma próxima etapa.</p><Button variant="hotel" onClick={() => setOpen(false)}>Continuar explorando <ArrowRight/></Button></DialogContent></Dialog></>;
}
