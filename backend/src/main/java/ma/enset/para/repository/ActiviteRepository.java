package ma.enset.para.repository;

import ma.enset.para.entity.Activite;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Map;

public interface ActiviteRepository extends JpaRepository<Activite, Long> {
    List<Activite> findByStatut(String statut);

    List<Activite> findByClub_IdClub(Long idClub);

    @Query(value = "SELECT * FROM v_calendrier_global ORDER BY date_debut ASC", nativeQuery = true)
    List<Map<String, Object>> getCalendrierGlobal();
}
