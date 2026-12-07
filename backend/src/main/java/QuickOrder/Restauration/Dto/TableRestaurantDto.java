package QuickOrder.Restauration.Dto;

import QuickOrder.Restauration.Model.Etat;

public record TableRestaurantDto(
        Long id,
        int numero,
        int capacite,
        Etat etat
) {
}
