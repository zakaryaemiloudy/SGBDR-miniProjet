// Club.java
package ma.enset.para.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "clubs")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Club {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_club")
    private Long idClub;

    @Column(name = "nom_club", nullable = false, unique = true, length = 120)
    private String nomClub;

    @Column(nullable = false, unique = true, length = 20)
    private String sigle;

    @Column(name = "type_entite", nullable = false, length = 20)
    private String typeEntite = "CLUB";

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(name = "logo_url")
    private String logoUrl;

    @Column(name = "date_creation", nullable = false)
    private LocalDate dateCreation;

    @Column(nullable = false, length = 20)
    private String statut = "ACTIF";

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_parrain")
    private Utilisateur parrain;
}