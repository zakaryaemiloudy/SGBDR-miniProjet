// ReservationSalle.java
package ma.enset.para.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "reservations_salles")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class ReservationSalle {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_reservation")
    private Long idReservation;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_activite", nullable = false)
    private Activite activite;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_salle", nullable = false)
    private Salle salle;

    @Column(name = "date_debut", nullable = false)
    private LocalDateTime dateDebut;

    @Column(name = "date_fin", nullable = false)
    private LocalDateTime dateFin;

    @Column(name = "statut_reservation", nullable = false, length = 25)
    private String statutReservation = "EN_ATTENTE";

    @Column(name = "motif_rejet")
    private String motifRejet;
}