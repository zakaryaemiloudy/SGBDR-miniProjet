USE enset_para_db;

-- Mandat actuel
INSERT INTO mandats (libelle, date_debut, date_fin, est_actuel)
VALUES ('2026-2027', '2026-09-01', '2027-07-31', TRUE);

-- Demo account passwords remain disabled until DEMO_USER_PASSWORD is configured at backend startup.
INSERT INTO utilisateurs (cne_ou_matricule, nom, prenom, email, mot_de_passe, telephone, filiere, niveau, role_systeme) VALUES
('ADM-001', 'Bennani', 'Salma', 'vie.estudiantine@enset-media.ac.ma', '!DISABLED!', '0600000001', NULL, NULL, 'RESPONSABLE_VIE_ESTUDIANTINE'),
('PRF-010', 'Alami', 'Karim', 'k.alami@enset-media.ac.ma', '!DISABLED!', '0600000002', 'Génie Logiciel', NULL, 'PARRAIN_MARRAINE'),
('R130001', 'El Idrissi', 'Youssef', 'y.elidrissi@enset-media.ac.ma', '!DISABLED!', '0600000003', 'II-BDCC', '2ème année', 'PRESIDENT_ADE'),
('R130002', 'Tazi', 'Hiba', 'h.tazi@enset-media.ac.ma', '!DISABLED!', '0600000004', 'GLSID', '2ème année', 'PRESIDENT_CLUB'),
('R130003', 'Mansouri', 'Omar', 'o.mansouri@enset-media.ac.ma', '!DISABLED!', '0600000005', 'GLSID', '1ère année', 'ETUDIANT'),
('ADM-002', 'Chraibi', 'Nadia', 'admin@enset-media.ac.ma', '!DISABLED!', '0600000006', NULL, NULL, 'ADMINISTRATION');

-- ADE & Clubs
INSERT INTO clubs (nom_club, sigle, type_entite, description, date_creation, id_parrain) VALUES
('Association des Étudiants de l''ENSET', 'ADE', 'ADE', 'Bureau des étudiants représentant l''ensemble des élèves-ingénieurs.', '2015-09-01', NULL),
('Club Génie Logiciel & Data', 'N7-TECH', 'CLUB', 'Club dédié au développement logiciel, IA, hackathons et compétitions.', '2018-10-15', 2);

-- Bureaux & Membres (Mandat 2026-2027)
INSERT INTO membres_club (id_club, id_user, id_mandat, fonction, est_bureau) VALUES
(1, 3, 1, 'PRESIDENT', TRUE),
(2, 4, 1, 'PRESIDENT', TRUE),
(2, 5, 1, 'TRESORIER', TRUE);

-- Salles & Espaces
INSERT INTO salles (code_salle, nom_salle, type_espace, capacite, equipements) VALUES
('AMPHI-A', 'Grand Amphithéâtre A', 'AMPHI', 300, 'Vidéoprojecteur, Sonorisation, Micros sans fil'),
('CONF-01', 'Salle de Conférences Bâtiment B', 'SALLE_CONFERENCE', 120, 'Écran interactif, Climatisation, Visioconférence'),
('REUN-02', 'Salle de Réunion Vie Estudiantine', 'SALLE_REUNION', 30, 'Tableau blanc, Écran TV'),
('ESPLANADE', 'Esplanade Centrale ENSET', 'ESPACE_EXTERIEUR', 500, 'Prises électriques extérieures, Stands');