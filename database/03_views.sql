USE enset_para_db;

-- Vue 1: Trombinoscope complet (ADE et Clubs pour le mandat actuel ou historique)
CREATE OR REPLACE VIEW v_trombinoscope AS
SELECT
    mc.id_membre_club,
    c.id_club,
    c.nom_club,
    c.sigle,
    c.type_entite,
    m.id_mandat,
    m.libelle AS mandat,
    m.est_actuel,
    u.id_user,
    u.cne_ou_matricule,
    u.nom,
    u.prenom,
    u.email,
    u.telephone,
    u.filiere,
    u.niveau,
    u.photo_url,
    mc.fonction,
    mc.est_bureau
FROM membres_club mc
JOIN clubs c ON mc.id_club = c.id_club
JOIN mandats m ON mc.id_mandat = m.id_mandat
JOIN utilisateurs u ON mc.id_user = u.id_user
WHERE u.actif = TRUE;

-- Vue 2: Calendrier global des activités et réservations de salles
CREATE OR REPLACE VIEW v_calendrier_global AS
SELECT
    a.id_activite,
    a.titre,
    a.type_activite,
    a.statut AS statut_activite,
    a.date_debut,
    a.date_fin,
    a.budget_estime,
    a.affiche_url,
    c.id_club,
    c.nom_club,
    c.sigle AS sigle_club,
    c.type_entite,
    s.id_salle,
    s.code_salle,
    s.nom_salle,
    rs.statut_reservation
FROM activites a
JOIN clubs c ON a.id_club = c.id_club
LEFT JOIN reservations_salles rs ON a.id_activite = rs.id_activite AND rs.statut_reservation <> 'ANNULEE'
LEFT JOIN salles s ON rs.id_salle = s.id_salle;

-- Vue 3: Tableau de bord KPIs par Club (Activités réalisées, budgets, prix)
CREATE OR REPLACE VIEW v_dashboard_clubs AS
SELECT
    c.id_club,
    c.nom_club,
    c.sigle,
    c.type_entite,
    CONCAT(p.prenom, ' ', p.nom) AS parrain_marraine,
    COUNT(a.id_activite) AS total_activites,
    SUM(CASE WHEN a.statut IN ('VALIDEE', 'REALISEE', 'ARCHIVEE') THEN 1 ELSE 0 END) AS activites_validees,
    SUM(CASE WHEN a.statut IN ('REALISEE', 'ARCHIVEE') THEN 1 ELSE 0 END) AS activites_realisees,
    SUM(CASE WHEN a.statut = 'SOUMISE' THEN 1 ELSE 0 END) AS activites_en_attente,
    COALESCE(SUM(b.budget_reel), 0) AS total_budget_depense,
    COALESCE(SUM(b.nb_participants_reels), 0) AS total_participants,
    COUNT(CASE WHEN b.prix_obtenus IS NOT NULL AND TRIM(b.prix_obtenus) <> '' THEN 1 END) AS nb_activites_primees
FROM clubs c
LEFT JOIN utilisateurs p ON c.id_parrain = p.id_user
LEFT JOIN activites a ON c.id_club = a.id_club
LEFT JOIN bilans_activites b ON a.id_activite = b.id_activite
GROUP BY c.id_club, c.nom_club, c.sigle, c.type_entite, p.prenom, p.nom;