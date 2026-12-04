export interface Utilisateur {
  idUser: number;
  cneOuMatricule: string;
  nom: string;
  prenom: string;
  email: string;
  telephone?: string;
  filiere?: string;
  niveau?: string;
  photoUrl?: string;
  roleSysteme:
    | 'RESPONSABLE_VIE_ESTUDIANTINE'
    | 'ADMINISTRATION'
    | 'PRESIDENT_ADE'
    | 'PRESIDENT_CLUB'
    | 'PARRAIN_MARRAINE'
    | 'ETUDIANT';
}

export interface Club {
  idClub: number;
  nomClub: string;
  sigle: string;
  typeEntite: 'ADE' | 'CLUB';
  description?: string;
  logoUrl?: string;
  dateCreation: string;
  statut: string;
  parrain?: Utilisateur;
}

export interface Salle {
  idSalle: number;
  codeSalle: string;
  nomSalle: string;
  typeEspace: string;
  capacite: number;
  equipements?: string;
  disponible: boolean;
}

export interface Activite {
  idActivite: number;
  titre: string;
  typeActivite: string;
  description: string;
  objectifs?: string;
  dateDebut: string;
  dateFin: string;
  budgetEstime: number;
  publicCible?: string;
  afficheUrl?: string;
  avisParrain?: 'EN_ATTENTE' | 'FAVORABLE' | 'DEFAVORABLE';
  commentaireParrain?: string;
  statut: 'BROUILLON' | 'SOUMISE' | 'EN_REVISION' | 'VALIDEE' | 'REJETEE' | 'REALISEE' | 'ARCHIVEE';
  club: Club;
  createur: Utilisateur;
}

export interface DashboardStat {
  id_club: number;
  nom_club: string;
  sigle: string;
  type_entite: string;
  parrain_marraine: string | null;
  total_activites: number;
  activites_validees: number;
  activites_realisees: number;
  activites_en_attente: number;
  total_budget_depense: number;
  total_participants: number;
  nb_activites_primees: number;
}
