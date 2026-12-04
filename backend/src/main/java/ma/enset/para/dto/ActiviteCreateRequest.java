package ma.enset.para.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record ActiviteCreateRequest(
        String titre,
        String typeActivite,
        String description,
        String objectifs,
        LocalDateTime dateDebut,
        LocalDateTime dateFin,
        BigDecimal budgetEstime,
        String publicCible,
        Long idClub,
        Long idSalle
) {}
