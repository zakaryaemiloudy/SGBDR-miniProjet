// Salle.java
package ma.enset.para.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "salles")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Salle {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_salle")
    private Long idSalle;

    @Column(name = "code_salle", nullable = false, unique = true, length = 30)
    private String codeSalle;

    @Column(name = "nom_salle", nullable = false, length = 100)
    private String nomSalle;

    @Column(name = "type_espace", nullable = false, length = 40)
    private String typeEspace;

    @Column(nullable = false)
    private Integer capacite;

    @Column(columnDefinition = "TEXT")
    private String equipements;

    @Column(nullable = false)
    private Boolean disponible = true;
}