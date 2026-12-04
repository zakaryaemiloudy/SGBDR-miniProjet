package ma.enset.para.controller;

import lombok.RequiredArgsConstructor;
import ma.enset.para.entity.*;
import ma.enset.para.repository.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import ma.enset.para.service.OwnershipService;

@RestController
@RequestMapping("/api/clubs")
@RequiredArgsConstructor
public class ClubController {

    private final ClubRepository clubRepository;
    private final MembreClubRepository membreClubRepository;
    private final MandatRepository mandatRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final PasswordEncoder passwordEncoder;
    private final DemandeAdhesionRepository demandeAdhesionRepository;
    private final OwnershipService ownershipService;

    @GetMapping
    public List<Club> getAllClubs(@AuthenticationPrincipal Utilisateur user) {
        List<Club> clubs = clubRepository.findAll();
        if (user == null || "ETUDIANT".equals(user.getRoleSysteme())) {
            return clubs.stream().filter(club -> "ACTIF".equals(club.getStatut())).toList();
        }
        if ("PARRAIN_MARRAINE".equals(user.getRoleSysteme())) {
            return clubs.stream().filter(club -> club.getParrain() != null
                    && club.getParrain().getIdUser().equals(user.getIdUser())).toList();
        }
        return clubs;
    }

    @PostMapping
    @PreAuthorize("hasRole('RESPONSABLE_VIE_ESTUDIANTINE')")
    public Club createClub(@RequestBody Map<String, Object> payload) {
        Utilisateur parrain = null;
        if (payload.get("idParrain") != null && !payload.get("idParrain").toString().isEmpty()) {
            parrain = utilisateurRepository.findById(Long.valueOf(payload.get("idParrain").toString())).orElse(null);
        }
        Club club = Club.builder()
                .nomClub(payload.get("nomClub").toString())
                .sigle(payload.get("sigle").toString())
                .typeEntite(payload.getOrDefault("typeEntite", "CLUB").toString())
                .description(payload.getOrDefault("description", "").toString())
                .dateCreation(LocalDate.now())
                .statut("ACTIF")
                .parrain(parrain)
                .build();
        return clubRepository.save(club);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'PRESIDENT_CLUB', 'PRESIDENT_ADE')")
    public Club updateClub(@PathVariable Long id, @RequestBody Map<String, Object> payload,
                           @AuthenticationPrincipal Utilisateur user) {
        Club club = clubRepository.findById(id).orElseThrow();
        ownershipService.assertCanManageClub(user, id);
        if (payload.containsKey("nomClub")) club.setNomClub(payload.get("nomClub").toString());
        if (payload.containsKey("description")) club.setDescription(payload.get("description").toString());
        if (payload.containsKey("logoUrl")) club.setLogoUrl(payload.get("logoUrl").toString());
        if ("RESPONSABLE_VIE_ESTUDIANTINE".equals(user.getRoleSysteme()) && payload.containsKey("statut")) {
            club.setStatut(payload.get("statut").toString());
        }
        if ("RESPONSABLE_VIE_ESTUDIANTINE".equals(user.getRoleSysteme()) && payload.containsKey("idParrain")) {
            Object parrainId = payload.get("idParrain");
            club.setParrain(parrainId == null || parrainId.toString().isEmpty()
                    ? null
                    : utilisateurRepository.findById(Long.valueOf(parrainId.toString())).orElse(null));
        }
        return clubRepository.save(club);
    }

    @GetMapping("/{id}/trombinoscope")
    public List<Map<String, Object>> getTrombinoscope(@PathVariable Long id,
                                                       @AuthenticationPrincipal Utilisateur user) {
        Club club = clubRepository.findById(id).orElseThrow();
        if (user != null && "PARRAIN_MARRAINE".equals(user.getRoleSysteme())) {
            ownershipService.assertIsParrainOfClub(user, club);
        }
        if ((user == null || "ETUDIANT".equals(user.getRoleSysteme())) && !"ACTIF".equals(club.getStatut())) {
            throw new org.springframework.security.access.AccessDeniedException("Ce club n'est pas accessible au public.");
        }
        return membreClubRepository.getTrombinoscopeActuel(id);
    }

