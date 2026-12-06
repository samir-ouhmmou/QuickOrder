package QuickOrder.Restauration.Dto;

import QuickOrder.Restauration.Model.ModePaiement;

public record PaiementRequestDto(
        Long commandeId,
        ModePaiement mode
) {
}
