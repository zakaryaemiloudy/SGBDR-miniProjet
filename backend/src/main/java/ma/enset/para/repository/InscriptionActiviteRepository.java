package ma.enset.para.repository;

import ma.enset.para.entity.InscriptionActivite;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface InscriptionActiviteRepository extends JpaRepository<InscriptionActivite, Long> {
    List<InscriptionActivite> findByUtilisateur_IdUser(Long idUser);

    long countByActivite_IdActivite(Long idActivite);

    boolean existsByActivite_IdActiviteAndUtilisateur_IdUser(Long idActivite, Long idUser);
}
