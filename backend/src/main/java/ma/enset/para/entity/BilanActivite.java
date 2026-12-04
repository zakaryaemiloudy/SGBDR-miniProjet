// BilanActivite.java
package ma.enset.para.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "bilans_activites")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class BilanActivite {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_bilan")
    private Long idBilan;

    @OneToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_activite", nullable = false, unique = true)
    private Activite activite;

    @Column(name = "nb_participants_reels")
    private Integer nbParticipantsReels = 0;

    @Column(name = "budget_reel", precision = 10, scale = 2)
    private BigDecimal budgetReel = BigDecimal.ZERO;

    @Column(name = "prix_obtenus", columnDefinition = "TEXT")
    private String prixObtenus;

    @Column(name = "resume_deroulement", nullable = false, columnDefinition = "TEXT")
    private String resumeDeroulement;

    @Column(columnDefinition = "TEXT")
    private String recommandations;

    @Column(name = "date_bilan", insertable = false, updatable = false)
    private LocalDateTime dateBilan;
}