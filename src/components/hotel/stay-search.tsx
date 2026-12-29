import { useState, type FormEvent } from 'react';
import { ArrowRight, CalendarDays, ChevronDown, ChevronLeft, ChevronRight, MapPin, Minus, Plus, Users, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';

type Stay = { destination: string; checkIn: string; checkOut: string };
const defaultDestination = 'Vila Lamour · Cruzeiro do Oeste';
const weekdays = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
const monthFormatter = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' });
const dateFormatter = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', year: 'numeric', timeZone: 'UTC' });

function dateToInput(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function inputToDate(value: string) {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(year, month - 1, day);
}

function CalendarCheckIn({ value, onConfirm, onClose }: { value: string; onConfirm: (value: string) => void; onClose: () => void }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [draft, setDraft] = useState(value || '');
  const initial = value ? inputToDate(value) : today;
  const [view, setView] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));
  const [direction, setDirection] = useState(1);
  const [monthMotion, setMonthMotion] = useState(false);

  const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const selected = draft ? inputToDate(draft) : null;
  const isCurrentMonth = view.getFullYear() === today.getFullYear() && view.getMonth() === today.getMonth();
  const firstWeekday = new Date(view.getFullYear(), view.getMonth(), 1).getDay();
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const totalRows = Math.ceil((firstWeekday + daysInMonth) / 7);

  function changeMonth(delta: number) {
    const next = new Date(view.getFullYear(), view.getMonth() + delta, 1);
    if (next < new Date(today.getFullYear(), today.getMonth(), 1)) return;
    setDirection(delta);
    setMonthMotion(true);
    setView(next);
    window.setTimeout(() => setMonthMotion(false), 220);
  }

  function choosePreset(kind: 'today' | 'tomorrow' | 'friday') {
    const date = new Date(today);
    if (kind === 'tomorrow') date.setDate(date.getDate() + 1);
    if (kind === 'friday') {
      let daysUntilFriday = (5 - date.getDay() + 7) % 7;
      if (daysUntilFriday === 0) daysUntilFriday = 7;
      date.setDate(date.getDate() + daysUntilFriday);
    }
    setDraft(dateToInput(date));
    if (date.getMonth() !== view.getMonth() || date.getFullYear() !== view.getFullYear()) {
      setDirection(1);
      setMonthMotion(true);
      setView(new Date(date.getFullYear(), date.getMonth(), 1));
      window.setTimeout(() => setMonthMotion(false), 220);
    }
  }

  return (
    <div className="checkin-calendar" role="dialog" aria-label="Escolha a data de check-in">
      <div className="checkin-calendar__header">
        <div className="checkin-calendar__heading">
          <span className="checkin-calendar__eyebrow">Vila Lamour</span>
          <strong>Escolha seu check-in</strong>
          <span>Toque no dia de entrada</span>
        </div>
        <button type="button" className="checkin-calendar__close" onClick={onClose} aria-label="Fechar calendário"><X size={16}/></button>
        <div className={`checkin-calendar__selected ${draft ? 'has-date' : ''}`}>
          <span>Data de check-in</span>
          <strong>{selected ? dateFormatter.format(new Date(`${draft}T12:00:00Z`)) : 'Escolher data'}</strong>
        </div>
      </div>

      <div className="checkin-calendar__body">
        <div className="checkin-calendar__presets">
          <button type="button" onClick={() => choosePreset('today')} className={draft === dateToInput(today) ? 'is-active' : ''}>Hoje</button>
          <button type="button" onClick={() => choosePreset('tomorrow')} className={draft === dateToInput(new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)) ? 'is-active' : ''}>Amanhã</button>
          <button type="button" onClick={() => choosePreset('friday')}>Próxima sexta</button>
        </div>

        <div className="checkin-calendar__month-nav">
          <button type="button" onClick={() => changeMonth(-1)} disabled={isCurrentMonth} aria-label="Mês anterior"><ChevronLeft size={17}/></button>
          <h3>{monthFormatter.format(view)}</h3>
          <button type="button" onClick={() => changeMonth(1)} aria-label="Próximo mês"><ChevronRight size={17}/></button>
        </div>

        <div className={`checkin-calendar__grid ${monthMotion ? (direction > 0 ? 'slide-next' : 'slide-prev') : ''}`} key={`${view.getFullYear()}-${view.getMonth()}`}>
          {weekdays.map((day, index) => <span className={index === 0 || index === 6 ? 'weekend' : ''} key={day}>{day}</span>)}
          {Array.from({ length: firstWeekday }, (_, index) => <span className="empty-day" key={`empty-${index}`} aria-hidden="true"/>)}
          {Array.from({ length: daysInMonth }, (_, index) => {
            const day = index + 1;
            const date = new Date(view.getFullYear(), view.getMonth(), day);
            const disabled = date < today;
            const isSelected = selected ? sameDay(date, selected) : false;
            const isToday = sameDay(date, today);
            return <button key={day} type="button" disabled={disabled} aria-pressed={isSelected} aria-label={dateFormatter.format(new Date(dateToInput(date) + 'T12:00:00Z'))} className={[`day-${day}`, isSelected ? 'is-selected' : '', isToday ? 'is-today' : '', disabled ? 'is-past' : ''].filter(Boolean).join(' ')} onClick={() => setDraft(dateToInput(date))}>{day}</button>;
          })}
          {Array.from({ length: totalRows * 7 - firstWeekday - daysInMonth }, (_, index) => <span className="empty-day" key={`tail-${index}`} aria-hidden="true"/>)}
        </div>

        <div className="checkin-calendar__legend">
          <span><i className="selected-dot"/> Check-in selecionado</span>
          <span><i className="today-dot"/> Hoje</span>
        </div>
      </div>

      <div className="checkin-calendar__footer">
        <button type="button" className="checkin-calendar__clear" onClick={() => setDraft('')}>Limpar</button>
        <button type="button" className="checkin-calendar__confirm" disabled={!draft} onClick={() => { onConfirm(draft); onClose(); }}>Confirmar check-in <ArrowRight size={14}/></button>
      </div>
    </div>
  );
}

