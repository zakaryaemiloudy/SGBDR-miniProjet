// HistoriqueStatut.java
package ma.enset.para.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "historique_statuts")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class HistoriqueStatut {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_historique")
    private Long idHistorique;

    @Column(name = "id_activite", nullable = false)
    private Long idActivite;

    @Column(name = "ancien_statut", length = 30)
    private String ancienStatut;

    @Column(name = "nouveau_statut", nullable = false, length = 30)
    private String nouveauStatut;

    @Column(name = "modifie_par")
    private Long modifiePar;

    @Column(length = 255)
    private String commentaire;

    @Column(name = "date_changement", insertable = false, updatable = false)
    private LocalDateTime dateChangement;
}