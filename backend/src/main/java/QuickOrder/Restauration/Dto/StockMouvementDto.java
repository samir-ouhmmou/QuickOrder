package QuickOrder.Restauration.Dto;

import QuickOrder.Restauration.Model.TypeMouvement;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record StockMouvementDto(
        Long id,
        LocalDateTime dateMouvement,
        TypeMouvement type,
        BigDecimal quantite,
        String motif,
        Long ingredientId,
        String ingredientNom
) {
}
