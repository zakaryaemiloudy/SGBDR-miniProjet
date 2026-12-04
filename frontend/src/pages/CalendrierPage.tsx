import { useEffect, useState } from 'react';
import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import api from '../api/client';

interface CalendarRow {
  id_activite: number;
  sigle_club: string;
  titre: string;
  date_debut: string;
  date_fin: string;
  code_salle?: string;
  statut_activite: string;
}

export function CalendrierPage() {
  const [events, setEvents] = useState<CalendarRow[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get<CalendarRow[]>('/activites/calendrier')
      .then((response) => setEvents(response.data))
      .catch(() => setError('Le calendrier ne peut pas être chargé.'));
  }, []);

  return (
    <div className="page-content">
      <header className="page-header"><div><p className="eyebrow">Dates & espaces</p><h1>Calendrier global</h1><p className="page-description">La programmation des activités de l'ENSET.</p></div></header>
      {error && <div className="inline-error" role="alert">{error}</div>}
      <section className="calendar-panel">
        <FullCalendar
          plugins={[dayGridPlugin, timeGridPlugin]}
          initialView="dayGridMonth"
          headerToolbar={{ left: 'prev,next today', center: 'title', right: 'dayGridMonth,timeGridWeek' }}
          events={events.map((item) => ({
            id: String(item.id_activite),
            title: `[${item.sigle_club}] ${item.titre}${item.code_salle ? ` (${item.code_salle})` : ''}`,
            start: item.date_debut,
            end: item.date_fin,
            backgroundColor: item.statut_activite === 'VALIDEE' ? '#2a7462' : '#d88942',
            borderColor: 'transparent',
          }))}
          height="auto"
        />
      </section>
    </div>
  );
}
