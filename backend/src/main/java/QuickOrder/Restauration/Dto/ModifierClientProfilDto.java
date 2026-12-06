package QuickOrder.Restauration.Dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ModifierClientProfilDto(
        @NotBlank @Size(max = 100) String nom,
        @NotBlank @Size(max = 100) String prenom
) {
}
