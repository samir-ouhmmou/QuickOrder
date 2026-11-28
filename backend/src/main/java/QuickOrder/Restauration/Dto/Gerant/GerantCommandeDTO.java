package QuickOrder.Restauration.Dto.Gerant;

import QuickOrder.Restauration.Model.EtatCommande;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class GerantCommandeDTO {

    private Long id;
    private LocalDateTime dateCreation;
    private EtatCommande etat;
    private BigDecimal montantTotal;
    private String commentaire;
    private String nomClient;
    private Integer numeroTable;
    private List<LigneCommandeDTO> lignes;

    @Data
    @AllArgsConstructor
    @NoArgsConstructor
    public static class LigneCommandeDTO {
        private Long id;
        private String nomPlat;
        private Integer quantite;
        private BigDecimal prixUnitaire;
        private BigDecimal sousTotal;
    }
}
