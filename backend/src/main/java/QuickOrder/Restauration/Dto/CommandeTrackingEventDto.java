package QuickOrder.Restauration.Dto;

import QuickOrder.Restauration.Model.EtatCommande;
import QuickOrder.Restauration.Model.ModeCommande;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CommandeTrackingEventDto(
        Long commandeId,
        EtatCommande etat,
        String etapeClient,
        int progression,
        ModeCommande modeCommande,
        Integer numeroTable,
        String adresseLivraison,
        LocalDateTime dateCreation,
        LocalDateTime dateMiseAJour,
        BigDecimal montantTotal,
        String messageNotification,
        boolean estPrete,
        boolean estTerminee
) {
}
