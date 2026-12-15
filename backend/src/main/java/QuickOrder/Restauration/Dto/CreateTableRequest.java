package QuickOrder.Restauration.Dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public record CreateTableRequest(
        @NotNull @Min(1) Integer numero,
        @NotNull @Min(1) Integer capacite
) {
}
