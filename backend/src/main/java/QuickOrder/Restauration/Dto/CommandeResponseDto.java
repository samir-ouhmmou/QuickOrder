package QuickOrder.Restauration.Dto;

import QuickOrder.Restauration.Model.EtatCommande;
import QuickOrder.Restauration.Model.ModeCommande;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CommandeResponseDto(
        Long id,
        LocalDateTime dateCreation,
        EtatCommande etat,
        ModeCommande modeCommande,
        BigDecimal montantTotal,
        String adresseLivraison,
        boolean repasOffert
) {
}
