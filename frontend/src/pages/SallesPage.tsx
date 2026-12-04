import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Armchair, Check, Edit3, Plus, Users, X } from 'lucide-react';
import api from '../api/client';
import type { Salle } from '../types';
import { useAuth } from '../context/AuthContext';

interface Reservation {
  idReservation: number;
  salle?: Salle;
  activite?: { titre: string; club?: { sigle: string } };
  dateDebut: string;
  dateFin: string;
  statutReservation: 'EN_ATTENTE' | 'CONFIRMEE' | 'REFUSEE' | 'ANNULEE';
  motifRejet?: string;
}

interface RoomForm {
  codeSalle: string;
  nomSalle: string;
  typeEspace: string;
  capacite: number;
  equipements: string;
  disponible: boolean;
}

const initialForm: RoomForm = { codeSalle: '', nomSalle: '', typeEspace: 'AMPHI', capacite: 100, equipements: '', disponible: true };

export function SallesPage() {
  const { user } = useAuth();
  const [salles, setSalles] = useState<Salle[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingSalle, setEditingSalle] = useState<Salle | null>(null);
  const [form, setForm] = useState<RoomForm>(initialForm);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const isAdmin = user?.roleSysteme === 'RESPONSABLE_VIE_ESTUDIANTINE' || user?.roleSysteme === 'ADMINISTRATION';

  const loadData = async () => {
    try {
      const [roomResponse, reservationResponse] = await Promise.all([
        api.get<Salle[]>('/salles'), api.get<Reservation[]>('/salles/reservations'),
      ]);
      setSalles(roomResponse.data);
      setReservations(reservationResponse.data);
      setError('');
    } catch {
      setError('Les salles et réservations ne peuvent pas être chargées.');
    }
  };

  useEffect(() => { void loadData(); }, []);

  const openCreate = () => {
    setEditingSalle(null);
    setForm(initialForm);
    setShowForm(true);
  };

  const openEdit = (room: Salle) => {
    setEditingSalle(room);
    setForm({
      codeSalle: room.codeSalle, nomSalle: room.nomSalle, typeEspace: room.typeEspace,
      capacite: room.capacite, equipements: room.equipements || '', disponible: room.disponible,
    });
    setShowForm(true);
  };

  const handleSave = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    try {
      if (editingSalle) await api.put(`/salles/${editingSalle.idSalle}`, form);
      else await api.post('/salles', form);
      setShowForm(false);
      await loadData();
    } catch {
      setError('La salle n’a pas pu être enregistrée.');
    } finally {
      setBusy(false);
    }
  };

  const updateReservation = async (reservation: Reservation, statut: 'CONFIRMEE' | 'REFUSEE') => {
    const motifRejet = statut === 'REFUSEE' ? window.prompt('Motif du refus :') : undefined;
    if (statut === 'REFUSEE' && motifRejet === null) return;
    try {
      await api.put(`/salles/reservations/${reservation.idReservation}/statut`, { statut, motifRejet });
      await loadData();
    } catch {
      setError('Le statut de la réservation n’a pas pu être mis à jour.');
    }
  };

  return (
    <div className="page-content">
      <header className="page-header">
        <div><p className="eyebrow">Ressources de l'établissement</p><h1>Salles, espaces & réservations</h1><p className="page-description">Capacités, disponibilité et demandes de réservation.</p></div>
        {isAdmin && <button type="button" className="primary-button" onClick={openCreate}><Plus size={17} /> Ajouter un espace</button>}
      </header>
      {error && <div className="inline-error" role="alert">{error}</div>}

      {showForm && <form onSubmit={handleSave} className="form-panel">
        <div className="form-panel-heading"><div><p className="eyebrow">Gestion des espaces</p><h2>{editingSalle ? 'Modifier la salle' : 'Nouvelle salle / espace'}</h2></div><button type="button" className="text-button" onClick={() => setShowForm(false)}>Fermer</button></div>
        <div className="activity-form-grid">
          <label>Code<input value={form.codeSalle} onChange={(event) => setForm({ ...form, codeSalle: event.target.value })} required /></label>
          <label>Nom complet<input value={form.nomSalle} onChange={(event) => setForm({ ...form, nomSalle: event.target.value })} required /></label>
          <label>Type d'espace<select value={form.typeEspace} onChange={(event) => setForm({ ...form, typeEspace: event.target.value })}><option value="AMPHI">Amphithéâtre</option><option value="SALLE_CONFERENCE">Salle de conférence</option><option value="SALLE_REUNION">Salle de réunion</option><option value="ESPACE_EXTERIEUR">Espace extérieur</option></select></label>
          <label>Capacité<input type="number" min="1" value={form.capacite} onChange={(event) => setForm({ ...form, capacite: Number(event.target.value) })} required /></label>
          <label className="full-span">Équipements<input value={form.equipements} onChange={(event) => setForm({ ...form, equipements: event.target.value })} /></label>
          <label className="availability-toggle"><input type="checkbox" checked={form.disponible} onChange={(event) => setForm({ ...form, disponible: event.target.checked })} /> Disponible à la réservation</label>
        </div>
        <div className="form-actions"><button type="submit" className="primary-button" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button><button type="button" className="secondary-button" onClick={() => setShowForm(false)}>Annuler</button></div>
      </form>}

      <div className="room-list">
        {salles.map((room) => <article className="room-row" key={room.idSalle}>
          <div className="room-icon"><Armchair size={21} /></div>
          <div className="room-main"><span className="room-code">{room.codeSalle} · {room.typeEspace}</span><h2>{room.nomSalle}</h2><p>{room.equipements || 'Équipements non renseignés'}</p></div>
          <div className="room-capacity"><Users size={16} /><span>{room.capacite} places</span></div>
          <span className={`room-status ${room.disponible ? 'available' : 'unavailable'}`}><i />{room.disponible ? 'Disponible' : 'Indisponible'}</span>
          {isAdmin && <button type="button" className="action-button history room-edit" onClick={() => openEdit(room)} title="Modifier la salle" aria-label={`Modifier ${room.nomSalle}`}><Edit3 size={16} /></button>}
        </article>)}
        {!salles.length && <p className="empty-state">Aucune salle renseignée.</p>}
      </div>

      <section className="dashboard-section table-section">
        <div className="section-heading"><div><p className="eyebrow">Planning des espaces</p><h2>Réservations de salles</h2></div><span className="section-note">{reservations.length} demande{reservations.length !== 1 ? 's' : ''}</span></div>
        <div className="table-scroll"><table className="data-table"><thead><tr><th>Salle</th><th>Activité</th><th>Créneau</th><th>Statut</th>{isAdmin && <th>Décision</th>}</tr></thead>
          <tbody>{reservations.map((reservation) => <tr key={reservation.idReservation}>
            <td><strong>{reservation.salle?.nomSalle || '—'}</strong></td>
            <td>{reservation.activite?.titre || '—'}{reservation.activite?.club?.sigle ? <span className="table-subtitle">{reservation.activite.club.sigle}</span> : null}</td>
            <td>{new Date(reservation.dateDebut).toLocaleString('fr-FR')}<span className="table-subtitle">au {new Date(reservation.dateFin).toLocaleString('fr-FR')}</span></td>
            <td><span className={`status-tag ${reservation.statutReservation === 'CONFIRMEE' ? 'status-validee' : reservation.statutReservation === 'REFUSEE' ? 'status-rejetee' : 'status-soumise'}`}>{reservation.statutReservation}</span>{reservation.motifRejet && <span className="table-subtitle">{reservation.motifRejet}</span>}</td>
            {isAdmin && <td>{reservation.statutReservation === 'EN_ATTENTE' ? <div className="row-actions"><button type="button" className="action-button approve" onClick={() => void updateReservation(reservation, 'CONFIRMEE')} title="Confirmer la réservation" aria-label="Confirmer la réservation"><Check size={16} /><span>Confirmer</span></button><button type="button" className="action-button reject" onClick={() => void updateReservation(reservation, 'REFUSEE')} title="Refuser la réservation" aria-label="Refuser la réservation"><X size={16} /><span>Refuser</span></button></div> : '—'}</td>}
          </tr>)}{reservations.length === 0 && <tr><td className="empty-cell" colSpan={isAdmin ? 5 : 4}>Aucune réservation enregistrée.</td></tr>}</tbody>
        </table></div>
      </section>
    </div>
  );
}
