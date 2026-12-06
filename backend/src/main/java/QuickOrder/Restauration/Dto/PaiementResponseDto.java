package QuickOrder.Restauration.Dto;

import QuickOrder.Restauration.Model.EtatPaiement;
import QuickOrder.Restauration.Model.ModePaiement;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record PaiementResponseDto(
        Long id,
        Long commandeId,
        BigDecimal montant,
        ModePaiement mode,
        EtatPaiement etat,
        LocalDateTime datePaiement
) {
}
