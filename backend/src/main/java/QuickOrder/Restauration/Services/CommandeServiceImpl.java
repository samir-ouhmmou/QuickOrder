package QuickOrder.Restauration.Services;

import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Commande;
import QuickOrder.Restauration.Model.EtatCommande;
import QuickOrder.Restauration.Model.LigneCommande;
import QuickOrder.Restauration.Model.ModeCommande;
import QuickOrder.Restauration.Model.Plat;
import QuickOrder.Restauration.Model.TableRestaurant;
import QuickOrder.Restauration.Repository.ClientRepo;
import QuickOrder.Restauration.Repository.CommandeRepo;
import QuickOrder.Restauration.Repository.PLatRepo;
import QuickOrder.Restauration.Repository.TableRestaurantRepo;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@Slf4j
public class CommandeServiceImpl implements CommandeService {
    private final CommandeRepo commandeRepo;
    private final ClientRepo clientRepo;
    private final PLatRepo pLatRepo;
    private final TableRestaurantRepo tableRestaurantRepo;
    private final LigneCommandeService ligneCommandeService;
    private final CommandeTrackingService trackingService;

    @Autowired
    public CommandeServiceImpl(
            CommandeRepo commandeRepo,
            ClientRepo clientRepo,
            PLatRepo pLatRepo,
            TableRestaurantRepo tableRestaurantRepo,
            LigneCommandeService ligneCommandeService,
            CommandeTrackingService trackingService
    ) {
        this.commandeRepo = commandeRepo;
        this.clientRepo = clientRepo;
        this.pLatRepo = pLatRepo;
        this.tableRestaurantRepo = tableRestaurantRepo;
        this.ligneCommandeService = ligneCommandeService;
        this.trackingService = trackingService;
    }

    public CommandeServiceImpl(
            CommandeRepo commandeRepo,
            ClientRepo clientRepo,
            PLatRepo pLatRepo,
            TableRestaurantRepo tableRestaurantRepo,
            LigneCommandeService ligneCommandeService
    ) {
        this(commandeRepo, clientRepo, pLatRepo, tableRestaurantRepo, ligneCommandeService, null);
    }

