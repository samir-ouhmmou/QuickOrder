package QuickOrder.Restauration.Controller;

import QuickOrder.Restauration.Dto.PaiementContextDto;
import QuickOrder.Restauration.Dto.PaiementRequestDto;
import QuickOrder.Restauration.Dto.PaiementResponseDto;
import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Model.Utilisateur;
import QuickOrder.Restauration.Repository.UtilisateurRepo;
import QuickOrder.Restauration.Services.PaiementService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/paiement")
@RequiredArgsConstructor
public class PatiementController {
    private final PaiementService paiementService;
    private final UtilisateurRepo utilisateurRepo;

    @GetMapping("/commande/{commandeId}")
    public ResponseEntity<PaiementContextDto> consulterPaiement(
            Authentication authentication,
            @PathVariable Long commandeId
    ) {
        Client client = clientConnecte(authentication);
        return ResponseEntity.ok(paiementService.consulterPourCommande(commandeId, client.getId()));
    }

    @PostMapping
    public ResponseEntity<PaiementResponseDto> enregistrerModePaiement(
            Authentication authentication,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @RequestBody PaiementRequestDto request
    ) {
        Client client = clientConnecte(authentication);
        return ResponseEntity.ok(paiementService.enregistrerModePaiement(request, client.getId(), idempotencyKey));
    }

    private Client clientConnecte(Authentication authentication) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Veuillez vous connecter pour continuer.");
        }

        Utilisateur utilisateur = utilisateurRepo.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Utilisateur introuvable."));
        if (!(utilisateur instanceof Client client) || client.getRole() != Role.CLIENT) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Seul un client peut gérer un paiement.");
        }
        return client;
    }
}