function CalendarCheckOut({ value, checkIn, onConfirm, onClose }: { value: string; checkIn: string; onConfirm: (value: string) => void; onClose: () => void }) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const checkInDate = inputToDate(checkIn);
  const minDate = new Date(checkInDate);
  minDate.setDate(minDate.getDate() + 1);
  const baseDate = checkInDate > today ? checkInDate : today;
  const [draft, setDraft] = useState(value || '');
  const initial = value ? inputToDate(value) : minDate;
  const [view, setView] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));
  const [direction, setDirection] = useState(1);
  const [monthMotion, setMonthMotion] = useState(false);

  const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
  const selected = draft ? inputToDate(draft) : null;
  const minMonth = new Date(minDate.getFullYear(), minDate.getMonth(), 1);
  const isMinMonth = view.getFullYear() === minMonth.getFullYear() && view.getMonth() === minMonth.getMonth();
  const firstWeekday = new Date(view.getFullYear(), view.getMonth(), 1).getDay();
  const daysInMonth = new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate();
  const totalRows = Math.ceil((firstWeekday + daysInMonth) / 7);

  function changeMonth(delta: number) {
    const next = new Date(view.getFullYear(), view.getMonth() + delta, 1);
    if (next < minMonth) return;
    setDirection(delta);
    setMonthMotion(true);
    setView(next);
    window.setTimeout(() => setMonthMotion(false), 220);
  }

  function choosePreset(kind: 'tomorrow' | 'plus3' | 'sunday') {
    const date = new Date(baseDate);
    if (kind === 'tomorrow') date.setDate(date.getDate() + 1);
    if (kind === 'plus3') date.setDate(date.getDate() + 3);
    if (kind === 'sunday') {
      const daysUntilSunday = (7 - date.getDay()) % 7 || 7;
      date.setDate(date.getDate() + daysUntilSunday);
    }
    if (date < minDate) date.setTime(minDate.getTime());
    setDraft(dateToInput(date));
    if (date.getMonth() !== view.getMonth() || date.getFullYear() !== view.getFullYear()) {
      setDirection(1);
      setMonthMotion(true);
      setView(new Date(date.getFullYear(), date.getMonth(), 1));
      window.setTimeout(() => setMonthMotion(false), 220);
    }
  }

  return (
    <div className="checkin-calendar" role="dialog" aria-label="Escolha a data de check-out">
      <div className="checkin-calendar__header">
        <div className="checkin-calendar__heading">
          <span className="checkin-calendar__eyebrow">Vila Lamour</span>
          <strong>Escolha seu check-out</strong>
          <span>Toque no dia de saída</span>
        </div>
        <button type="button" className="checkin-calendar__close" onClick={onClose} aria-label="Fechar calendário"><X size={16}/></button>
        <div className={`checkin-calendar__selected ${draft ? 'has-date' : ''}`}>
          <span>Data de check-out</span>
          <strong>{selected ? dateFormatter.format(new Date(`${draft}T12:00:00Z`)) : 'Escolher data'}</strong>
        </div>
      </div>

      <div className="checkin-calendar__body">
        <div className="checkin-calendar__presets">
          <button type="button" onClick={() => choosePreset('tomorrow')} className={draft === dateToInput(new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + 1)) ? 'is-active' : ''}>Amanhã</button>
          <button type="button" onClick={() => choosePreset('plus3')} className={draft === dateToInput(new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + 3)) ? 'is-active' : ''}>+3 dias</button>
          <button type="button" onClick={() => choosePreset('sunday')}>Próximo domingo</button>
        </div>

        <div className="checkin-calendar__month-nav">
          <button type="button" onClick={() => changeMonth(-1)} disabled={isMinMonth} aria-label="Mês anterior"><ChevronLeft size={17}/></button>
          <h3>{monthFormatter.format(view)}</h3>
          <button type="button" onClick={() => changeMonth(1)} aria-label="Próximo mês"><ChevronRight size={17}/></button>
        </div>

        <div className={`checkin-calendar__grid ${monthMotion ? (direction > 0 ? 'slide-next' : 'slide-prev') : ''}`} key={`${view.getFullYear()}-${view.getMonth()}`}>
          {weekdays.map((day, index) => <span className={index === 0 || index === 6 ? 'weekend' : ''} key={day}>{day}</span>)}
          {Array.from({ length: firstWeekday }, (_, index) => <span className="empty-day" key={`empty-${index}`} aria-hidden="true"/>)}
          {Array.from({ length: daysInMonth }, (_, index) => {
            const day = index + 1;
            const date = new Date(view.getFullYear(), view.getMonth(), day);
            const disabled = date < minDate;
            const isSelected = selected ? sameDay(date, selected) : false;
            const isToday = sameDay(date, today);
            return <button key={day} type="button" disabled={disabled} aria-pressed={isSelected} aria-label={dateFormatter.format(new Date(dateToInput(date) + 'T12:00:00Z'))} className={[`day-${day}`, isSelected ? 'is-selected' : '', isToday ? 'is-today' : '', disabled ? 'is-past' : ''].filter(Boolean).join(' ')} onClick={() => setDraft(dateToInput(date))}>{day}</button>;
          })}
          {Array.from({ length: totalRows * 7 - firstWeekday - daysInMonth }, (_, index) => <span className="empty-day" key={`tail-${index}`} aria-hidden="true"/>)}
        </div>

        <div className="checkin-calendar__legend">
          <span><i className="selected-dot"/> Check-out selecionado</span>
          <span><i className="today-dot"/> Hoje</span>
        </div>
      </div>

      <div className="checkin-calendar__footer">
        <button type="button" className="checkin-calendar__clear" onClick={() => setDraft('')}>Limpar</button>
        <button type="button" className="checkin-calendar__confirm" disabled={!draft || draft <= checkIn} onClick={() => { onConfirm(draft); onClose(); }}>Confirmar check-out <ArrowRight size={14}/></button>
      </div>
    </div>
  );
}

