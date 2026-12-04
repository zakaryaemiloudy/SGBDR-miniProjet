USE enset_para_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS historique_statuts;
DROP TABLE IF EXISTS documents;
DROP TABLE IF EXISTS bilans_activites;
DROP TABLE IF EXISTS validations;
DROP TABLE IF EXISTS reservations_salles;
DROP TABLE IF EXISTS activites;
DROP TABLE IF EXISTS salles;
DROP TABLE IF EXISTS membres_club;
DROP TABLE IF EXISTS mandats;
DROP TABLE IF EXISTS clubs;
DROP TABLE IF EXISTS utilisateurs;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. Utilisateurs & Profils
CREATE TABLE utilisateurs (
    id_user BIGINT AUTO_INCREMENT PRIMARY KEY,
    cne_ou_matricule VARCHAR(30) NOT NULL UNIQUE,
    nom VARCHAR(80) NOT NULL,
    prenom VARCHAR(80) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    mot_de_passe VARCHAR(255) NOT NULL,
    telephone VARCHAR(25),
    filiere VARCHAR(80),
    niveau VARCHAR(30),
    photo_url VARCHAR(255),
    role_systeme VARCHAR(40) NOT NULL,
    actif BOOLEAN NOT NULL DEFAULT TRUE,
    date_creation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_role_systeme CHECK (
        role_systeme IN (
            'RESPONSABLE_VIE_ESTUDIANTINE',
            'ADMINISTRATION',
            'PRESIDENT_ADE',
            'PRESIDENT_CLUB',
            'PARRAIN_MARRAINE',
            'ETUDIANT'
        )
    )
) ENGINE=InnoDB;

