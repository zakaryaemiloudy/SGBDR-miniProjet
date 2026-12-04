package ma.enset.para.service;

import lombok.RequiredArgsConstructor;
import ma.enset.para.entity.Club;
import ma.enset.para.entity.Utilisateur;
import ma.enset.para.repository.ClubRepository;
import ma.enset.para.repository.MandatRepository;
import ma.enset.para.repository.MembreClubRepository;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class OwnershipService {

    private final ClubRepository clubRepository;
    private final MembreClubRepository membreClubRepository;
    private final MandatRepository mandatRepository;

    public List<Long> getManagedClubIds(Utilisateur user) {
        if ("RESPONSABLE_VIE_ESTUDIANTINE".equals(user.getRoleSysteme())) {
            return clubRepository.findAll().stream().map(Club::getIdClub).toList();
        }
        var mandat = mandatRepository.findByEstActuelTrue().orElse(null);
        if (mandat == null) return List.of();
        return membreClubRepository.findByUtilisateur_IdUser(user.getIdUser())
                .stream()
            .filter(membre -> membre.getMandat().getIdMandat().equals(mandat.getIdMandat())
                && Boolean.TRUE.equals(membre.getEstBureau()))
                .filter(membre -> switch (user.getRoleSysteme()) {
                    case "PRESIDENT_ADE" -> "ADE".equals(membre.getClub().getTypeEntite());
                    case "PRESIDENT_CLUB" -> "CLUB".equals(membre.getClub().getTypeEntite());
                    default -> false;
                })
                .map(membre -> membre.getClub().getIdClub())
                .distinct()
                .toList();
    }

    public void assertCanManageClub(Utilisateur user, Long idClub) {
        if ("RESPONSABLE_VIE_ESTUDIANTINE".equals(user.getRoleSysteme())) return;

        Club club = clubRepository.findById(idClub)
                .orElseThrow(() -> new AccessDeniedException("Entité introuvable."));
        if ("PRESIDENT_ADE".equals(user.getRoleSysteme()) && !"ADE".equals(club.getTypeEntite())) {
            throw new AccessDeniedException("Le Président de l'ADE ne peut gérer que l'ADE.");
        }
        if ("PRESIDENT_CLUB".equals(user.getRoleSysteme()) && !"CLUB".equals(club.getTypeEntite())) {
            throw new AccessDeniedException("Un Président de club ne peut gérer que son club.");
        }
        if (!getManagedClubIds(user).contains(idClub)) {
            throw new AccessDeniedException("Vous n'êtes pas responsable de cette entité.");
        }
    }

    public void assertIsParrainOfClub(Utilisateur user, Club club) {
        if (club.getParrain() == null || !club.getParrain().getIdUser().equals(user.getIdUser())) {
            throw new AccessDeniedException("Vous n'êtes pas le parrain/marraine de ce club.");
        }
    }
}
