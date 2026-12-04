package ma.enset.para.controller;

import lombok.RequiredArgsConstructor;
import ma.enset.para.dto.ActiviteCreateRequest;
import ma.enset.para.dto.ValidationRequest;
import ma.enset.para.entity.Activite;
import ma.enset.para.entity.BilanActivite;
import ma.enset.para.entity.Club;
import ma.enset.para.entity.HistoriqueStatut;
import ma.enset.para.entity.Mandat;
import ma.enset.para.entity.ReservationSalle;
import ma.enset.para.entity.Salle;
import ma.enset.para.entity.Utilisateur;
import ma.enset.para.entity.Validation;
import ma.enset.para.repository.ActiviteRepository;
import ma.enset.para.repository.BilanActiviteRepository;
import ma.enset.para.repository.ClubRepository;
import ma.enset.para.repository.HistoriqueStatutRepository;
import ma.enset.para.repository.InscriptionActiviteRepository;
import ma.enset.para.repository.MandatRepository;
import ma.enset.para.repository.ReservationSalleRepository;
import ma.enset.para.repository.SalleRepository;
import ma.enset.para.repository.ValidationRepository;
import ma.enset.para.service.OwnershipService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/activites")
@RequiredArgsConstructor
public class ActiviteController {

    private final ActiviteRepository activiteRepository;
    private final ClubRepository clubRepository;
    private final MandatRepository mandatRepository;
    private final SalleRepository salleRepository;
    private final ReservationSalleRepository reservationRepository;
    private final ValidationRepository validationRepository;
    private final BilanActiviteRepository bilanRepository;
    private final HistoriqueStatutRepository historiqueRepository;
    private final InscriptionActiviteRepository inscriptionRepository;
    private final OwnershipService ownershipService;

    @GetMapping
    public List<Activite> getAllActivites(@AuthenticationPrincipal Utilisateur user) {
        List<Activite> activites = activiteRepository.findAll();
        if ("ETUDIANT".equals(user.getRoleSysteme())) {
            LocalDateTime now = LocalDateTime.now();
            return activites.stream()
                    .filter(activite -> "VALIDEE".equals(activite.getStatut()) && activite.getDateFin().isAfter(now))
                    .toList();
        }
        if ("PARRAIN_MARRAINE".equals(user.getRoleSysteme())) {
            return activites.stream().filter(activite -> activite.getClub().getParrain() != null
                    && activite.getClub().getParrain().getIdUser().equals(user.getIdUser())).toList();
        }
        if ("PRESIDENT_ADE".equals(user.getRoleSysteme()) || "PRESIDENT_CLUB".equals(user.getRoleSysteme())) {
            List<Long> managedIds = ownershipService.getManagedClubIds(user);
            return activites.stream().filter(activite -> managedIds.contains(activite.getClub().getIdClub())).toList();
        }
        return activites;
    }

    @GetMapping("/calendrier")
    public List<Map<String, Object>> getCalendrierGlobal(@AuthenticationPrincipal Utilisateur user) {
        List<Map<String, Object>> rows = activiteRepository.getCalendrierGlobal();
        String role = user == null ? "ETUDIANT" : user.getRoleSysteme();
        if ("ETUDIANT".equals(role)) {
            LocalDateTime now = LocalDateTime.now();
            return rows.stream().filter(row -> "VALIDEE".equals(row.get("statut_activite")))
                    .filter(row -> {
                        Object end = row.get("date_fin");
                        if (end instanceof java.sql.Timestamp timestamp) return timestamp.toLocalDateTime().isAfter(now);
                        if (end instanceof LocalDateTime dateTime) return dateTime.isAfter(now);
                        return end != null && LocalDateTime.parse(end.toString().replace(' ', 'T')).isAfter(now);
                    }).toList();
        }
        if ("PARRAIN_MARRAINE".equals(role) && user != null) {
            return rows.stream().filter(row -> {
                Club club = clubRepository.findById(((Number) row.get("id_club")).longValue()).orElse(null);
                return club != null && club.getParrain() != null && club.getParrain().getIdUser().equals(user.getIdUser());
            }).toList();
        }
        if ("PRESIDENT_ADE".equals(role) || "PRESIDENT_CLUB".equals(role)) {
            List<Long> managedIds = ownershipService.getManagedClubIds(user);
            return rows.stream().filter(row -> managedIds.contains(((Number) row.get("id_club")).longValue())).toList();
        }
        return rows;
    }

