package QuickOrder.Restauration.Controller;

import QuickOrder.Restauration.Dto.ClientProfilDto;
import QuickOrder.Restauration.Dto.ModifierClientProfilDto;
import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Model.Utilisateur;
import QuickOrder.Restauration.Repository.UtilisateurRepo;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/utilisateur")
@RequiredArgsConstructor
public class UtilisateurController {
    private final UtilisateurRepo utilisateurRepo;

    @GetMapping("/profil")
    public ResponseEntity<ClientProfilDto> consulterProfil(Authentication authentication) {
        return ResponseEntity.ok(toDto(clientConnecte(authentication, "Seul un client peut consulter son profil.")));
    }

    @PutMapping("/profil")
    public ResponseEntity<ClientProfilDto> modifierProfil(
            Authentication authentication,
            @Valid @RequestBody ModifierClientProfilDto request
    ) {
        Client client = clientConnecte(authentication, "Seul un client peut modifier son profil.");
        client.setNom(request.nom().trim());
        client.setPrenom(request.prenom().trim());
        return ResponseEntity.ok(toDto(utilisateurRepo.save(client)));
    }

    private Client clientConnecte(Authentication authentication, String messageAccesRefuse) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Veuillez vous connecter.");
        }

        Utilisateur utilisateur = utilisateurRepo.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Utilisateur introuvable."));
        if (!(utilisateur instanceof Client client) || client.getRole() != Role.CLIENT) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, messageAccesRefuse);
        }
        return client;
    }

    private ClientProfilDto toDto(Utilisateur utilisateur) {
        return new ClientProfilDto(utilisateur.getNom(), utilisateur.getPrenom(), utilisateur.getEmail());
    }
}
