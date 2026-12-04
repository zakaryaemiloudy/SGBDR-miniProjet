import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import { Edit3, Printer, Plus, Trash2, Upload, UserPlus } from 'lucide-react';
import api from '../api/client';
import type { Club, Utilisateur } from '../types';
import { useAuth } from '../context/AuthContext';

interface TrombinoscopeMember {
  id_membre_club: number;
  prenom: string;
  nom: string;
  email: string;
  filiere?: string;
  niveau?: string;
  photo_url?: string;
  fonction: string;
  est_bureau: boolean;
}

interface MembershipRequest {
  idDemande: number;
  motivation?: string;
  dateDemande?: string;
  utilisateur: Pick<Utilisateur, 'prenom' | 'nom' | 'email' | 'filiere'>;
}

interface ClubForm {
  nomClub: string;
  sigle: string;
  typeEntite: 'CLUB' | 'ADE';
  description: string;
  statut: string;
  idParrain: string;
}

interface MemberForm {
  cneOuMatricule: string;
  nom: string;
  prenom: string;
  email: string;
  password: string;
  filiere: string;
  niveau: string;
  fonction: string;
  estBureau: boolean;
  photoUrl: string;
}

const emptyClubForm: ClubForm = { nomClub: '', sigle: '', typeEntite: 'CLUB', description: '', statut: 'ACTIF', idParrain: '' };
const emptyMemberForm: MemberForm = { cneOuMatricule: '', nom: '', prenom: '', email: '', password: '', filiere: 'GLSID', niveau: '2ème année', fonction: 'MEMBRE', estBureau: false, photoUrl: '' };

