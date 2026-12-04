package ma.enset.para.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "demandes_adhesion")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class DemandeAdhesion {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_demande")
    private Long idDemande;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_club", nullable = false)
    private Club club;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_user", nullable = false)
    private Utilisateur utilisateur;

    @Column(columnDefinition = "TEXT")
    private String motivation;

    @Column(name = "statut_demande", nullable = false, length = 25)
    @Builder.Default
    private String statutDemande = "EN_ATTENTE";

    @Column(name = "date_demande", insertable = false, updatable = false)
    private LocalDateTime dateDemande;
}
