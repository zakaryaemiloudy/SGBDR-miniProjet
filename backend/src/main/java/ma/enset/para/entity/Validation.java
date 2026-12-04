// Validation.java
package ma.enset.para.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "validations")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Validation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_validation")
    private Long idValidation;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_activite", nullable = false)
    private Activite activite;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_validateur", nullable = false)
    private Utilisateur validateur;

    @Column(nullable = false, length = 25)
    private String decision;

    @Column(columnDefinition = "TEXT")
    private String commentaire;

    @Column(name = "date_decision", insertable = false, updatable = false)
    private LocalDateTime dateDecision;
}