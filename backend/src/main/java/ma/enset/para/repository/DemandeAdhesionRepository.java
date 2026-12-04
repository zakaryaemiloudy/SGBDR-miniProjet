package ma.enset.para.repository;

import ma.enset.para.entity.DemandeAdhesion;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DemandeAdhesionRepository extends JpaRepository<DemandeAdhesion, Long> {
    List<DemandeAdhesion> findByClub_IdClubAndStatutDemande(Long idClub, String statutDemande);

    List<DemandeAdhesion> findByUtilisateur_IdUser(Long idUser);

    boolean existsByClub_IdClubAndUtilisateur_IdUserAndStatutDemande(Long idClub, Long idUser, String statutDemande);
}
