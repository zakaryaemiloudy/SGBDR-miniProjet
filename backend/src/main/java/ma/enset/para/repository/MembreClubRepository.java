package ma.enset.para.repository;

import ma.enset.para.entity.MembreClub;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Map;

public interface MembreClubRepository extends JpaRepository<MembreClub, Long> {
    List<MembreClub> findByClub_IdClubAndMandat_IdMandat(Long idClub, Long idMandat);

    List<MembreClub> findByUtilisateur_IdUser(Long idUser);

    @Query(value = "SELECT * FROM v_trombinoscope WHERE id_club = :idClub AND est_actuel = TRUE ORDER BY est_bureau DESC, fonction ASC", nativeQuery = true)
    List<Map<String, Object>> getTrombinoscopeActuel(@Param("idClub") Long idClub);
}
