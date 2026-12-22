package QuickOrder.Restauration.Services;

import QuickOrder.Restauration.Dto.PaiementContextDto;
import QuickOrder.Restauration.Dto.PaiementRequestDto;
import QuickOrder.Restauration.Dto.PaiementResponseDto;
import QuickOrder.Restauration.Model.Commande;
import QuickOrder.Restauration.Model.EtatCommande;
import QuickOrder.Restauration.Model.EtatPaiement;
import QuickOrder.Restauration.Model.Paiement;
import QuickOrder.Restauration.Repository.CommandeRepo;
import QuickOrder.Restauration.Repository.PaiementRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class PaiementService {
    private final CommandeRepo commandeRepo;
    private final PaiementRepo paiementRepo;

    @Transactional(readOnly = true)
    public PaiementContextDto consulterPourCommande(Long commandeId, Long clientId) {
        Commande commande = commandeClient(commandeId, clientId);
        Paiement paiement = paiementRepo
                .findFirstByCommande_IdOrderByDatePaiementDesc(commandeId)
                .orElse(null);
        return new PaiementContextDto(
                commande.getId(),
                commande.getMontantTotal(),
                commande.getModeCommande(),
                commande.getAdresseLivraison(),
                commande.getEtat(),
                paiement == null ? null : toResponse(paiement)
        );
    }

    @Transactional
    public PaiementResponseDto enregistrerModePaiement(PaiementRequestDto request, Long clientId) {
        return enregistrerModePaiement(request, clientId, null);
    }

    @Transactional
    public PaiementResponseDto enregistrerModePaiement(
            PaiementRequestDto request,
            Long clientId,
            String idempotencyKey
    ) {
        if (request == null || request.commandeId() == null || request.mode() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La commande et le mode de paiement sont obligatoires.");
        }

        String cleIdempotence = normaliserCleIdempotence(idempotencyKey);
        if (cleIdempotence != null && clientId != null) {
            var existantParCle = paiementRepo.findByIdempotencyKeyAndCommande_Client_Id(cleIdempotence, clientId);
            if (existantParCle.isPresent()) {
                return toResponse(existantParCle.get());
            }
        }

        Commande commande = commandeClient(request.commandeId(), clientId);
        if (commande.getEtat() == EtatCommande.ANNULEE || commande.getEtat() == EtatCommande.PAYEE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cette commande ne peut plus être payée.");
        }
        BigDecimal montant = commande.getMontantTotal();
        if (montant == null || montant.signum() <= 0) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cette commande ne présente aucun montant à payer.");
        }

        var paiementExistant = paiementRepo.findFirstByCommande_IdOrderByDatePaiementDesc(commande.getId());
        if (paiementExistant.isPresent()
                && paiementExistant.get().getEtat() == EtatPaiement.ACCEPTE) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Cette commande a déjà un paiement accepté.");
        }
        Paiement paiement = paiementExistant
                .filter(existing -> existing.getEtat() == EtatPaiement.EN_ATTENTE)
                .orElseGet(Paiement::new);

        paiement.setCommande(commande);
        paiement.setMontant(montant);
        paiement.setMode(request.mode());
        // shortcut: paiement simulé, accepté sans vérification ; à remplacer par la confirmation d'un vrai prestataire.
        paiement.setEtat(EtatPaiement.ACCEPTE);
        paiement.setDatePaiement(LocalDateTime.now());
        if (cleIdempotence != null) {
            paiement.setIdempotencyKey(cleIdempotence);
        }
        // Payée avant d'être servie, la commande garde son état : PAYEE la retirerait du circuit de préparation.
        if (commande.getEtat() == EtatCommande.SERVIE) {
            commande.changerEtat(EtatCommande.PAYEE);
        }
        return toResponse(paiementRepo.save(paiement));
    }

    private String normaliserCleIdempotence(String key) {
        if (key == null) {
            return null;
        }
        String trimmed = key.trim();
        if (trimmed.isEmpty()) {
            return null;
        }
        if (trimmed.length() > 128) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La clé d'idempotence est trop longue.");
        }
        return trimmed;
    }

    private Commande commandeClient(Long commandeId, Long clientId) {
        if (commandeId == null || clientId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L'identifiant de la commande est obligatoire.");
        }
        Commande commande = commandeRepo.findById(commandeId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Commande introuvable."));
        if (commande.getClient() == null || !Objects.equals(commande.getClient().getId(), clientId)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Commande introuvable.");
        }
        return commande;
    }

    private PaiementResponseDto toResponse(Paiement paiement) {
        return new PaiementResponseDto(
                paiement.getId(),
                paiement.getCommande().getId(),
                paiement.getMontant(),
                paiement.getMode(),
                paiement.getEtat(),
                paiement.getDatePaiement()
        );
    }
}
