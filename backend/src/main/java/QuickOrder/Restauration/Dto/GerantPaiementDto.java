package QuickOrder.Restauration.Dto;

import QuickOrder.Restauration.Model.EtatPaiement;
import QuickOrder.Restauration.Model.ModePaiement;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record GerantPaiementDto(
        Long id,
        LocalDateTime datePaiement,
        BigDecimal montant,
        ModePaiement mode,
        EtatPaiement etat,
        String reference,
        Long commandeId,
        String clientNom
) {
}