    @PostMapping
    @Transactional
    @PreAuthorize("hasAnyRole('PRESIDENT_CLUB', 'PRESIDENT_ADE', 'RESPONSABLE_VIE_ESTUDIANTINE')")
    public Activite createActivite(@RequestBody ActiviteCreateRequest req, @AuthenticationPrincipal Utilisateur user) {
        Club club = clubRepository.findById(req.idClub()).orElseThrow();
        ownershipService.assertCanManageClub(user, club.getIdClub());
        Mandat mandat = mandatRepository.findByEstActuelTrue().orElseThrow();

        Activite activite = Activite.builder()
                .titre(req.titre())
                .typeActivite(req.typeActivite())
                .description(req.description())
                .objectifs(req.objectifs())
                .dateDebut(req.dateDebut())
                .dateFin(req.dateFin())
                .budgetEstime(req.budgetEstime())
                .publicCible(req.publicCible())
                .statut("SOUMISE")
                .dateSoumission(LocalDateTime.now())
                .club(club)
                .mandat(mandat)
                .createur(user)
                .build();

        Activite saved = activiteRepository.save(activite);

        if (req.idSalle() != null) {
            Salle salle = salleRepository.findById(req.idSalle()).orElseThrow();
            ReservationSalle reservation = ReservationSalle.builder()
                    .activite(saved)
                    .salle(salle)
                    .dateDebut(req.dateDebut())
                    .dateFin(req.dateFin())
                    .statutReservation("EN_ATTENTE")
                    .build();
            reservationRepository.save(reservation);
        }

        return saved;
    }

    @PostMapping("/{id}/valider")
    @PreAuthorize("hasRole('RESPONSABLE_VIE_ESTUDIANTINE')")
    public Validation validerActivite(@PathVariable Long id, @RequestBody ValidationRequest req,
                                      @AuthenticationPrincipal Utilisateur validateur) {
        Activite activite = activiteRepository.findById(id).orElseThrow();
        if ("VALIDEE".equals(req.decision())) {
            if (activite.getClub().getParrain() != null && "EN_ATTENTE".equals(activite.getAvisParrain())) {
                throw new IllegalStateException("L'avis du parrain ou de la marraine est requis avant validation.");
            }
            boolean reservationEnAttente = reservationRepository.findByActivite_IdActivite(id).stream()
                    .anyMatch(reservation -> "EN_ATTENTE".equals(reservation.getStatutReservation()));
            if (reservationEnAttente) {
                throw new IllegalStateException("Les réservations de salle doivent être traitées avant validation.");
            }
        }
        Validation validation = Validation.builder()
                .activite(activite)
                .validateur(validateur)
                .decision(req.decision())
                .commentaire(req.commentaire())
                .build();
        return validationRepository.save(validation);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('PRESIDENT_CLUB', 'PRESIDENT_ADE', 'RESPONSABLE_VIE_ESTUDIANTINE')")
    public Activite updateActivite(@PathVariable Long id, @RequestBody Map<String, Object> payload,
                                   @AuthenticationPrincipal Utilisateur user) {
        Activite activite = activiteRepository.findById(id).orElseThrow();
        ownershipService.assertCanManageClub(user, activite.getClub().getIdClub());
        boolean isResponsible = "RESPONSABLE_VIE_ESTUDIANTINE".equals(user.getRoleSysteme());
        if (!isResponsible && !"EN_REVISION".equals(activite.getStatut())) {
            throw new AccessDeniedException("Seules les activités renvoyées en révision peuvent être modifiées.");
        }
        if (payload.containsKey("titre")) activite.setTitre(payload.get("titre").toString());
        if (payload.containsKey("description")) activite.setDescription(payload.get("description").toString());
        if (payload.containsKey("objectifs")) activite.setObjectifs(payload.get("objectifs").toString());
        if (payload.containsKey("afficheUrl")) activite.setAfficheUrl(payload.get("afficheUrl").toString());
        if (isResponsible && payload.containsKey("statut")) activite.setStatut(payload.get("statut").toString());
        else if (!isResponsible) activite.setStatut("SOUMISE");
        return activiteRepository.save(activite);
    }

    @PostMapping("/{id}/avis-parrain")
    @PreAuthorize("hasRole('PARRAIN_MARRAINE')")
    public Activite donnerAvisParrain(@PathVariable Long id, @RequestBody Map<String, String> body,
                                      @AuthenticationPrincipal Utilisateur parrain) {
        Activite activite = activiteRepository.findById(id).orElseThrow();
        ownershipService.assertIsParrainOfClub(parrain, activite.getClub());
        if (!"SOUMISE".equals(activite.getStatut())) {
            throw new IllegalStateException("L'avis ne peut être donné que sur une activité soumise.");
        }
        String avis = body.get("avis");
        if (!"FAVORABLE".equals(avis) && !"DEFAVORABLE".equals(avis)) {
            throw new IllegalArgumentException("L'avis doit être FAVORABLE ou DEFAVORABLE.");
        }
        activite.setAvisParrain(avis);
        activite.setCommentaireParrain(body.getOrDefault("commentaire", ""));
        return activiteRepository.save(activite);
    }

    @PostMapping("/{id}/inscrire")
    @PreAuthorize("hasRole('ETUDIANT')")
    public ma.enset.para.entity.InscriptionActivite inscrireActivite(
            @PathVariable Long id, @AuthenticationPrincipal Utilisateur etudiant) {
        Activite activite = activiteRepository.findById(id).orElseThrow();
        if (!"VALIDEE".equals(activite.getStatut()) || !activite.getDateFin().isAfter(LocalDateTime.now())) {
            throw new IllegalStateException("Les inscriptions ne sont ouvertes que pour les activités validées à venir.");
        }
        if (inscriptionRepository.existsByActivite_IdActiviteAndUtilisateur_IdUser(id, etudiant.getIdUser())) {
            throw new IllegalStateException("Vous êtes déjà inscrit à cette activité.");
        }
        return inscriptionRepository.save(ma.enset.para.entity.InscriptionActivite.builder()
                .activite(activite)
                .utilisateur(etudiant)
                .build());
    }

    @PostMapping("/{id}/bilan")
    @Transactional
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'PRESIDENT_CLUB', 'PRESIDENT_ADE')")
    public BilanActivite enregistrerBilan(@PathVariable Long id, @RequestBody BilanActivite bilanPayload,
                                         @AuthenticationPrincipal Utilisateur user) {
        Activite activite = activiteRepository.findById(id).orElseThrow();
        ownershipService.assertCanManageClub(user, activite.getClub().getIdClub());
        activite.setStatut("REALISEE");
        activiteRepository.save(activite);

        bilanPayload.setActivite(activite);
        return bilanRepository.save(bilanPayload);
    }

