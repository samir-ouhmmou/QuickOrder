package QuickOrder.Restauration.Dto.Gerant;

public record AlerteStockDTO(
        Long ingredientId,
        String nom,
        int quantiteStock,
        String unite,
        int seuilAlerte
) {
}
