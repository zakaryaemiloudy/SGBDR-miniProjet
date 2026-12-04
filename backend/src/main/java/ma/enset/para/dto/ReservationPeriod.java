package ma.enset.para.dto;

import java.time.LocalDateTime;

public record ReservationPeriod(LocalDateTime dateDebut, LocalDateTime dateFin) {}