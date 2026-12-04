package ma.enset.para.controller;

import lombok.RequiredArgsConstructor;
import ma.enset.para.dto.ReservationPeriod;
import ma.enset.para.entity.ReservationSalle;
import ma.enset.para.entity.Salle;
import ma.enset.para.repository.ReservationSalleRepository;
import ma.enset.para.repository.SalleRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/salles")
@RequiredArgsConstructor
public class SalleController {

    private final SalleRepository salleRepository;
    private final ReservationSalleRepository reservationRepository;

    @GetMapping
    public List<Salle> getAllSalles() {
        return salleRepository.findAll();
    }

    @GetMapping("/{idSalle}/disponibilites")
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'PRESIDENT_ADE', 'PRESIDENT_CLUB')")
    public List<ReservationPeriod> getDisponibilites(@PathVariable Long idSalle,
                                                      @RequestParam LocalDateTime debut,
                                                      @RequestParam LocalDateTime fin) {
        if (!salleRepository.existsById(idSalle)) {
            throw new java.util.NoSuchElementException("Salle introuvable.");
        }
        if (!fin.isAfter(debut)) {
            throw new IllegalArgumentException("La fin de la période doit être après son début.");
        }
        return reservationRepository
                .findBySalle_IdSalleAndDateDebutLessThanAndDateFinGreaterThanAndStatutReservationIn(
                        idSalle, fin, debut, List.of("EN_ATTENTE", "CONFIRMEE"))
                .stream()
                .map(reservation -> new ReservationPeriod(reservation.getDateDebut(), reservation.getDateFin()))
                .toList();
    }

    @PostMapping
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'ADMINISTRATION')")
    public Salle createSalle(@RequestBody Salle salle) {
        if (salle.getDisponible() == null) salle.setDisponible(true);
        return salleRepository.save(salle);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'ADMINISTRATION')")
    public Salle updateSalle(@PathVariable Long id, @RequestBody Salle updated) {
        Salle salle = salleRepository.findById(id).orElseThrow();
        salle.setCodeSalle(updated.getCodeSalle());
        salle.setNomSalle(updated.getNomSalle());
        salle.setTypeEspace(updated.getTypeEspace());
        salle.setCapacite(updated.getCapacite());
        salle.setEquipements(updated.getEquipements());
        salle.setDisponible(updated.getDisponible());
        return salleRepository.save(salle);
    }

    @GetMapping("/reservations")
    public List<ReservationSalle> getAllReservations() {
        return reservationRepository.findAll();
    }

    @PutMapping("/reservations/{id}/statut")
    @PreAuthorize("hasAnyRole('RESPONSABLE_VIE_ESTUDIANTINE', 'ADMINISTRATION')")
    public ReservationSalle updateReservationStatut(@PathVariable Long id, @RequestBody Map<String, String> body) {
        ReservationSalle reservation = reservationRepository.findById(id).orElseThrow();
        reservation.setStatutReservation(body.get("statut"));
        if (body.containsKey("motifRejet")) reservation.setMotifRejet(body.get("motifRejet"));
        return reservationRepository.save(reservation);
    }
}
