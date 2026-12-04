// Activite.java
package ma.enset.para.entity;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "activites")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Activite {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_activite")
    private Long idActivite;

    @Column(nullable = false, length = 180)
    private String titre;

    @Column(name = "type_activite", nullable = false, length = 50)
    private String typeActivite;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String objectifs;

    @Column(name = "date_debut", nullable = false)
    private LocalDateTime dateDebut;

    @Column(name = "date_fin", nullable = false)
    private LocalDateTime dateFin;

    @Column(name = "budget_estime", precision = 10, scale = 2)
    @Builder.Default
    private BigDecimal budgetEstime = BigDecimal.ZERO;

    @Column(name = "public_cible", length = 100)
    private String publicCible;

    @Column(name = "affiche_url")
    private String afficheUrl;

    @Column(name = "avis_parrain", length = 30)
    @Builder.Default
    private String avisParrain = "EN_ATTENTE";

    @Column(name = "commentaire_parrain", columnDefinition = "TEXT")
    private String commentaireParrain;

    @Column(nullable = false, length = 30)
    @Builder.Default
    private String statut = "BROUILLON";

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_club", nullable = false)
    private Club club;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_mandat", nullable = false)
    private Mandat mandat;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_createur", nullable = false)
    private Utilisateur createur;

    @Column(name = "date_soumission")
    private LocalDateTime dateSoumission;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;
}