    @Override
    @Transactional
    public Commande creerCommande(Commande commande) {
        if (commande == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La commande est obligatoire.");
        }

        List<LigneCommande> lignesCommande = commande.getLigneCommandes();
        Long platOffertId = commande.getPlatOffertId();
        if (commande.getModeCommande() == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le mode de commande est obligatoire.");
        }
        if ((lignesCommande == null || lignesCommande.isEmpty()) && platOffertId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La commande doit contenir au moins un plat.");
        }
        if (commande.getModeCommande() == ModeCommande.SUR_PLACE
                && (commande.getTableRestaurant() == null || commande.getTableRestaurant().getId() == null)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Une table est obligatoire pour manger sur place.");
        }
        if (commande.getModeCommande() == ModeCommande.A_EMPORTER && commande.getTableRestaurant() != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Une commande à emporter ne peut pas réserver de table.");
        }
        if (commande.getModeCommande() == ModeCommande.A_DOMICILE
                && (commande.getTableRestaurant() != null
                || commande.getAdresseLivraison() == null
                || commande.getAdresseLivraison().isBlank())) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Une adresse est obligatoire pour une livraison à domicile."
            );
        }
        if (commande.getModeCommande() != ModeCommande.A_DOMICILE
                && commande.getAdresseLivraison() != null
                && !commande.getAdresseLivraison().isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "L'adresse de livraison est uniquement valable pour une commande à domicile."
            );
        }
        if (commande.getAdresseLivraison() != null
                && commande.getAdresseLivraison().length() > 500) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L'adresse de livraison est trop longue.");
        }
        if (commande.getModeCommande() == ModeCommande.A_DOMICILE) {
            commande.setAdresseLivraison(commande.getAdresseLivraison().trim());
        }

        Long clientId = commande.getClient() == null ? null : commande.getClient().getId();
        String cleIdempotence = normaliserCleIdempotence(commande.getIdempotencyKey());
        if (cleIdempotence != null && clientId != null) {
            Optional<Commande> existante = commandeRepo.findByIdempotencyKeyAndClient_Id(cleIdempotence, clientId);
            if (existante.isPresent()) {
                log.info("Commande idempotente réutilisée : commandeId={} key={}", existante.get().getId(), cleIdempotence);
                return existante.get();
            }
        }
        commande.setIdempotencyKey(cleIdempotence);

        commande.setId(null);
        commande.setLigneCommandes(null);
        commande.setMontantTotal(BigDecimal.ZERO);
        Client client = verifierInformationsClient(clientId);
        commande.setPointsFideliteUtilises(0);
        if (platOffertId != null) {
            client = clientRepo.findByIdForUpdate(clientId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Client introuvable : " + clientId));
            if (client.getPoint_achat() < 10) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "Il faut 10 commandes payées pour obtenir un repas offert."
                );
            }
            Plat platOffert = pLatRepo.findById(platOffertId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Plat introuvable : " + platOffertId));
            if (!Boolean.TRUE.equals(platOffert.getDisponible())
                    || platOffert.getPrix() == null
                    || platOffert.getPrix().signum() < 0) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "Ce plat n'est pas disponible comme récompense.");
            }

            LigneCommande ligneOfferte = new LigneCommande();
            ligneOfferte.setQuantite(1);
            ligneOfferte.setPlat(platOffert);
            ligneOfferte.setGratuite(true);
            List<LigneCommande> lignesAvecRepasOffert = new ArrayList<>(
                    lignesCommande == null ? List.of() : lignesCommande
            );
            lignesAvecRepasOffert.add(ligneOfferte);
            lignesCommande = lignesAvecRepasOffert;
            client.setPoint_achat(client.getPoint_achat() - 10);
            commande.setPointsFideliteUtilises(10);
        }
        commande.setClient(client);
        commande.setPlatOffertId(null);
        if (lignesCommande != null) {
            lignesCommande.stream()
                    .filter(ligne -> ligne != null && !Boolean.TRUE.equals(ligne.getGratuite()))
                    .forEach(ligne -> ligne.setGratuite(false));
        }

        if (commande.getTableRestaurant() != null) {
            Long tableId = commande.getTableRestaurant().getId();
            if (tableId == null) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L'identifiant de la table est obligatoire.");
            }
            TableRestaurant table = tableRestaurantRepo.findById(tableId)
                    .orElseThrow(() -> new ResponseStatusException(
                            HttpStatus.NOT_FOUND, "Table introuvable : " + tableId));
            commande.setTableRestaurant(table);
        }

        Commande commandeEnregistree = commandeRepo.save(commande);
        Commande resultat = (lignesCommande != null && !lignesCommande.isEmpty())
                ? ligneCommandeService.ajouterPlatsACommande(commandeEnregistree.getId(), lignesCommande)
                : commandeEnregistree;
        if (trackingService != null) {
            trackingService.notifyOrderConfirmed(resultat);
        }
        return resultat;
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

    @Override
    @Transactional(readOnly = true)
    public List<Commande> consulterCommandes() {
        return commandeRepo.findAll();
    }

    @Override
    @Transactional(readOnly = true)
    public Commande consulterCommandeParId(Long id) {
        if (id == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L'identifiant de la commande est obligatoire.");
        }
        return commandeRepo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Commande introuvable : " + id));
    }

    @Override
    @Transactional
    public Commande modifierStatutCommande(Long id, EtatCommande nouvelEtat) {
        if (nouvelEtat == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Le statut de la commande est obligatoire.");
        }
        Commande commande = consulterCommandeParId(id);
        commande.changerEtat(nouvelEtat);
        Commande saved = commandeRepo.save(commande);
        if (trackingService != null) {
            trackingService.notifyStatusChanged(saved);
        }
        return saved;
    }

    @Override
    @Transactional(readOnly = true)
    public List<Commande> consulterCommandesParUtilisateur(Long utilisateurId) {
        if (utilisateurId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L'identifiant de l'utilisateur est obligatoire.");
        }
        verifierInformationsClient(utilisateurId);
        return commandeRepo.findByClient_IdOrderByDateCreationDesc(utilisateurId);
    }

    @Override
    @Transactional(readOnly = true)
    public Client verifierInformationsClient(Long clientId) {
        if (clientId == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "L'identifiant du client est obligatoire.");
        }
        return clientRepo.findById(clientId)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND, "Client introuvable : " + clientId));
    }
}