    @GetMapping("/{id}/bilan")
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'PRESIDENT_CLUB', 'PRESIDENT_ADE', 'PARRAIN_MARRAINE')")
    public BilanActivite getBilan(@PathVariable Long id, @AuthenticationPrincipal Utilisateur user) {
        Activite activite = activiteRepository.findById(id).orElseThrow();
        if ("PARRAIN_MARRAINE".equals(user.getRoleSysteme())) {
            ownershipService.assertIsParrainOfClub(user, activite.getClub());
        } else {
            ownershipService.assertCanManageClub(user, activite.getClub().getIdClub());
        }
        return bilanRepository.findByActivite_IdActivite(id).orElse(null);
    }

    @GetMapping("/{id}/reservations")
    @PreAuthorize("hasRole('RESPONSABLE_VIE_ESTUDIANTINE')")
    public List<ReservationSalle> getReservationsByActivite(@PathVariable Long id) {
        return reservationRepository.findByActivite_IdActivite(id);
    }

    @PostMapping("/{id}/archiver")
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'ADMINISTRATION')")
    public Activite archiverActivite(@PathVariable Long id) {
        Activite activite = activiteRepository.findById(id).orElseThrow();
        activite.setStatut("ARCHIVEE");
        return activiteRepository.save(activite);
    }

    @GetMapping("/{id}/historique")
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'PRESIDENT_CLUB', 'PRESIDENT_ADE', 'PARRAIN_MARRAINE')")
    public List<HistoriqueStatut> getHistorique(@PathVariable Long id, @AuthenticationPrincipal Utilisateur user) {
        Activite activite = activiteRepository.findById(id).orElseThrow();
        if ("PARRAIN_MARRAINE".equals(user.getRoleSysteme())) {
            ownershipService.assertIsParrainOfClub(user, activite.getClub());
        } else {
            ownershipService.assertCanManageClub(user, activite.getClub().getIdClub());
        }
        return historiqueRepository.findByIdActiviteOrderByDateChangementAsc(id);
    }
}
