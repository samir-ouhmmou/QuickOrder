package QuickOrder.Restauration.Dto.Admin;


import QuickOrder.Restauration.Model.EtatCommande;
import lombok.AllArgsConstructor;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class CommandeRecenteDTO {
    private Long id;
    private String client;
    private LocalDateTime date;
    private BigDecimal total;
    private EtatCommande statut;
}