export function StaySearch({ id = 'stay' }: { id?: string }) {
  const [stay, setStay] = useState<Stay>({ destination: defaultDestination, checkIn: '', checkOut: '' });
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [suites, setSuites] = useState(1);
  const [guestsOpen, setGuestsOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [checkOutCalendarOpen, setCheckOutCalendarOpen] = useState(false);
  const [resultOpen, setResultOpen] = useState(false);
  const today = new Date();
  const minDate = dateToInput(today);
  const update = (key: keyof Stay, value: string) => setStay(previous => ({ ...previous, [key]: value }));
  const format = (value: string) => value ? dateFormatter.format(new Date(`${value}T12:00:00Z`)) : 'Não selecionado';
  const guestSummary = `${adults} ${adults === 1 ? 'adulto' : 'adultos'}${children ? ` · ${children} ${children === 1 ? 'criança' : 'crianças'}` : ''} · ${suites} ${suites === 1 ? 'suíte' : 'suítes'}`;
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); setGuestsOpen(false); setResultOpen(true); }
  const Counter = ({ label, hint, value, min, max, onChange }: { label: string; hint: string; value: number; min: number; max: number; onChange: (next: number) => void }) => <div className="stay-counter"><div><strong>{label}</strong><span>{hint}</span></div><div className="stay-counter-controls"><button type="button" aria-label={`Diminuir ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}><Minus size={13}/></button><output>{value}</output><button type="button" aria-label={`Aumentar ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + 1))}><Plus size={13}/></button></div></div>;
  return <>
    <form className="stay-search" onSubmit={submit}>
      <div className="search-field stay-destination-field">
        <label htmlFor={`${id}-destination-trigger`}><MapPin size={13}/> Destino</label>
        <div id={`${id}-destination-trigger`} className="stay-search-trigger stay-destination-value">
          <span>{stay.destination}</span>
        </div>
      </div>
      <div className="search-field stay-checkin-field">
        <label htmlFor={`${id}-in-trigger`}><CalendarDays size={13}/> Check-in</label>
        <button id={`${id}-in-trigger`} type="button" className="stay-search-trigger stay-date-trigger" aria-expanded={calendarOpen} onClick={() => { setGuestsOpen(false); setCheckOutCalendarOpen(false); setCalendarOpen(!calendarOpen); }}>
          <span>{stay.checkIn ? format(stay.checkIn) : 'Escolher data'}</span><ChevronDown size={15} className={calendarOpen ? 'is-rotated' : ''}/>
        </button>
        {calendarOpen && <CalendarCheckIn value={stay.checkIn} onConfirm={value => { update('checkIn', value); if (stay.checkOut && stay.checkOut <= value) update('checkOut', ''); }} onClose={() => setCalendarOpen(false)}/>}
      </div>
      <div className="search-field stay-checkout-field">
        <label htmlFor={`${id}-out-trigger`}><CalendarDays size={13}/> Check-out</label>
        <button id={`${id}-out-trigger`} type="button" className="stay-search-trigger stay-date-trigger" aria-expanded={checkOutCalendarOpen} disabled={!stay.checkIn} onClick={() => { setGuestsOpen(false); setCalendarOpen(false); setCheckOutCalendarOpen(!checkOutCalendarOpen); }}>
          <span>{stay.checkOut ? format(stay.checkOut) : 'Escolher data'}</span><ChevronDown size={15} className={checkOutCalendarOpen ? 'is-rotated' : ''}/>
        </button>
        {checkOutCalendarOpen && stay.checkIn && <CalendarCheckOut value={stay.checkOut} checkIn={stay.checkIn} onConfirm={value => update('checkOut', value)} onClose={() => setCheckOutCalendarOpen(false)}/>}
      </div>
      <div className="search-field stay-guests-field">
        <label><Users size={13}/> Hóspedes</label>
        <button type="button" className="stay-search-trigger" aria-expanded={guestsOpen} onClick={() => { setCalendarOpen(false); setCheckOutCalendarOpen(false); setGuestsOpen(!guestsOpen); }}><span>{guestSummary}</span><ChevronDown size={15} className={guestsOpen ? 'is-rotated' : ''}/></button>
        {guestsOpen && <div className="stay-search-popover guests-options"><span className="stay-popover-kicker">Sua hospedagem</span><Counter label="Adultos" hint="A partir de 13 anos" value={adults} min={1} max={10} onChange={setAdults}/><Counter label="Crianças" hint="De 0 a 12 anos" value={children} min={0} max={6} onChange={setChildren}/><Counter label="Suítes" hint="Acomodações" value={suites} min={1} max={5} onChange={setSuites}/></div>}
      </div>
      <Button variant="hotel" type="submit">Pesquisar agora <ArrowRight size={15}/></Button>
    </form>
    <Dialog open={resultOpen} onOpenChange={setResultOpen}><DialogContent className="booking-dialog"><DialogTitle>O seu próximo momento.</DialogTitle><DialogDescription>Prévia da pesquisa · nenhuma reserva foi realizada.</DialogDescription><dl><dt>Destino</dt><dd>{stay.destination}</dd><dt>Check-in</dt><dd>{format(stay.checkIn)}</dd><dt>Check-out</dt><dd>{format(stay.checkOut)}</dd><dt>Hóspedes</dt><dd>{guestSummary}</dd></dl><p>Esta é uma experiência demonstrativa. A disponibilidade e o sistema de reservas serão integrados em uma próxima etapa.</p><Button variant="hotel" onClick={() => setResultOpen(false)}>Continuar explorando <ArrowRight/></Button></DialogContent></Dialog>
  </>;
}
