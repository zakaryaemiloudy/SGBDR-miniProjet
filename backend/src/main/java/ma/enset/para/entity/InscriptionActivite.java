package ma.enset.para.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "inscriptions_activites", uniqueConstraints = @UniqueConstraint(columnNames = {"id_activite", "id_user"}))
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class InscriptionActivite {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_inscription")
    private Long idInscription;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_activite", nullable = false)
    private Activite activite;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_user", nullable = false)
    private Utilisateur utilisateur;

    @Column(name = "date_inscription", insertable = false, updatable = false)
    private LocalDateTime dateInscription;
}
