package QuickOrder.Restauration.Dto;

import QuickOrder.Restauration.Model.EtatCommande;
import QuickOrder.Restauration.Model.ModeCommande;

import java.math.BigDecimal;

public record PaiementContextDto(
        Long commandeId,
        BigDecimal montantTotal,
        ModeCommande modeCommande,
        String adresseLivraison,
        EtatCommande etatCommande,
        PaiementResponseDto paiement
) {
}
