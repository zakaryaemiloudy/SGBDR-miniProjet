package ma.enset.para.repository;

import ma.enset.para.entity.BilanActivite;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface BilanActiviteRepository extends JpaRepository<BilanActivite, Long> {
    Optional<BilanActivite> findByActivite_IdActivite(Long idActivite);
}