export function ClubsPage() {
  const { user } = useAuth();
  const [clubs, setClubs] = useState<Club[]>([]);
  const [parrains, setParrains] = useState<Utilisateur[]>([]);
  const [managedClubIds, setManagedClubIds] = useState<number[]>([]);
  const [selectedClub, setSelectedClub] = useState<Club | null>(null);
  const [membres, setMembres] = useState<TrombinoscopeMember[]>([]);
  const [demandes, setDemandes] = useState<MembershipRequest[]>([]);
  const [appliedClubIds, setAppliedClubIds] = useState<number[]>([]);
  const [showClubForm, setShowClubForm] = useState(false);
  const [editingClub, setEditingClub] = useState<Club | null>(null);
  const [clubForm, setClubForm] = useState<ClubForm>(emptyClubForm);
  const [showMemberForm, setShowMemberForm] = useState(false);
  const [memberForm, setMemberForm] = useState<MemberForm>(emptyMemberForm);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const isAdmin = user?.roleSysteme === 'RESPONSABLE_VIE_ESTUDIANTINE';
  const canManageSelectedClub = isAdmin || (!!selectedClub && managedClubIds.includes(selectedClub.idClub));

  const loadMembershipRequests = async (clubId: number) => {
    if (!isAdmin && !managedClubIds.includes(clubId)) {
      setDemandes([]);
      return;
    }
    try {
      const response = await api.get<MembershipRequest[]>(`/clubs/${clubId}/demandes`);
      setDemandes(response.data);
    } catch {
      setDemandes([]);
    }
  };

  const loadTrombinoscope = async (club: Club) => {
    setSelectedClub(club);
    try {
      const response = await api.get<TrombinoscopeMember[]>(`/clubs/${club.idClub}/trombinoscope`);
      setMembres(response.data);
      await loadMembershipRequests(club.idClub);
    } catch {
      setError('Le trombinoscope ne peut pas être chargé.');
      setMembres([]);
    }
  };

  const loadClubs = async () => {
    try {
      const clubResponse = await api.get<Club[]>('/clubs');
      const parrainsResponse = user?.roleSysteme === 'RESPONSABLE_VIE_ESTUDIANTINE'
        ? await api.get<Utilisateur[]>('/clubs/parrains')
        : null;
      let managedIds: number[] = [];
      if (user?.roleSysteme === 'RESPONSABLE_VIE_ESTUDIANTINE' || user?.roleSysteme === 'PRESIDENT_ADE' || user?.roleSysteme === 'PRESIDENT_CLUB') {
        const managedResponse = await api.get<number[]>('/clubs/mes-entites');
        managedIds = managedResponse.data;
      }
      setClubs(clubResponse.data);
      setParrains(parrainsResponse?.data ?? []);
      setManagedClubIds(managedIds);
      if (clubResponse.data.length) {
        const target = clubResponse.data.find((club) => club.idClub === selectedClub?.idClub) ?? clubResponse.data[0];
        setSelectedClub(target);
        const membersResponse = await api.get<TrombinoscopeMember[]>(`/clubs/${target.idClub}/trombinoscope`);
        setMembres(membersResponse.data);
        if (managedIds.includes(target.idClub) || user?.roleSysteme === 'RESPONSABLE_VIE_ESTUDIANTINE') {
          const requestsResponse = await api.get<MembershipRequest[]>(`/clubs/${target.idClub}/demandes`);
          setDemandes(requestsResponse.data);
        } else {
          setDemandes([]);
        }
      } else {
        setSelectedClub(null);
        setMembres([]);
      }
      setError('');
    } catch {
      setError('Les clubs ou les parrains ne peuvent pas être chargés.');
    }
  };

  useEffect(() => { void loadClubs(); }, [user?.roleSysteme]);

  const openCreateClub = () => {
    setEditingClub(null);
    setClubForm(emptyClubForm);
    setShowClubForm(true);
  };

  const openEditClub = (club: Club) => {
    setEditingClub(club);
    setClubForm({
      nomClub: club.nomClub, sigle: club.sigle, typeEntite: club.typeEntite,
      description: club.description ?? '', statut: club.statut,
      idParrain: club.parrain ? String(club.parrain.idUser) : '',
    });
    setShowClubForm(true);
  };

  const handleSaveClub = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const payload = { ...clubForm, idParrain: clubForm.idParrain || null };
      if (editingClub) await api.put(`/clubs/${editingClub.idClub}`, payload);
      else await api.post('/clubs', payload);
      setShowClubForm(false);
      await loadClubs();
    } catch {
      setError('Le club n’a pas pu être enregistré.');
    } finally {
      setBusy(false);
    }
  };

  const handlePhotoUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const data = new FormData();
    data.append('file', file);
    try {
      const response = await api.post<{ url: string }>('/files/upload/photos', data);
      setMemberForm((current) => ({ ...current, photoUrl: response.data.url }));
    } catch {
      setError('La photo n’a pas pu être téléversée.');
    }
  };

  const handleAddMember = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedClub) return;
    setBusy(true);
    try {
      await api.post(`/clubs/${selectedClub.idClub}/membres`, memberForm);
      setShowMemberForm(false);
      setMemberForm(emptyMemberForm);
      await loadTrombinoscope(selectedClub);
    } catch {
      setError('Le membre n’a pas pu être ajouté. Vérifiez le matricule et l’adresse email.');
    } finally {
      setBusy(false);
    }
  };

  const handlePromoteRole = async (member: TrombinoscopeMember) => {
    const fonction = window.prompt('Nouvelle fonction (PRESIDENT, VICE_PRESIDENT, TRESORIER, SECRETAIRE, MEMBRE) :', member.fonction);
    if (!fonction) return;
    try {
      await api.put(`/clubs/membres/${member.id_membre_club}`, {
        fonction: fonction.toUpperCase(),
        estBureau: fonction.toUpperCase() !== 'MEMBRE' || member.est_bureau,
      });
      if (selectedClub) await loadTrombinoscope(selectedClub);
    } catch {
      setError('La fonction du membre n’a pas pu être modifiée.');
    }
  };

  const handleRemoveMember = async (memberId: number) => {
    if (!window.confirm('Retirer ce membre du club ?')) return;
    try {
      await api.delete(`/clubs/membres/${memberId}`);
      if (selectedClub) await loadTrombinoscope(selectedClub);
    } catch {
      setError('Le membre n’a pas pu être retiré.');
    }
  };

  const handleApply = async () => {
    if (!selectedClub) return;
    const motivation = window.prompt('Motivation pour rejoindre ce club :');
    if (motivation === null) return;
    try {
      await api.post(`/clubs/${selectedClub.idClub}/postuler`, { motivation });
      setAppliedClubIds((ids) => [...ids, selectedClub.idClub]);
    } catch {
      setError('Votre demande ne peut pas être envoyée. Une demande est peut-être déjà en attente.');
    }
  };

  const handleMembershipDecision = async (requestId: number, decision: 'ACCEPTEE' | 'REFUSEE') => {
    try {
      await api.post(`/clubs/demandes/${requestId}/traiter`, { decision });
      if (selectedClub) await loadMembershipRequests(selectedClub.idClub);
      if (selectedClub && decision === 'ACCEPTEE') await loadTrombinoscope(selectedClub);
    } catch {
      setError('La demande d’adhésion n’a pas pu être traitée.');
    }
  };

  return (
    <div className="page-content">
      <header className="page-header print:hidden">
        <div><p className="eyebrow">Les collectifs</p><h1>ADE, clubs & membres</h1><p className="page-description">Gérez les entités, les bureaux et les membres du mandat actuel.</p></div>
        <div className="flex flex-wrap gap-2">
          {isAdmin && <button type="button" className="primary-button" onClick={openCreateClub}><Plus size={17} /> Nouveau club</button>}
          <button type="button" className="secondary-button" onClick={() => window.print()} title="Imprimer le trombinoscope"><Printer size={17} /> Imprimer</button>
        </div>
      </header>

      {error && <div className="inline-error print:hidden" role="alert">{error}</div>}

      {showClubForm && <form onSubmit={handleSaveClub} className="form-panel print:hidden">
        <div className="form-panel-heading"><div><p className="eyebrow">Gestion des entités</p><h2>{editingClub ? 'Modifier le club' : 'Créer un club'}</h2></div><button type="button" className="text-button" onClick={() => setShowClubForm(false)}>Fermer</button></div>
        <div className="activity-form-grid">
          <label>Nom du club<input value={clubForm.nomClub} onChange={(event) => setClubForm({ ...clubForm, nomClub: event.target.value })} required /></label>
          <label>Sigle<input value={clubForm.sigle} disabled={!!editingClub} onChange={(event) => setClubForm({ ...clubForm, sigle: event.target.value })} required /></label>
          <label>Type<select value={clubForm.typeEntite} disabled={!!editingClub} onChange={(event) => setClubForm({ ...clubForm, typeEntite: event.target.value as ClubForm['typeEntite'] })}><option value="CLUB">Club</option><option value="ADE">ADE</option></select></label>
          {isAdmin && <label>Parrain / Marraine<select value={clubForm.idParrain} onChange={(event) => setClubForm({ ...clubForm, idParrain: event.target.value })}><option value="">Aucun</option>{parrains.map((sponsor) => <option key={sponsor.idUser} value={sponsor.idUser}>Pr. {sponsor.prenom} {sponsor.nom}</option>)}</select></label>}
          {editingClub && isAdmin && <label>Statut<select value={clubForm.statut} onChange={(event) => setClubForm({ ...clubForm, statut: event.target.value })}><option value="ACTIF">Actif</option><option value="SUSPENDU">Suspendu</option><option value="ARCHIVE">Archivé</option></select></label>}
          <label className="full-span">Description<textarea rows={2} value={clubForm.description} onChange={(event) => setClubForm({ ...clubForm, description: event.target.value })} /></label>
        </div>
        <div className="form-actions"><button type="submit" className="primary-button" disabled={busy}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button><button type="button" className="secondary-button" onClick={() => setShowClubForm(false)}>Annuler</button></div>
      </form>}

      <div className="club-switcher print:hidden" role="tablist" aria-label="Sélectionner un club">
        {clubs.map((club) => <button key={club.idClub} type="button" role="tab" aria-selected={selectedClub?.idClub === club.idClub} onClick={() => void loadTrombinoscope(club)} className={`club-tab${selectedClub?.idClub === club.idClub ? ' selected' : ''}`}><span>{club.sigle}</span><small>{club.statut}</small></button>)}
        {!clubs.length && <p className="muted-copy">Aucun club enregistré.</p>}
      </div>

      {selectedClub && <section className="club-profile">
        <header className="club-profile-header">
          <div className="club-identity"><div className="club-monogram">{selectedClub.sigle.slice(0, 2)}</div><div><span className="eyebrow">{selectedClub.typeEntite} · {selectedClub.sigle} · {selectedClub.statut}</span><h2>{selectedClub.nomClub}</h2><p>{selectedClub.description || 'Aucune description renseignée.'}</p></div></div>
          <div className="flex items-center gap-3">
            {selectedClub.parrain && <div className="sponsor-block"><span>Parrain / Marraine</span><strong>Pr. {selectedClub.parrain.prenom} {selectedClub.parrain.nom}</strong></div>}
            {canManageSelectedClub && <button type="button" className="action-button history print:hidden" onClick={() => openEditClub(selectedClub)} title="Modifier les informations du club" aria-label="Modifier le club"><Edit3 size={16} /></button>}
          </div>
        </header>

        <div className="section-heading members-heading"><div><p className="eyebrow">Mandat actuel</p><h3>Le trombinoscope</h3></div><div className="flex items-center gap-3"><span className="section-note">{membres.length} membre{membres.length !== 1 ? 's' : ''}</span>{canManageSelectedClub && <button type="button" className="primary-button print:hidden" onClick={() => setShowMemberForm((visible) => !visible)}><UserPlus size={16} /> Ajouter</button>}{user?.roleSysteme === 'ETUDIANT' && selectedClub.typeEntite === 'CLUB' && selectedClub.statut === 'ACTIF' && <button type="button" className="primary-button print:hidden" disabled={appliedClubIds.includes(selectedClub.idClub)} onClick={() => void handleApply()}>{appliedClubIds.includes(selectedClub.idClub) ? 'Demande envoyée' : 'Rejoindre ce club'}</button>}</div></div>

        {canManageSelectedClub && <section className="membership-requests print:hidden"><div className="section-heading"><div><p className="eyebrow">Candidatures</p><h3>Demandes d'adhésion en attente</h3></div><span className="section-note">{demandes.length}</span></div>{demandes.length ? <div className="request-list">{demandes.map((request) => <article key={request.idDemande} className="request-row"><div><strong>{request.utilisateur.prenom} {request.utilisateur.nom}</strong><span>{request.utilisateur.email}{request.utilisateur.filiere ? ` · ${request.utilisateur.filiere}` : ''}</span><p>{request.motivation || 'Aucune motivation précisée.'}</p></div><div className="row-actions"><button type="button" className="action-button approve" onClick={() => void handleMembershipDecision(request.idDemande, 'ACCEPTEE')}>Accepter</button><button type="button" className="action-button reject" onClick={() => void handleMembershipDecision(request.idDemande, 'REFUSEE')}>Refuser</button></div></article>)}</div> : <p className="empty-state">Aucune demande en attente.</p>}</section>}

        {showMemberForm && <form onSubmit={handleAddMember} className="form-panel print:hidden">
          <div className="activity-form-grid">
            <label>CNE / Matricule<input value={memberForm.cneOuMatricule} onChange={(event) => setMemberForm({ ...memberForm, cneOuMatricule: event.target.value })} required /></label>
            <label>Prénom<input value={memberForm.prenom} onChange={(event) => setMemberForm({ ...memberForm, prenom: event.target.value })} required /></label>
            <label>Nom<input value={memberForm.nom} onChange={(event) => setMemberForm({ ...memberForm, nom: event.target.value })} required /></label>
            <label>Email<input type="email" value={memberForm.email} onChange={(event) => setMemberForm({ ...memberForm, email: event.target.value })} required /></label>
            <label>Mot de passe temporaire<input type="password" autoComplete="new-password" value={memberForm.password} onChange={(event) => setMemberForm({ ...memberForm, password: event.target.value })} minLength={12} required /></label>
            <label>Filière<input value={memberForm.filiere} onChange={(event) => setMemberForm({ ...memberForm, filiere: event.target.value })} /></label>
            <label>Niveau<input value={memberForm.niveau} onChange={(event) => setMemberForm({ ...memberForm, niveau: event.target.value })} /></label>
            <label>Fonction<select value={memberForm.fonction} onChange={(event) => setMemberForm({ ...memberForm, fonction: event.target.value, estBureau: event.target.value !== 'MEMBRE' })}><option value="MEMBRE">Membre</option><option value="PRESIDENT">Président</option><option value="VICE_PRESIDENT">Vice-président</option><option value="TRESORIER">Trésorier</option><option value="SECRETAIRE">Secrétaire général</option><option value="RESPONSABLE_COM">Responsable communication</option></select></label>
            <label>Photo du membre<input type="file" accept="image/*" onChange={(event) => void handlePhotoUpload(event)} /></label>
          </div>
          {memberForm.photoUrl && <p className="section-note">Photo téléversée.</p>}
          <div className="form-actions"><button type="submit" className="primary-button" disabled={busy}><Upload size={15} /> Ajouter au club</button></div>
        </form>}

        {membres.length ? <div className="member-grid">{membres.map((member) => <article key={member.id_membre_club} className="member-row">
          {member.photo_url ? <img src={member.photo_url} alt={`${member.prenom} ${member.nom}`} className="member-photo" /> : <div className="member-avatar">{member.prenom?.[0]}{member.nom?.[0]}</div>}
          <div className="member-info"><span className="member-role">{member.fonction}</span><strong>{member.prenom} {member.nom}</strong><span>{member.filiere || 'ENSET'}{member.niveau ? ` · ${member.niveau}` : ''}</span><a href={`mailto:${member.email}`}>{member.email}</a></div>
          {canManageSelectedClub && <div className="flex flex-col gap-1 print:hidden"><button type="button" className="action-button history" onClick={() => void handlePromoteRole(member)} title="Modifier la fonction" aria-label={`Modifier le rôle de ${member.prenom}`}><Edit3 size={15} /></button><button type="button" className="action-button reject" onClick={() => void handleRemoveMember(member.id_membre_club)} title="Retirer du club" aria-label={`Retirer ${member.prenom}`}><Trash2 size={15} /></button></div>}
        </article>)}</div> : <p className="empty-state">Aucun membre n'est inscrit pour ce mandat.</p>}
      </section>}
    </div>
  );
}
