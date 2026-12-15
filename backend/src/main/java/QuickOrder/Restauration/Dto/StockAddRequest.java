package QuickOrder.Restauration.Dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record StockAddRequest(
        @NotNull @Min(1) Integer quantite,
        String motif
) {
}