    @PostMapping("/{idClub}/membres")
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'PRESIDENT_ADE', 'PRESIDENT_CLUB')")
    public MembreClub addMembre(@PathVariable Long idClub, @RequestBody Map<String, Object> payload,
                                @AuthenticationPrincipal Utilisateur actor) {
        ownershipService.assertCanManageClub(actor, idClub);
        var club = clubRepository.findById(idClub).orElseThrow();
        var mandat = mandatRepository.findByEstActuelTrue().orElseThrow();

        Utilisateur user;
        if (payload.get("idUser") != null && !payload.get("idUser").toString().isEmpty()) {
            user = utilisateurRepository.findById(Long.valueOf(payload.get("idUser").toString())).orElseThrow();
        } else {
            String temporaryPassword = payload.get("password") == null ? "" : payload.get("password").toString();
            if (temporaryPassword.isBlank()) {
                throw new IllegalArgumentException("Un mot de passe temporaire est requis pour créer ce compte.");
            }
            user = Utilisateur.builder()
                    .cneOuMatricule(payload.get("cneOuMatricule").toString())
                    .nom(payload.get("nom").toString())
                    .prenom(payload.get("prenom").toString())
                    .email(payload.get("email").toString())
                    .motDePasse(passwordEncoder.encode(temporaryPassword))
                    .filiere(payload.getOrDefault("filiere", "").toString())
                    .niveau(payload.getOrDefault("niveau", "").toString())
                    .photoUrl(payload.get("photoUrl") != null ? payload.get("photoUrl").toString() : null)
                    .roleSysteme("ETUDIANT")
                    .actif(true)
                    .build();
            user = utilisateurRepository.save(user);
        }

        MembreClub membre = MembreClub.builder()
                .club(club)
                .utilisateur(user)
                .mandat(mandat)
                .fonction(payload.get("fonction").toString())
                .estBureau(Boolean.TRUE.equals(payload.get("estBureau")))
                .dateAdhesion(LocalDate.now())
                .build();
        return membreClubRepository.save(membre);
    }

    @PutMapping("/membres/{idMembreClub}")
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'PRESIDENT_ADE', 'PRESIDENT_CLUB')")
    public MembreClub updateMembre(@PathVariable Long idMembreClub, @RequestBody Map<String, Object> payload,
                                   @AuthenticationPrincipal Utilisateur user) {
        MembreClub membre = membreClubRepository.findById(idMembreClub).orElseThrow();
        ownershipService.assertCanManageClub(user, membre.getClub().getIdClub());
        if (payload.containsKey("fonction")) membre.setFonction(payload.get("fonction").toString());
        if (payload.containsKey("estBureau")) membre.setEstBureau(Boolean.TRUE.equals(payload.get("estBureau")));
        return membreClubRepository.save(membre);
    }

    @DeleteMapping("/membres/{idMembreClub}")
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'PRESIDENT_ADE', 'PRESIDENT_CLUB')")
    public void removeMembre(@PathVariable Long idMembreClub, @AuthenticationPrincipal Utilisateur user) {
        MembreClub membre = membreClubRepository.findById(idMembreClub).orElseThrow();
        ownershipService.assertCanManageClub(user, membre.getClub().getIdClub());
        membreClubRepository.delete(membre);
    }

    @GetMapping("/mes-entites")
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'PRESIDENT_ADE', 'PRESIDENT_CLUB')")
    public List<Long> getMesEntites(@AuthenticationPrincipal Utilisateur user) {
        return ownershipService.getManagedClubIds(user);
    }

    @PostMapping("/{idClub}/postuler")
    @PreAuthorize("hasRole('ETUDIANT')")
    public DemandeAdhesion postulerClub(@PathVariable Long idClub, @RequestBody Map<String, String> body,
                                        @AuthenticationPrincipal Utilisateur etudiant) {
        Club club = clubRepository.findById(idClub).orElseThrow();
        if (!"CLUB".equals(club.getTypeEntite()) || !"ACTIF".equals(club.getStatut())) {
            throw new org.springframework.security.access.AccessDeniedException("Les candidatures sont ouvertes uniquement aux clubs actifs.");
        }
        if (demandeAdhesionRepository.existsByClub_IdClubAndUtilisateur_IdUserAndStatutDemande(
                idClub, etudiant.getIdUser(), "EN_ATTENTE")) {
            throw new org.springframework.security.access.AccessDeniedException("Une demande est déjà en attente pour ce club.");
        }
        return demandeAdhesionRepository.save(DemandeAdhesion.builder()
                .club(club)
                .utilisateur(etudiant)
                .motivation(body.getOrDefault("motivation", ""))
                .statutDemande("EN_ATTENTE")
                .build());
    }

    @GetMapping("/{idClub}/demandes")
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'PRESIDENT_ADE', 'PRESIDENT_CLUB')")
    public List<DemandeAdhesion> getDemandesClub(@PathVariable Long idClub,
                                                  @AuthenticationPrincipal Utilisateur user) {
        ownershipService.assertCanManageClub(user, idClub);
        return demandeAdhesionRepository.findByClub_IdClubAndStatutDemande(idClub, "EN_ATTENTE");
    }

    @PostMapping("/demandes/{idDemande}/traiter")
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'PRESIDENT_ADE', 'PRESIDENT_CLUB')")
    @Transactional
    public DemandeAdhesion traiterDemande(@PathVariable Long idDemande, @RequestBody Map<String, String> body,
                                           @AuthenticationPrincipal Utilisateur user) {
        DemandeAdhesion demande = demandeAdhesionRepository.findById(idDemande).orElseThrow();
        ownershipService.assertCanManageClub(user, demande.getClub().getIdClub());
        if (!"EN_ATTENTE".equals(demande.getStatutDemande())) {
            throw new org.springframework.security.access.AccessDeniedException("Cette demande a déjà été traitée.");
        }
        String decision = body.get("decision");
        if (!"ACCEPTEE".equals(decision) && !"REFUSEE".equals(decision)) {
            throw new IllegalArgumentException("La décision doit être ACCEPTEE ou REFUSEE.");
        }
        if ("ACCEPTEE".equals(decision)) {
            var mandat = mandatRepository.findByEstActuelTrue().orElseThrow();
            membreClubRepository.save(MembreClub.builder()
                    .club(demande.getClub())
                    .utilisateur(demande.getUtilisateur())
                    .mandat(mandat)
                    .fonction("MEMBRE")
                    .estBureau(false)
                    .dateAdhesion(LocalDate.now())
                    .build());
        }
        demande.setStatutDemande(decision);
        return demandeAdhesionRepository.save(demande);
    }

    @GetMapping("/parrains")
    @PreAuthorize("hasRole('RESPONSABLE_VIE_ESTUDIANTINE')")
    public List<Utilisateur> getParrains() {
        return utilisateurRepository.findByRoleSysteme("PARRAIN_MARRAINE");
    }

    @GetMapping("/utilisateurs")
    @PreAuthorize("hasRole('RESPONSABLE_VIE_ESTUDIANTINE')")
    public List<Utilisateur> getAllUsers() {
        return utilisateurRepository.findAll();
    }

    @GetMapping("/dashboard")
    public List<Map<String, Object>> getDashboardStats() {
        return clubRepository.getDashboardStats();
    }
}
