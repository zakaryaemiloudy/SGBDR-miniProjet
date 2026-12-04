package ma.enset.para.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import ma.enset.para.entity.Mandat;

public interface MandatRepository extends JpaRepository<Mandat, Long> {
    Optional<Mandat> findByEstActuelTrue();
}
