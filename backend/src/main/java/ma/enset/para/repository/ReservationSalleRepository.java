package ma.enset.para.repository;

import ma.enset.para.entity.ReservationSalle;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;
import java.util.List;

public interface ReservationSalleRepository extends JpaRepository<ReservationSalle, Long> {
    List<ReservationSalle> findByActivite_IdActivite(Long idActivite);

    List<ReservationSalle> findBySalle_IdSalleAndDateDebutLessThanAndDateFinGreaterThanAndStatutReservationIn(
            Long idSalle, LocalDateTime dayEnd, LocalDateTime dayStart, List<String> statuses);
}
