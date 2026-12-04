USE enset_para_db;

-- 1. Avis du Parrain/Marraine sur les activités de son club
ALTER TABLE activites
    ADD COLUMN avis_parrain VARCHAR(30) DEFAULT 'EN_ATTENTE',
    ADD COLUMN commentaire_parrain TEXT NULL;

-- 2. Demandes d'adhésion des étudiants aux clubs
CREATE TABLE IF NOT EXISTS demandes_adhesion (
    id_demande BIGINT AUTO_INCREMENT PRIMARY KEY,
    id_club BIGINT NOT NULL,
    id_user BIGINT NOT NULL,
    motivation TEXT,
    statut_demande VARCHAR(25) NOT NULL DEFAULT 'EN_ATTENTE', -- EN_ATTENTE, ACCEPTEE, REFUSEE
    date_demande TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_da_club FOREIGN KEY (id_club) REFERENCES clubs(id_club) ON DELETE CASCADE,
    CONSTRAINT fk_da_user FOREIGN KEY (id_user) REFERENCES utilisateurs(id_user) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 3. Inscriptions des étudiants aux activités validées
CREATE TABLE IF NOT EXISTS inscriptions_activites (
    id_inscription BIGINT AUTO_INCREMENT PRIMARY KEY,
    id_activite BIGINT NOT NULL,
    id_user BIGINT NOT NULL,
    date_inscription TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_inscription UNIQUE (id_activite, id_user),
    CONSTRAINT fk_ia_activite FOREIGN KEY (id_activite) REFERENCES activites(id_activite) ON DELETE CASCADE,
    CONSTRAINT fk_ia_user FOREIGN KEY (id_user) REFERENCES utilisateurs(id_user) ON DELETE CASCADE
) ENGINE=InnoDB;