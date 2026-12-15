package QuickOrder.Restauration.Dto;

public record StockIngredientDto(
        Long id,
        String nom,
        String unit,
        int quantiteStock,
        int seuilAlert,
        boolean stockFaible
) {
}
