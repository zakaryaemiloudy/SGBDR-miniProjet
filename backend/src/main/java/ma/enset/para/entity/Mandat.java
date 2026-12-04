// Mandat.java
package ma.enset.para.entity;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDate;

@Entity
@Table(name = "mandats")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Mandat {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_mandat")
    private Long idMandat;

    @Column(nullable = false, unique = true, length = 30)
    private String libelle;

    @Column(name = "date_debut", nullable = false)
    private LocalDate dateDebut;

    @Column(name = "date_fin", nullable = false)
    private LocalDate dateFin;

    @Column(name = "est_actuel", nullable = false)
    private Boolean estActuel = false;
}