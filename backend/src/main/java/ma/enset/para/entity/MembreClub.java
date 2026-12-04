// MembreClub.java
package ma.enset.para.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "membres_club")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class MembreClub {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_membre_club")
    private Long idMembreClub;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_club", nullable = false)
    private Club club;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_user", nullable = false)
    private Utilisateur utilisateur;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_mandat", nullable = false)
    private Mandat mandat;

    @Column(nullable = false, length = 60)
    private String fonction;

    @Column(name = "est_bureau", nullable = false)
    private Boolean estBureau = false;

    @Column(name = "date_adhesion", nullable = false)
    private LocalDate dateAdhesion;
}