-- 2. Clubs & ADE
CREATE TABLE clubs (
    id_club BIGINT AUTO_INCREMENT PRIMARY KEY,
    nom_club VARCHAR(120) NOT NULL UNIQUE,
    sigle VARCHAR(20) NOT NULL UNIQUE,
    type_entite VARCHAR(20) NOT NULL DEFAULT 'CLUB',
    description TEXT,
    logo_url VARCHAR(255),
    date_creation DATE NOT NULL,
    statut VARCHAR(20) NOT NULL DEFAULT 'ACTIF',
    id_parrain BIGINT NULL,
    CONSTRAINT chk_type_entite CHECK (type_entite IN ('ADE', 'CLUB')),
    CONSTRAINT chk_statut_club CHECK (statut IN ('ACTIF', 'SUSPENDU', 'ARCHIVE')),
    CONSTRAINT fk_club_parrain FOREIGN KEY (id_parrain) REFERENCES utilisateurs(id_user) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 3. Mandats (Années universitaires)
CREATE TABLE mandats (
    id_mandat BIGINT AUTO_INCREMENT PRIMARY KEY,
    libelle VARCHAR(30) NOT NULL UNIQUE, -- ex: '2026-2027'
    date_debut DATE NOT NULL,
    date_fin DATE NOT NULL,
    est_actuel BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT chk_mandat_dates CHECK (date_fin > date_debut)
) ENGINE=InnoDB;

-- 4. Membres & Bureaux des clubs par mandat (pour trombinoscopes & historiques)
CREATE TABLE membres_club (
    id_membre_club BIGINT AUTO_INCREMENT PRIMARY KEY,
    id_club BIGINT NOT NULL,
    id_user BIGINT NOT NULL,
    id_mandat BIGINT NOT NULL,
    fonction VARCHAR(60) NOT NULL, -- PRESIDENT, VICE_PRESIDENT, TRESORIER, SECRETAIRE, RESPONSABLE_COM, MEMBRE
    est_bureau BOOLEAN NOT NULL DEFAULT FALSE,
    date_adhesion DATE NOT NULL DEFAULT (CURRENT_DATE),
    CONSTRAINT uq_membre_club_mandat UNIQUE (id_club, id_user, id_mandat),
    CONSTRAINT fk_mc_club FOREIGN KEY (id_club) REFERENCES clubs(id_club) ON DELETE CASCADE,
    CONSTRAINT fk_mc_user FOREIGN KEY (id_user) REFERENCES utilisateurs(id_user) ON DELETE CASCADE,
    CONSTRAINT fk_mc_mandat FOREIGN KEY (id_mandat) REFERENCES mandats(id_mandat) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. Salles et espaces de l'établissement
CREATE TABLE salles (
    id_salle BIGINT AUTO_INCREMENT PRIMARY KEY,
    code_salle VARCHAR(30) NOT NULL UNIQUE,
    nom_salle VARCHAR(100) NOT NULL,
    type_espace VARCHAR(40) NOT NULL, -- AMPHI, SALLE_CONFERENCE, SALLE_REUNION, ESPACE_EXTERIEUR
    capacite INT NOT NULL,
    equipements TEXT,
    disponible BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT chk_capacite_salle CHECK (capacite > 0)
) ENGINE=InnoDB;

-- 6. Activités parauniversitaires
CREATE TABLE activites (
    id_activite BIGINT AUTO_INCREMENT PRIMARY KEY,
    titre VARCHAR(180) NOT NULL,
    type_activite VARCHAR(50) NOT NULL, -- CONFERENCE, ATELIER, COMPETITION, CULTUREL, SPORTIF, SOCIAL
    description TEXT NOT NULL,
    objectifs TEXT,
    date_debut DATETIME NOT NULL,
    date_fin DATETIME NOT NULL,
    budget_estime DECIMAL(10, 2) DEFAULT 0.00,
    public_cible VARCHAR(100),
    affiche_url VARCHAR(255),
    statut VARCHAR(30) NOT NULL DEFAULT 'BROUILLON',
    id_club BIGINT NOT NULL,
    id_mandat BIGINT NOT NULL,
    id_createur BIGINT NOT NULL,
    date_soumission DATETIME NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_activite_dates CHECK (date_fin > date_debut),
    CONSTRAINT chk_activite_statut CHECK (
        statut IN ('BROUILLON', 'SOUMISE', 'EN_REVISION', 'VALIDEE', 'REJETEE', 'REALISEE', 'ARCHIVEE')
    ),
    CONSTRAINT fk_act_club FOREIGN KEY (id_club) REFERENCES clubs(id_club),
    CONSTRAINT fk_act_mandat FOREIGN KEY (id_mandat) REFERENCES mandats(id_mandat),
    CONSTRAINT fk_act_createur FOREIGN KEY (id_createur) REFERENCES utilisateurs(id_user)
) ENGINE=InnoDB;

-- 7. Réservations de salles
CREATE TABLE reservations_salles (
    id_reservation BIGINT AUTO_INCREMENT PRIMARY KEY,
    id_activite BIGINT NOT NULL,
    id_salle BIGINT NOT NULL,
    date_debut DATETIME NOT NULL,
    date_fin DATETIME NOT NULL,
    statut_reservation VARCHAR(25) NOT NULL DEFAULT 'EN_ATTENTE',
    motif_rejet VARCHAR(255),
    CONSTRAINT chk_res_dates CHECK (date_fin > date_debut),
    CONSTRAINT chk_res_statut CHECK (statut_reservation IN ('EN_ATTENTE', 'CONFIRMEE', 'REFUSEE', 'ANNULEE')),
    CONSTRAINT fk_res_activite FOREIGN KEY (id_activite) REFERENCES activites(id_activite) ON DELETE CASCADE,
    CONSTRAINT fk_res_salle FOREIGN KEY (id_salle) REFERENCES salles(id_salle)
) ENGINE=InnoDB;

-- 8. Décisions et validations administratives
CREATE TABLE validations (
    id_validation BIGINT AUTO_INCREMENT PRIMARY KEY,
    id_activite BIGINT NOT NULL,
    id_validateur BIGINT NOT NULL,
    decision VARCHAR(25) NOT NULL,
    commentaire TEXT,
    date_decision TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_decision CHECK (decision IN ('VALIDEE', 'REJETEE', 'DEMANDE_MODIFICATION')),
    CONSTRAINT fk_val_activite FOREIGN KEY (id_activite) REFERENCES activites(id_activite) ON DELETE CASCADE,
    CONSTRAINT fk_val_user FOREIGN KEY (id_validateur) REFERENCES utilisateurs(id_user)
) ENGINE=InnoDB;

-- 9. Bilan post-activité (Suivi, prix remportés, budget réel)
CREATE TABLE bilans_activites (
    id_bilan BIGINT AUTO_INCREMENT PRIMARY KEY,
    id_activite BIGINT NOT NULL UNIQUE,
    nb_participants_reels INT DEFAULT 0,
    budget_reel DECIMAL(10, 2) DEFAULT 0.00,
    prix_obtenus TEXT,
    resume_deroulement TEXT NOT NULL,
    recommandations TEXT,
    date_bilan TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_bilan_activite FOREIGN KEY (id_activite) REFERENCES activites(id_activite) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 10. Documents générés et archivés
CREATE TABLE documents (
    id_document BIGINT AUTO_INCREMENT PRIMARY KEY,
    id_activite BIGINT NULL,
    id_club BIGINT NULL,
    type_document VARCHAR(50) NOT NULL, -- AUTORISATION, AFFICHE, TROMBINOSCOPE, LISTE_MEMBRES, RAPPORT_BILAN
    titre_document VARCHAR(150) NOT NULL,
    chemin_fichier VARCHAR(255) NOT NULL,
    date_generation TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_doc_activite FOREIGN KEY (id_activite) REFERENCES activites(id_activite) ON DELETE SET NULL,
    CONSTRAINT fk_doc_club FOREIGN KEY (id_club) REFERENCES clubs(id_club) ON DELETE SET NULL
) ENGINE=InnoDB;

-- 11. Historique complet des changements d'état (Traçabilité SGBDR)
CREATE TABLE historique_statuts (
    id_historique BIGINT AUTO_INCREMENT PRIMARY KEY,
    id_activite BIGINT NOT NULL,
    ancien_statut VARCHAR(30),
    nouveau_statut VARCHAR(30) NOT NULL,
    modifie_par BIGINT NULL,
    commentaire VARCHAR(255),
    date_changement TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_hist_activite FOREIGN KEY (id_activite) REFERENCES activites(id_activite) ON DELETE CASCADE
) ENGINE=InnoDB;

-- Index pour optimiser les recherches calendrier et tableaux de bord
CREATE INDEX idx_activites_dates ON activites(date_debut, date_fin);
CREATE INDEX idx_activites_statut ON activites(statut);
CREATE INDEX idx_reservations_salle_dates ON reservations_salles(id_salle, date_debut, date_fin);