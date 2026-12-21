package QuickOrder.Restauration.Dto;

import java.math.BigDecimal;

public record PlatDto(
        Long id,
        String nom,
        String description,
        BigDecimal prix,
        Boolean disponible,
        Long categorieId,
        String imageUrl,
        String allergenes,
        String infosImportantes,
        Integer tempsPreparationMinutes
) {
    public PlatDto(
            Long id,
            String nom,
            String description,
            BigDecimal prix,
            Boolean disponible,
            Long categorieId,
            String imageUrl
    ) {
        this(id, nom, description, prix, disponible, categorieId, imageUrl, null, null, null);
    }
}
