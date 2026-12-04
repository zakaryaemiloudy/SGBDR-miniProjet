USE enset_para_db;

DELIMITER $$

-- 1. Trigger: Empêcher le chevauchement de réservation de salle
DROP TRIGGER IF EXISTS trg_prevent_room_overlap_ins$$
CREATE TRIGGER trg_prevent_room_overlap_ins
BEFORE INSERT ON reservations_salles
FOR EACH ROW
BEGIN
    DECLARE v_conflict INT DEFAULT 0;
    DECLARE v_dispo BOOLEAN DEFAULT TRUE;

    SELECT disponible INTO v_dispo FROM salles WHERE id_salle = NEW.id_salle;
    IF v_dispo = FALSE THEN
        SIGNAL SQLSTATE '45000'
            SET MESSAGE_TEXT = 'Erreur SGBDR: Cette salle est actuellement indisponible.';
    END IF;

    IF NEW.statut_reservation IN ('EN_ATTENTE', 'CONFIRMEE') THEN
        SELECT COUNT(*) INTO v_conflict
        FROM reservations_salles
        WHERE id_salle = NEW.id_salle
          AND statut_reservation IN ('EN_ATTENTE', 'CONFIRMEE')
          AND NEW.date_debut < date_fin
          AND NEW.date_fin > date_debut;

        IF v_conflict > 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Conflit de réservation: La salle est déjà réservée sur ce créneau horaire.';
        END IF;
    END IF;
END$$

DROP TRIGGER IF EXISTS trg_prevent_room_overlap_upd$$
CREATE TRIGGER trg_prevent_room_overlap_upd
BEFORE UPDATE ON reservations_salles
FOR EACH ROW
BEGIN
    DECLARE v_conflict INT DEFAULT 0;

    IF NEW.statut_reservation IN ('EN_ATTENTE', 'CONFIRMEE') THEN
        SELECT COUNT(*) INTO v_conflict
        FROM reservations_salles
        WHERE id_salle = NEW.id_salle
          AND id_reservation <> NEW.id_reservation
          AND statut_reservation IN ('EN_ATTENTE', 'CONFIRMEE')
          AND NEW.date_debut < date_fin
          AND NEW.date_fin > date_debut;

        IF v_conflict > 0 THEN
            SIGNAL SQLSTATE '45000'
                SET MESSAGE_TEXT = 'Conflit de réservation: La salle est déjà réservée sur ce créneau horaire.';
        END IF;
    END IF;
END$$

-- 2. Triggers: Historique automatique des changements de statut d'une activité
DROP TRIGGER IF EXISTS trg_audit_activite_insert$$
CREATE TRIGGER trg_audit_activite_insert
AFTER INSERT ON activites
FOR EACH ROW
BEGIN
    INSERT INTO historique_statuts (id_activite, ancien_statut, nouveau_statut, modifie_par, commentaire)
    VALUES (NEW.id_activite, NULL, NEW.statut, NEW.id_createur, 'Création de l''activité');
END$$

DROP TRIGGER IF EXISTS trg_audit_activite_update$$
CREATE TRIGGER trg_audit_activite_update
AFTER UPDATE ON activites
FOR EACH ROW
BEGIN
    IF OLD.statut <> NEW.statut THEN
        INSERT INTO historique_statuts (id_activite, ancien_statut, nouveau_statut, modifie_par, commentaire)
        VALUES (
            NEW.id_activite,
            OLD.statut,
            NEW.statut,
            NEW.id_createur,
            CONCAT('Transition de statut: ', OLD.statut, ' -> ', NEW.statut)
        );
    END IF;
END$$

-- 3. Trigger: Synchroniser la décision de validation avec l'activité et sa salle
DROP TRIGGER IF EXISTS trg_sync_validation_decision$$
CREATE TRIGGER trg_sync_validation_decision
AFTER INSERT ON validations
FOR EACH ROW
BEGIN
    IF NEW.decision = 'VALIDEE' THEN
        UPDATE activites
        SET statut = 'VALIDEE'
        WHERE id_activite = NEW.id_activite;

        UPDATE reservations_salles
        SET statut_reservation = 'CONFIRMEE'
        WHERE id_activite = NEW.id_activite AND statut_reservation = 'EN_ATTENTE';

    ELSEIF NEW.decision = 'REJETEE' THEN
        UPDATE activites
        SET statut = 'REJETEE'
        WHERE id_activite = NEW.id_activite;

        UPDATE reservations_salles
        SET statut_reservation = 'REFUSEE',
            motif_rejet = NEW.commentaire
        WHERE id_activite = NEW.id_activite AND statut_reservation IN ('EN_ATTENTE', 'CONFIRMEE');

    ELSEIF NEW.decision = 'DEMANDE_MODIFICATION' THEN
        UPDATE activites
        SET statut = 'EN_REVISION'
        WHERE id_activite = NEW.id_activite;
    END IF;
END$$

-- 4. Procédure Stockée: Archivage des activités réalisées
DROP PROCEDURE IF EXISTS sp_archiver_activites_passees$$
CREATE PROCEDURE sp_archiver_activites_passees(IN p_jours INT)
BEGIN
    UPDATE activites
    SET statut = 'ARCHIVEE'
    WHERE statut = 'REALISEE'
      AND date_fin < DATE_SUB(NOW(), INTERVAL p_jours DAY);
END$$

DELIMITER ;