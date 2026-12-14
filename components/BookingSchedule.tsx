'use client';

import {useState} from 'react';
import {day, interval, type Form} from '@/lib/booking';

export function BookingSchedule({value, onChange, error}:{value:Form;onChange:(value:Form)=>void;error?:string}){
  const today = day();
  const [month,setMonth] = useState(() => day(value.date || undefined).startOf('month'));
  const requested = interval(value);
  const duration = requested ? (requested.endAt - requested.startAt) / 60000 : 0;
  return <div className="schedule-layout">
    <div className="request-calendar">
      <div className="calendar-month">
        <p aria-live="polite">{month.setLocale('fr').toFormat('LLLL yyyy')}</p>
        <div>
          <button type="button" aria-label="Mois précédent" disabled={month <= today.startOf('month')} onClick={() => setMonth(month.minus({months:1}))}>Préc.</button>
          <button type="button" aria-label="Mois suivant" onClick={() => setMonth(month.plus({months:1}))}>Suiv.</button>
        </div>
      </div>
      <div className="calendar-dates" role="group" aria-label="Choisir la date">
        {['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'].map(label => <span key={label} aria-hidden="true">{label}</span>)}
        {Array.from({length:month.weekday - 1}, (_,index) => <span key={`pad${index}`} aria-hidden="true"/>)}
        {Array.from({length:month.daysInMonth ?? 0}, (_,index) => {
          const date = month.plus({days:index});
          const iso = date.toISODate()!;
          return <button key={iso} type="button" disabled={date < today} aria-label={date.setLocale('fr').toFormat('cccc d LLLL yyyy')}
            aria-pressed={value.date === iso} aria-current={date.hasSame(today,'day') ? 'date' : undefined}
            onClick={() => onChange({...value,date:iso})}>{date.day}</button>;
        })}
      </div>
    </div>
    <div className="schedule-time">
      <h2>Horaires souhaités</h2>
      <label>Heure de début<input type="time" required value={value.start} onInput={e => onChange({...value,start:e.currentTarget.value})}/></label>
      <label>Heure de fin<input type="time" required value={value.end} onInput={e => onChange({...value,end:e.currentTarget.value})}/></label>
      <label className="check"><input type="checkbox" checked={value.nextDay} onChange={e => onChange({...value,nextDay:e.target.checked})}/> La fin est le lendemain</label>
      {duration > 0 && <p>Durée estimée&nbsp;: {Math.floor(duration/60)} h {duration%60 > 0 ? duration%60 : ''}</p>}
      <p className="hint">Heure de Tunis</p>
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  </div>;
}
