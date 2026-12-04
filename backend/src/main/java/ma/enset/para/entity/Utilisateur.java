package ma.enset.para.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "utilisateurs")
@Getter @Setter @NoArgsConstructor @AllArgsConstructor @Builder
public class Utilisateur {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_user")
    private Long idUser;

    @Column(name = "cne_ou_matricule", nullable = false, unique = true, length = 30)
    private String cneOuMatricule;

    @Column(nullable = false, length = 80)
    private String nom;

    @Column(nullable = false, length = 80)
    private String prenom;

    @Column(nullable = false, unique = true, length = 150)
    private String email;

    @JsonIgnore
    @Column(name = "mot_de_passe", nullable = false)
    private String motDePasse;

    @Column(length = 25)
    private String telephone;

    @Column(length = 80)
    private String filiere;

    @Column(length = 30)
    private String niveau;

    @Column(name = "photo_url")
    private String photoUrl;

    @Column(name = "role_systeme", nullable = false, length = 40)
    private String roleSysteme;

    @Column(nullable = false)
    private Boolean actif = true;

    @Column(name = "date_creation", insertable = false, updatable = false)
    private LocalDateTime dateCreation;
}