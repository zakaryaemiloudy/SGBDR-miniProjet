package ma.enset.para.repository;

import ma.enset.para.entity.HistoriqueStatut;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface HistoriqueStatutRepository extends JpaRepository<HistoriqueStatut, Long> {
    List<HistoriqueStatut> findByIdActiviteOrderByDateChangementAsc(Long idActivite);
}
