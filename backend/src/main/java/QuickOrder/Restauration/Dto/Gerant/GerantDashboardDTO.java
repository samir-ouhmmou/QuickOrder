package QuickOrder.Restauration.Dto.Gerant;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class GerantDashboardDTO {

    private long commandesDuJour;
    private long commandesEnAttente;
    private BigDecimal chiffreAffairesDuJour;
    private long tablesOccupees;
    private List<AlerteStockDTO> alertesStock;
}
