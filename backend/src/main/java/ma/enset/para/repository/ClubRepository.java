package ma.enset.para.repository;

import java.util.List;
import java.util.Map;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import ma.enset.para.entity.Club;

public interface ClubRepository extends JpaRepository<Club, Long> {
    List<Club> findByTypeEntite(String typeEntite);

    @Query(value = "SELECT * FROM v_dashboard_clubs", nativeQuery = true)
    List<Map<String, Object>> getDashboardStats();
}
