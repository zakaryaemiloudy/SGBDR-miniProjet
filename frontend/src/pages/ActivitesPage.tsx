import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Archive, Award, CheckCircle, FileText, History, Plus, Printer, RotateCcw, XCircle } from 'lucide-react';
import api from '../api/client';
import type { Activite, Club, Salle } from '../types';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';

interface HistoryRow {
  idHistorique: number;
  ancienStatut: string | null;
  nouveauStatut: string;
  commentaire?: string;
  dateChangement: string;
}

interface BilanForm {
  nbParticipantsReels: number;
  budgetReel: number;
  prixObtenus: string;
  resumeDeroulement: string;
  recommandations: string;
}

interface ReservationRow {
  salle?: { nomSalle: string; codeSalle: string };
}

interface ReservationPeriod {
  dateDebut: string;
  dateFin: string;
}

interface ActivityForm {
  titre: string;
  typeActivite: string;
  description: string;
  objectifs: string;
  dateDebut: string;
  dateFin: string;
  budgetEstime: number;
  publicCible: string;
  idClub: string;
  idSalle: string;
  afficheUrl: string;
}

const initialActivityForm: ActivityForm = {
  titre: '', typeActivite: 'CONFERENCE', description: '', objectifs: '', dateDebut: '', dateFin: '',
  budgetEstime: 0, publicCible: 'Tous les étudiants', idClub: '', idSalle: '', afficheUrl: '',
};
const initialBilanForm: BilanForm = { nbParticipantsReels: 0, budgetReel: 0, prixObtenus: '', resumeDeroulement: '', recommandations: '' };
const OPENING_MINUTE = 8 * 60;
const CLOSING_MINUTE = 20 * 60;
const SLOT_STEP_MINUTES = 30;
const RESERVATION_DURATIONS = [
  { minutes: 30, label: '30 minutes' },
  { minutes: 60, label: '1 heure' },
  { minutes: 90, label: '1 h 30' },
  { minutes: 120, label: '2 heures' },
  { minutes: 180, label: '3 heures' },
  { minutes: 240, label: '4 heures' },
  { minutes: 360, label: '6 heures' },
  { minutes: 480, label: '8 heures' },
  { minutes: 720, label: '12 heures' },
  { minutes: 1440, label: '1 jour' },
  { minutes: 2880, label: '2 jours' },
  { minutes: 4320, label: '3 jours' },
  { minutes: 5760, label: '4 jours' },
  { minutes: 7200, label: '5 jours' },
  { minutes: 8640, label: '6 jours' },
  { minutes: 10080, label: '7 jours' },
];

