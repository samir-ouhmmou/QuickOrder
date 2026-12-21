package QuickOrder.Restauration.Controller;

import QuickOrder.Restauration.Dto.CommandeResponseDto;
import QuickOrder.Restauration.Dto.CommandeTrackingEventDto;
import QuickOrder.Restauration.Dto.FideliteDto;
import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Commande;
import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Model.Utilisateur;
import QuickOrder.Restauration.Repository.UtilisateurRepo;
import QuickOrder.Restauration.Services.CommandeService;
import QuickOrder.Restauration.Services.CommandeTrackingService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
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
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.Objects;

@RestController
@RequestMapping("/api/commande")
public class CommandeController {
    private final CommandeService commandeService;
    private final UtilisateurRepo utilisateurRepo;
    private final CommandeTrackingService trackingService;

    @Autowired
    public CommandeController(
            CommandeService commandeService,
            UtilisateurRepo utilisateurRepo,
            CommandeTrackingService trackingService
    ) {
        this.commandeService = commandeService;
        this.utilisateurRepo = utilisateurRepo;
        this.trackingService = trackingService;
    }

    public CommandeController(CommandeService commandeService, UtilisateurRepo utilisateurRepo) {
        this(commandeService, utilisateurRepo, new CommandeTrackingService());
    }

    @PostMapping
    public ResponseEntity<CommandeResponseDto> creerCommande(
            Authentication authentication,
            @RequestHeader(value = "Idempotency-Key", required = false) String idempotencyKey,
            @RequestBody Commande commande
    ) {
        if (commande == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La commande est obligatoire.");
        }
        Client client = clientConnecte(authentication, "Seul un client peut créer une commande.");
        commande.setClient(client);
        Commande commandeCreee = commandeService.creerCommande(commande, idempotencyKey);
        return ResponseEntity.status(HttpStatus.CREATED).body(toResponse(commandeCreee));
    }

    @GetMapping("/mes-commandes")
    public ResponseEntity<List<CommandeResponseDto>> consulterHistorique(Authentication authentication) {
        Client client = clientConnecte(authentication, "Seul un client peut consulter ses commandes.");
        return ResponseEntity.ok(commandeService.consulterCommandesParUtilisateur(client.getId())
                .stream()
                .map(this::toResponse)
                .toList());
    }

    @GetMapping("/fidelite")
    public ResponseEntity<FideliteDto> consulterFidelite(Authentication authentication) {
        Client client = clientConnecte(authentication, "Seul un client peut consulter ses récompenses.");
        int points = Math.max(0, client.getPoint_achat());
        return ResponseEntity.ok(new FideliteDto(points, points / 10, 10 - points % 10));
    }

    @GetMapping("/{id}/suivi")
    public ResponseEntity<CommandeTrackingEventDto> consulterSuivi(
            Authentication authentication,
            @PathVariable Long id
    ) {
        Commande commande = commandeAccessible(authentication, id);
        return ResponseEntity.ok(trackingService.toEvent(commande));
    }

    @GetMapping(value = "/{id}/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter suivreCommandeEnDirect(
            Authentication authentication,
            @PathVariable Long id
    ) {
        Commande commande = commandeAccessible(authentication, id);
        return trackingService.subscribe(commande);
    }

    private Commande commandeAccessible(Authentication authentication, Long commandeId) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Veuillez vous connecter pour continuer.");
        }
        Utilisateur utilisateur = utilisateurRepo.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Utilisateur introuvable."));

        Commande commande = commandeService.consulterCommandeParId(commandeId);
        boolean estStaff = utilisateur.getRole() == Role.ADMIN
                || utilisateur.getRole() == Role.GERANT
                || utilisateur.getRole() == Role.SERVEUR
                || utilisateur.getRole() == Role.CUISINIER;
        boolean estProprietaire = commande.getClient() != null
                && Objects.equals(commande.getClient().getId(), utilisateur.getId());

        if (!estStaff && !estProprietaire) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Commande introuvable : " + commandeId);
        }
        return commande;
    }

    private Client clientConnecte(Authentication authentication, String messageAccesRefuse) {
        if (authentication == null || !authentication.isAuthenticated()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Veuillez vous connecter pour continuer.");
        }

        Utilisateur utilisateur = utilisateurRepo.findByEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Utilisateur introuvable."));
        if (!(utilisateur instanceof Client client) || client.getRole() != Role.CLIENT) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, messageAccesRefuse);
        }
        return client;
    }

    private CommandeResponseDto toResponse(Commande commande) {
        return new CommandeResponseDto(
                commande.getId(),
                commande.getDateCreation(),
                commande.getEtat(),
                commande.getModeCommande(),
                commande.getMontantTotal(),
                commande.getAdresseLivraison(),
                commande.getPointsFideliteUtilises() != null
                        && commande.getPointsFideliteUtilises() > 0
        );
    }
}
