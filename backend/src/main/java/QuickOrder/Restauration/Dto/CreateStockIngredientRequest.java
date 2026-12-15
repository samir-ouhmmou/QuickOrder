package QuickOrder.Restauration.Dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record CreateStockIngredientRequest(
        @NotBlank @Size(max = 100) String nom,
        @NotBlank @Size(max = 30) String unit,
        @NotNull @Min(0) Integer quantiteStock,
        @NotNull @Min(0) Integer seuilAlert
) {
}