function localDateString(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatLocalDateTime(date: string, time: string) {
  return `${date}T${time}:00`;
}

function addMinutes(dateTime: string, minutes: number) {
  const date = new Date(dateTime);
  date.setMinutes(date.getMinutes() + minutes);
  const day = localDateString(date);
  const hours = String(date.getHours()).padStart(2, '0');
  const remainingMinutes = String(date.getMinutes()).padStart(2, '0');
  return `${day}T${hours}:${remainingMinutes}:00`;
}

function formatTime(minutes: number) {
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function ActivitesPage() {
  const { user } = useAuth();
  const [activites, setActivites] = useState<Activite[]>([]);
  const [clubs, setClubs] = useState<Club[]>([]);
  const [managedClubIds, setManagedClubIds] = useState<number[]>([]);
  const [registeredActivityIds, setRegisteredActivityIds] = useState<number[]>([]);
  const [salles, setSalles] = useState<Salle[]>([]);
  const [availabilityDate, setAvailabilityDate] = useState(() => localDateString(new Date()));
  const [busyPeriods, setBusyPeriods] = useState<ReservationPeriod[]>([]);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(60);
  const [showForm, setShowForm] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [historique, setHistorique] = useState<HistoryRow[] | null>(null);
  const [bilanModalAct, setBilanModalAct] = useState<Activite | null>(null);
  const [existingBilan, setExistingBilan] = useState<BilanForm | null>(null);
  const [bilanForm, setBilanForm] = useState<BilanForm>(initialBilanForm);
  const [authDocAct, setAuthDocAct] = useState<Activite | null>(null);
  const [authDocSalles, setAuthDocSalles] = useState<ReservationRow[]>([]);
  const [form, setForm] = useState<ActivityForm>(initialActivityForm);

  const isResponsible = user?.roleSysteme === 'RESPONSABLE_VIE_ESTUDIANTINE';
  const isAdministration = user?.roleSysteme === 'ADMINISTRATION';
  const isSponsor = user?.roleSysteme === 'PARRAIN_MARRAINE';
  const isStudent = user?.roleSysteme === 'ETUDIANT';
  const canPropose = isResponsible || user?.roleSysteme === 'PRESIDENT_CLUB' || user?.roleSysteme === 'PRESIDENT_ADE';
  const canSeeHistory = canPropose || isSponsor;

  const loadData = async () => {
    try {
      const [activityResponse, clubResponse, roomResponse] = await Promise.all([
        api.get<Activite[]>('/activites'), api.get<Club[]>('/clubs'), api.get<Salle[]>('/salles'),
      ]);
      setActivites(activityResponse.data);
      setClubs(clubResponse.data);
      setSalles(roomResponse.data);
      if (user?.roleSysteme === 'RESPONSABLE_VIE_ESTUDIANTINE' || user?.roleSysteme === 'PRESIDENT_ADE' || user?.roleSysteme === 'PRESIDENT_CLUB') {
        const managedResponse = await api.get<number[]>('/clubs/mes-entites');
        setManagedClubIds(managedResponse.data);
      } else {
        setManagedClubIds([]);
      }
      setError('');
    } catch {
      setError('Les données des activités ne peuvent pas être chargées.');
    }
  };

  useEffect(() => { void loadData(); }, []);

  useEffect(() => {
    if (!form.idSalle || !availabilityDate) {
      setBusyPeriods([]);
      setAvailabilityError('');
      return;
    }
    let active = true;
    setAvailabilityLoading(true);
    setAvailabilityError('');
    setBusyPeriods([]);
    const rangeStart = formatLocalDateTime(availabilityDate, formatTime(OPENING_MINUTE));
    const rangeEnd = addMinutes(formatLocalDateTime(availabilityDate, formatTime(CLOSING_MINUTE)), durationMinutes);
    api.get<ReservationPeriod[]>(`/salles/${form.idSalle}/disponibilites`, {
      params: { debut: rangeStart, fin: rangeEnd },
    })
      .then((response) => {
        if (active) setBusyPeriods(response.data);
      })
      .catch(() => {
        if (active) setAvailabilityError('Les créneaux libres ne peuvent pas être chargés.');
      })
      .finally(() => {
        if (active) setAvailabilityLoading(false);
      });
    return () => { active = false; };
  }, [form.idSalle, availabilityDate, durationMinutes]);

  const availableStartTimes = (() => {
    if (!form.idSalle || !availabilityDate) return [];
    const now = new Date();
    return Array.from({ length: Math.ceil((CLOSING_MINUTE - OPENING_MINUTE) / SLOT_STEP_MINUTES) }, (_, index) => OPENING_MINUTE + index * SLOT_STEP_MINUTES)
      .filter((startMinute) => {
        const start = new Date(formatLocalDateTime(availabilityDate, formatTime(startMinute)));
        const end = new Date(start.getTime() + durationMinutes * 60_000);
        if (localDateString(now) === availabilityDate && start <= now) return false;
        return !busyPeriods.some((period) => start < new Date(period.dateFin) && end > new Date(period.dateDebut));
      })
      .map(formatTime);
  })();

  const handlePosterUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const data = new FormData();
    data.append('file', file);
    try {
      const response = await api.post<{ url: string }>('/files/upload/posters', data);
      setForm((current) => ({ ...current, afficheUrl: response.data.url }));
    } catch {
      setError('L’affiche n’a pas pu être téléversée.');
    }
  };

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError('');
    setNotice('');
    const selectedTime = form.dateDebut
      ? `${String(new Date(form.dateDebut).getHours()).padStart(2, '0')}:${String(new Date(form.dateDebut).getMinutes()).padStart(2, '0')}`
      : '';
    if (form.idSalle && (availabilityLoading || availabilityError || !form.dateDebut || !form.dateFin || !availableStartTimes.includes(selectedTime))) {
      setError('Choisissez un créneau libre pour toute la durée de la réservation.');
      return;
    }
    setBusy(true);
    try {
      const response = await api.post<Activite>('/activites', {
        ...form, idClub: Number(form.idClub), idSalle: form.idSalle ? Number(form.idSalle) : null,
      });
      if (form.afficheUrl) await api.put(`/activites/${response.data.idActivite}`, { afficheUrl: form.afficheUrl });
      setShowForm(false);
      setForm(initialActivityForm);
      await loadData();
    } catch (requestError) {
      const responseError = requestError as { response?: { data?: { error?: string } } };
      setError(responseError.response?.data?.error || 'Erreur lors de la soumission.');
    } finally {
      setBusy(false);
    }
  };

  const selectRoomSlot = (startTime: string) => {
    const dateDebut = formatLocalDateTime(availabilityDate, startTime);
    setForm((current) => ({
      ...current,
      dateDebut,
      dateFin: addMinutes(dateDebut, durationMinutes),
    }));
  };

  const changeReservationDate = (date: string) => {
    setAvailabilityDate(date);
    setForm((current) => ({ ...current, dateDebut: '', dateFin: '' }));
  };

  const changeReservationDuration = (minutes: number) => {
    setDurationMinutes(minutes);
    setForm((current) => ({ ...current, dateDebut: '', dateFin: '' }));
  };

  const handleValidate = async (id: number, decision: 'VALIDEE' | 'REJETEE' | 'DEMANDE_MODIFICATION') => {
    const commentaire = window.prompt(`Commentaire administratif (${decision}) :`);
    if (commentaire === null) return;
    try {
      await api.post(`/activites/${id}/valider`, { decision, commentaire });
      await loadData();
    } catch (requestError) {
      const responseError = requestError as { response?: { data?: { error?: string } } };
      setError(responseError.response?.data?.error || 'La décision n’a pas pu être enregistrée.');
    }
  };

  const handleSponsorOpinion = async (id: number, avis: 'FAVORABLE' | 'DEFAVORABLE') => {
    const commentaire = window.prompt(`Commentaire pour l'avis ${avis.toLowerCase()} :`) ?? '';
    try {
      await api.post(`/activites/${id}/avis-parrain`, { avis, commentaire });
      await loadData();
    } catch {
      setError('L’avis du parrain n’a pas pu être enregistré.');
    }
  };

  const handleRegister = async (id: number) => {
    try {
      await api.post(`/activites/${id}/inscrire`);
      setRegisteredActivityIds((ids) => [...ids, id]);
      setError('');
      setNotice('Inscription enregistrée.');
    } catch {
      setError('L’inscription n’a pas pu être enregistrée.');
    }
  };

  const handleResubmit = async (activity: Activite) => {
    const description = window.prompt('Mettre à jour la description suite aux remarques :', activity.description);
    if (description === null) return;
    try {
      await api.put(`/activites/${activity.idActivite}`, { description, statut: 'SOUMISE' });
      await loadData();
    } catch {
      setError('La proposition corrigée n’a pas pu être soumise.');
    }
  };

  const openBilanModal = async (activity: Activite) => {
    setBilanModalAct(activity);
    setExistingBilan(null);
    setBilanForm(initialBilanForm);
    try {
      const response = await api.get<BilanForm | null>(`/activites/${activity.idActivite}/bilan`);
      setExistingBilan(response.data || null);
    } catch {
      setError('Le bilan ne peut pas être chargé.');
      setBilanModalAct(null);
    }
  };

  const handleSaveBilan = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!bilanModalAct) return;
    try {
      await api.post(`/activites/${bilanModalAct.idActivite}/bilan`, bilanForm);
      setBilanModalAct(null);
      await loadData();
    } catch {
      setError('Le bilan n’a pas pu être enregistré.');
    }
  };

  const handleArchive = async (id: number) => {
    if (!window.confirm('Archiver définitivement cette activité réalisée ?')) return;
    try {
      await api.post(`/activites/${id}/archiver`);
      await loadData();
    } catch {
      setError('L’activité n’a pas pu être archivée.');
    }
  };

  const openAuthDocument = async (activity: Activite) => {
    try {
      const response = await api.get<ReservationRow[]>(`/activites/${activity.idActivite}/reservations`);
      setAuthDocSalles(response.data);
      setAuthDocAct(activity);
    } catch {
      setError('Les informations de réservation ne peuvent pas être chargées.');
    }
  };

  const viewHistory = async (id: number) => {
    try {
      const response = await api.get<HistoryRow[]>(`/activites/${id}/historique`);
      setHistorique(response.data);
    } catch {
      setError('L’historique ne peut pas être chargé.');
    }
  };

  return (
    <div className="page-content">
      <header className="page-header print:hidden">
        <div><p className="eyebrow">Programmation</p><h1>Cycle de vie des activités</h1><p className="page-description">Propositions, décisions, bilans et documents officiels.</p></div>
        {canPropose && <button type="button" className="primary-button" onClick={() => setShowForm((visible) => !visible)}><Plus size={17} /> Proposer une activité</button>}
      </header>
      {error && <div className="inline-error print:hidden" role="alert">{error}{error.toLowerCase().includes('réservation') && <Link className="error-action-link" to="/salles">Traiter les réservations dans Salles & Espaces</Link>}</div>}
      {notice && <div className="inline-success print:hidden" role="status">{notice}</div>}
      {isAdministration && <div className="dashboard-section p-4 print:hidden"><p className="page-description">Les décisions de réservation se prennent dans la gestion des salles.</p><Link className="primary-button mt-3 inline-flex" to="/salles">Ouvrir Salles & Espaces</Link></div>}

      {showForm && <form onSubmit={handleCreate} className="form-panel print:hidden">
        <div className="form-panel-heading"><div><p className="eyebrow">Nouvelle proposition</p><h2>Décrire l'activité</h2></div><button type="button" className="text-button" onClick={() => setShowForm(false)}>Fermer</button></div>
        <div className="activity-form-grid">
          <label>Titre<input value={form.titre} onChange={(event) => setForm({ ...form, titre: event.target.value })} required /></label>
          <label>Club / ADE<select value={form.idClub} onChange={(event) => setForm({ ...form, idClub: event.target.value })} required><option value="">Sélectionner une entité</option>{clubs.filter((club) => isResponsible || managedClubIds.includes(club.idClub)).map((club) => <option key={club.idClub} value={club.idClub}>{club.nomClub} ({club.sigle})</option>)}</select></label>
          <label>Type<select value={form.typeActivite} onChange={(event) => setForm({ ...form, typeActivite: event.target.value })}><option value="CONFERENCE">Conférence</option><option value="ATELIER">Atelier / Formation</option><option value="COMPETITION">Compétition / Hackathon</option><option value="CULTUREL">Culturel</option><option value="SPORTIF">Sportif</option></select></label>
          <label>Salle<select value={form.idSalle} onChange={(event) => { setForm({ ...form, idSalle: event.target.value, dateDebut: '', dateFin: '' }); setAvailabilityDate(localDateString(new Date())); }}><option value="">Aucune réservation</option>{salles.filter((room) => room.disponible).map((room) => <option key={room.idSalle} value={room.idSalle}>{room.nomSalle} ({room.capacite} places)</option>)}</select></label>
          {form.idSalle ? <>
            <label>Date de début<input type="date" min={localDateString(new Date())} value={availabilityDate} onChange={(event) => changeReservationDate(event.target.value)} required /></label>
            <label>Durée<select value={durationMinutes} onChange={(event) => changeReservationDuration(Number(event.target.value))}>{RESERVATION_DURATIONS.map((option) => <option key={option.minutes} value={option.minutes}>{option.label}</option>)}</select></label>
            <div className="availability-picker full-span">
              <div className="availability-heading"><div><strong>Créneaux de début libres</strong><span>Départs de 08:00 à 20:00, toutes les 30 minutes. La disponibilité est vérifiée sur toute la durée.</span></div>{availabilityLoading && <span className="availability-state">Recherche…</span>}</div>
              {availabilityError && <p className="inline-error" role="alert">{availabilityError}</p>}
              {!availabilityLoading && !availabilityError && availableStartTimes.length > 0 && <div className="availability-slots">{availableStartTimes.map((time) => {
                const selectedTime = form.dateDebut ? `${String(new Date(form.dateDebut).getHours()).padStart(2, '0')}:${String(new Date(form.dateDebut).getMinutes()).padStart(2, '0')}` : '';
                return <button key={time} type="button" className={`availability-slot${selectedTime === time ? ' selected' : ''}`} aria-pressed={selectedTime === time} onClick={() => selectRoomSlot(time)}>{time}</button>;
              })}</div>}
              {!availabilityLoading && !availabilityError && availableStartTimes.length === 0 && <p className="availability-state">Aucun créneau libre pour cette date et cette durée.</p>}
              {form.dateDebut && form.dateFin && <p className="selected-slot">Réservation : <strong>{new Date(form.dateDebut).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })} – {new Date(form.dateFin).toLocaleString('fr-FR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}</strong></p>}
            </div>
          </> : <>
            <label>Date et heure de début<input type="datetime-local" value={form.dateDebut} onChange={(event) => setForm({ ...form, dateDebut: event.target.value, dateFin: '' })} required /></label>
            <label>Date et heure de fin<input type="datetime-local" min={form.dateDebut || undefined} value={form.dateFin} onChange={(event) => setForm({ ...form, dateFin: event.target.value })} required /></label>
          </>}
          <label>Budget estimé (MAD)<input type="number" min="0" step="0.01" value={form.budgetEstime} onChange={(event) => setForm({ ...form, budgetEstime: Number(event.target.value) })} /></label>
          <label>Affiche de l'événement<input type="file" accept="image/*" onChange={(event) => void handlePosterUpload(event)} /></label>
          {form.afficheUrl && <p className="section-note full-span">Affiche téléversée et prête à être associée à la proposition.</p>}
          <label className="full-span">Description<textarea value={form.description} rows={3} onChange={(event) => setForm({ ...form, description: event.target.value })} required /></label>
          <label className="full-span">Objectifs<textarea value={form.objectifs} rows={2} onChange={(event) => setForm({ ...form, objectifs: event.target.value })} /></label>
          <label className="full-span">Public cible<input value={form.publicCible} onChange={(event) => setForm({ ...form, publicCible: event.target.value })} /></label>
        </div>
        <div className="form-actions"><button type="submit" className="primary-button" disabled={busy}>{busy ? 'Envoi…' : 'Soumettre la proposition'}</button></div>
      </form>}

      <section className="dashboard-section table-section print:hidden">
        <div className="section-heading"><div><p className="eyebrow">Suivi des propositions</p><h2>Activités & décisions</h2></div><span className="section-note">{activites.length} activité{activites.length !== 1 ? 's' : ''}</span></div>
        <div className="table-scroll"><table className="data-table activity-table"><thead><tr><th>Activité & affiche</th><th>Club</th><th>Date</th><th>Statut</th><th>Actions</th></tr></thead>
          <tbody>{activites.map((activity) => <tr key={activity.idActivite}>
            <td>{activity.afficheUrl && <a href={activity.afficheUrl} target="_blank" rel="noreferrer"><img src={activity.afficheUrl} alt={`Affiche : ${activity.titre}`} className="poster-thumb" /></a>}<strong>{activity.titre}</strong><span className="table-subtitle">{activity.typeActivite} · Budget : {activity.budgetEstime} MAD</span></td>
            <td>{activity.club?.sigle || '—'}</td><td>{new Date(activity.dateDebut).toLocaleString('fr-FR')}</td>
            <td><span className={`status-tag status-${activity.statut.toLowerCase()}`}>{activity.statut.replaceAll('_', ' ')}</span>{isResponsible && activity.club?.parrain && <span className={`table-subtitle opinion-badge opinion-${(activity.avisParrain || 'EN_ATTENTE').toLowerCase()}`}>Avis parrain : {activity.avisParrain || 'EN_ATTENTE'}{activity.commentaireParrain ? ` · ${activity.commentaireParrain}` : ''}</span>}</td>
            <td><div className="row-actions workflow-actions">
              {isResponsible && activity.statut === 'SOUMISE' && <>
                <button type="button" className="action-button approve" onClick={() => void handleValidate(activity.idActivite, 'VALIDEE')} title="Valider l'activité" aria-label={`Valider l'activité ${activity.titre}`}><CheckCircle size={16} /></button>
                <button type="button" className="action-button revise" onClick={() => void handleValidate(activity.idActivite, 'DEMANDE_MODIFICATION')} title="Demander une modification" aria-label="Demander une modification"><RotateCcw size={16} /></button>
                <button type="button" className="action-button reject" onClick={() => void handleValidate(activity.idActivite, 'REJETEE')} title="Rejeter" aria-label="Rejeter"><XCircle size={16} /></button>
              </>}
              {isSponsor && activity.club?.parrain?.idUser === user?.idUser && activity.statut === 'SOUMISE' && <>
                <button type="button" className="action-button approve" onClick={() => void handleSponsorOpinion(activity.idActivite, 'FAVORABLE')} title="Avis favorable" aria-label="Donner un avis favorable">Avis +</button>
                <button type="button" className="action-button reject" onClick={() => void handleSponsorOpinion(activity.idActivite, 'DEFAVORABLE')} title="Avis défavorable" aria-label="Donner un avis défavorable">Avis −</button>
              </>}
              {isStudent && activity.statut === 'VALIDEE' && <button type="button" className="action-button approve" disabled={registeredActivityIds.includes(activity.idActivite)} onClick={() => void handleRegister(activity.idActivite)} title="S'inscrire à l'activité" aria-label={`S'inscrire à ${activity.titre}`}>{registeredActivityIds.includes(activity.idActivite) ? 'Inscrit' : "S'inscrire"}</button>}
              {canPropose && activity.statut === 'EN_REVISION' && <button type="button" className="action-button revise" onClick={() => void handleResubmit(activity)} title="Corriger et soumettre" aria-label="Corriger et resoumettre"><RotateCcw size={16} /></button>}
              {isResponsible && ['VALIDEE', 'REALISEE', 'ARCHIVEE'].includes(activity.statut) && <button type="button" className="action-button document" onClick={() => void openAuthDocument(activity)} title="Autorisation imprimable" aria-label="Ouvrir autorisation"><FileText size={16} /></button>}
              {(canPropose || isSponsor && activity.club?.parrain?.idUser === user?.idUser) && ['VALIDEE', 'REALISEE', 'ARCHIVEE'].includes(activity.statut) && <button type="button" className="action-button approve" onClick={() => void openBilanModal(activity)} title="Bilan post-activité" aria-label="Ouvrir bilan"><Award size={16} /></button>}
              {isResponsible && activity.statut === 'REALISEE' && <button type="button" className="action-button history" onClick={() => void handleArchive(activity.idActivite)} title="Archiver" aria-label="Archiver"><Archive size={16} /></button>}
              {canSeeHistory && <button type="button" className="action-button history" onClick={() => void viewHistory(activity.idActivite)} title="Historique" aria-label="Historique"><History size={16} /></button>}
            </div></td>
          </tr>)}{activites.length === 0 && <tr><td className="empty-cell" colSpan={5}>Aucune activité enregistrée.</td></tr>}</tbody>
        </table></div>
      </section>

      {authDocAct && <section className="authorization-document">
        <div className="authorization-toolbar print:hidden"><span>Document officiel · Aperçu avant impression</span><div><button type="button" className="primary-button" onClick={() => window.print()}><Printer size={16} /> Imprimer / PDF</button><button type="button" className="secondary-button" onClick={() => setAuthDocAct(null)}>Fermer</button></div></div>
        <div className="authorization-sheet"><header><p>Université Hassan II de Casablanca</p><strong>ENSET Mohammedia — Service de la Vie Estudiantine</strong></header>
          <h2>Autorisation d'organisation d'activité parauniversitaire</h2>
          <div className="authorization-details"><p><strong>Entité organisatrice :</strong> {authDocAct.club?.nomClub} ({authDocAct.club?.sigle})</p><p><strong>Intitulé :</strong> {authDocAct.titre} ({authDocAct.typeActivite})</p><p><strong>Date et horaire :</strong> Du {new Date(authDocAct.dateDebut).toLocaleString('fr-FR')} au {new Date(authDocAct.dateFin).toLocaleString('fr-FR')}</p><p><strong>Salle réservée :</strong> {authDocSalles.length ? authDocSalles.map((reservation) => reservation.salle ? `${reservation.salle.nomSalle} (${reservation.salle.codeSalle})` : 'Salle non renseignée').join(', ') : 'Aucune salle réservée'}</p><p><strong>Description :</strong> {authDocAct.description}</p></div>
          <footer className="authorization-signatures"><div><strong>Visa du Président du Club / ADE</strong><span>Signature</span></div><div><strong>Cachet & visa du Service de la Vie Estudiantine</strong><span>APPROUVÉ — {authDocAct.statut}</span></div></footer>
        </div>
      </section>}

      {bilanModalAct && <section className="form-panel print:hidden"><div className="form-panel-heading"><div><p className="eyebrow">Clôture d'activité</p><h2>Bilan : {bilanModalAct.titre}</h2></div><button type="button" className="text-button" onClick={() => setBilanModalAct(null)}>Fermer</button></div>
        {existingBilan ? <div className="bilan-summary"><p><strong>Participants :</strong> {existingBilan.nbParticipantsReels}</p><p><strong>Budget réel :</strong> {existingBilan.budgetReel} MAD</p><p><strong>Prix obtenus :</strong> {existingBilan.prixObtenus || 'Aucun'}</p><p><strong>Déroulement :</strong> {existingBilan.resumeDeroulement}</p><p><strong>Recommandations :</strong> {existingBilan.recommandations || '—'}</p></div> : canPropose ? <form onSubmit={handleSaveBilan}><div className="activity-form-grid"><label>Participants réels<input type="number" min="0" value={bilanForm.nbParticipantsReels} onChange={(event) => setBilanForm({ ...bilanForm, nbParticipantsReels: Number(event.target.value) })} required /></label><label>Budget réel (MAD)<input type="number" min="0" step="0.01" value={bilanForm.budgetReel} onChange={(event) => setBilanForm({ ...bilanForm, budgetReel: Number(event.target.value) })} required /></label><label className="full-span">Prix / distinctions<input value={bilanForm.prixObtenus} onChange={(event) => setBilanForm({ ...bilanForm, prixObtenus: event.target.value })} /></label><label className="full-span">Résumé du déroulement<textarea rows={3} value={bilanForm.resumeDeroulement} onChange={(event) => setBilanForm({ ...bilanForm, resumeDeroulement: event.target.value })} required /></label><label className="full-span">Recommandations<textarea rows={2} value={bilanForm.recommandations} onChange={(event) => setBilanForm({ ...bilanForm, recommandations: event.target.value })} /></label></div><div className="form-actions"><button type="submit" className="primary-button">Enregistrer le bilan</button></div></form> : <p className="empty-state">Aucun bilan soumis pour le moment.</p>}
      </section>}

      {historique && <section className="dashboard-section history-panel print:hidden"><div className="section-heading"><div><p className="eyebrow">Journal d'audit</p><h2>Historique des statuts</h2></div><button type="button" className="text-button" onClick={() => setHistorique(null)}>Fermer</button></div>{historique.length ? <ol className="history-list">{historique.map((item) => <li key={item.idHistorique}><span className="history-dot" /><div><strong>{item.ancienStatut || 'INIT'} → {item.nouveauStatut}</strong><p>{item.commentaire || 'Aucun commentaire'}</p></div><time>{new Date(item.dateChangement).toLocaleString('fr-FR')}</time></li>)}</ol> : <p className="empty-state">Aucun changement enregistré.</p>}</section>}
    </div>
  );
}
