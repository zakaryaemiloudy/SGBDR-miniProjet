package ma.enset.para.repository;

import ma.enset.para.entity.Validation;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ValidationRepository extends JpaRepository<Validation, Long> {
    List<Validation> findByActivite_IdActiviteOrderByDateDecisionDesc(Long idActivite);
}
