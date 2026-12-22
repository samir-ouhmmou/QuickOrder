package QuickOrder.Restauration.Services.Gerant;

import QuickOrder.Restauration.Dto.Gerant.GerantCommandeDTO;
import QuickOrder.Restauration.Dto.PageResponseDto;
import QuickOrder.Restauration.Exceptions.RousourceNNotFound;
import QuickOrder.Restauration.Model.Commande;
import QuickOrder.Restauration.Model.EtatCommande;
import QuickOrder.Restauration.Model.EtatPaiement;
import QuickOrder.Restauration.Model.ModeCommande;
import QuickOrder.Restauration.Model.Paiement;
import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Repository.ClientRepo;
import QuickOrder.Restauration.Repository.PaiementRepo;
import QuickOrder.Restauration.Services.CommandeTrackingService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import java.util.EnumSet;
import java.util.Map;
import java.util.Set;
import QuickOrder.Restauration.Repository.CommandeRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class GerantCommandeServiceImpl implements GerantCommandeService {

    private static final int MAX_PAGE_SIZE = 100;

    private static final Map<EtatCommande, Set<EtatCommande>> TRANSITIONS_AUTORISEES = Map.of(
            EtatCommande.EN_ATTENTE, EnumSet.of(EtatCommande.EN_PREPARATION, EtatCommande.ANNULEE),
            EtatCommande.EN_PREPARATION, EnumSet.of(EtatCommande.PRETE, EtatCommande.ANNULEE),
            EtatCommande.PRETE, EnumSet.of(EtatCommande.SERVIE, EtatCommande.PAYEE, EtatCommande.ANNULEE),
            EtatCommande.SERVIE, EnumSet.of(EtatCommande.PAYEE, EtatCommande.ANNULEE),
            EtatCommande.PAYEE, EnumSet.noneOf(EtatCommande.class),
            EtatCommande.ANNULEE, EnumSet.noneOf(EtatCommande.class)
    );

    private final CommandeRepo commandeRepo;
    private final PaiementRepo paiementRepo;
    private final ClientRepo clientRepo;
    private final CommandeTrackingService trackingService;

    @Override
    @Transactional(readOnly = true)
    public List<GerantCommandeDTO> getAllCommandes() {
        return commandeRepo.findAll()
                .stream()
                .map(this::toDTO)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponseDto<GerantCommandeDTO> getCommandesPage(int page, int size, EtatCommande etat, String keyword) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        String safeKeyword = keyword == null ? "" : keyword.trim();

        Page<Commande> result = commandeRepo.searchCommandesPage(
                etat,
                safeKeyword,
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Order.desc("dateCreation")))
        );
        return PageResponseDto.from(result, this::toDTO);
    }

    @Override
    public GerantCommandeDTO getCommandeById(Long id) {
        Commande commande = commandeRepo.findById(id)
                .orElseThrow(() -> new RousourceNNotFound("Commande non trouvée avec l'id : " + id));
        return toDTO(commande);
    }

    @Override
    @Transactional
    public GerantCommandeDTO confirmerCommande(Long id) {
        Commande commande = commandeRepo.findById(id)
                .orElseThrow(() -> new RousourceNNotFound("Commande non trouvée avec l'id : " + id));

        if (commande.getEtat() != EtatCommande.EN_ATTENTE) {
            throw new IllegalArgumentException(
                    "Seule une commande en attente peut être confirmée. État actuel : " + commande.getEtat());
        }

        commande.changerEtat(EtatCommande.EN_PREPARATION);
        Commande saved = commandeRepo.save(commande);
        if (trackingService != null) {
            trackingService.notifyStatusChanged(saved);
        }
        return toDTO(saved);
    }

    @Override
    @Transactional
    public GerantCommandeDTO annulerCommande(Long id) {
        Commande commande = commandeRepo.findById(id)
                .orElseThrow(() -> new RousourceNNotFound("Commande non trouvée avec l'id : " + id));

        if (commande.getEtat() == EtatCommande.ANNULEE) {
            throw new IllegalArgumentException("Cette commande est déjà annulée.");
        }
        if (commande.getEtat() == EtatCommande.PAYEE) {
            throw new IllegalArgumentException("Impossible d'annuler une commande déjà payée.");
        }
        // Le client paie dès la commande : l'annulation rembourse, sinon le montant resterait dans le chiffre d'affaires.
        paiementRepo.findFirstByCommande_IdOrderByDatePaiementDesc(id)
                .filter(paiement -> paiement.getEtat() == EtatPaiement.ACCEPTE)
                .ifPresent(paiement -> {
                    paiement.rembourser();
                    paiementRepo.save(paiement);
                });

        commande.annuler();
        rembourserPointsFidelite(commande);
        Commande saved = commandeRepo.save(commande);
        if (trackingService != null) {
            trackingService.notifyStatusChanged(saved);
        }
        return toDTO(saved);
    }

    @Override
    @Transactional
    public GerantCommandeDTO changerStatut(Long id, EtatCommande nouveauStatut) {
        Commande commande = commandeRepo.findById(id)
                .orElseThrow(() -> new RousourceNNotFound("Commande non trouvée avec l'id : " + id));

        if (nouveauStatut == null) {
            throw new IllegalArgumentException("Le nouveau statut ne peut pas être null.");
        }
        if (commande.getEtat() == EtatCommande.ANNULEE) {
            throw new IllegalArgumentException("Impossible de modifier le statut d'une commande annulée.");
        }
        if (commande.getEtat() == EtatCommande.PAYEE && nouveauStatut != EtatCommande.PAYEE) {
            throw new IllegalArgumentException("Impossible de modifier le statut d'une commande déjà payée.");
        }
        if (commande.getEtat() == nouveauStatut) {
            return toDTO(commande);
        }
        if (nouveauStatut == EtatCommande.ANNULEE) {
            return annulerCommande(id);
        }
        if (nouveauStatut == EtatCommande.PAYEE) {
            verifierCommandeRemise(commande);
            accepterPaiement(commande);
            attribuerPointFidelite(commande);
        }
        verifierTransition(commande.getEtat(), nouveauStatut);

        commande.changerEtat(nouveauStatut);
        Commande saved = commandeRepo.save(commande);
        if (trackingService != null) {
            trackingService.notifyStatusChanged(saved);
        }
        return toDTO(saved);
    }

    private void verifierTransition(EtatCommande etatActuel, EtatCommande nouveauStatut) {
        Set<EtatCommande> suivantes = TRANSITIONS_AUTORISEES.getOrDefault(
                etatActuel, EnumSet.noneOf(EtatCommande.class)
        );
        if (!suivantes.contains(nouveauStatut)) {
            throw new IllegalArgumentException(
                    "Transition d'état interdite : " + etatActuel + " -> " + nouveauStatut + "."
            );
        }
    }

    private void verifierCommandeRemise(Commande commande) {
        EtatCommande statutRemise = commande.getModeCommande() == ModeCommande.SUR_PLACE
                ? EtatCommande.SERVIE
                : EtatCommande.PRETE;
        if (commande.getEtat() != statutRemise) {
            throw new IllegalArgumentException(
                    commande.getModeCommande() == ModeCommande.SUR_PLACE
                            ? "La commande doit être servie avant d'être marquée comme payée."
                            : "La commande doit être prête avant de confirmer sa remise au client."
            );
        }
    }

    // Une commande payée doit avoir un paiement accepté : la page client et les chiffres d'affaires en dépendent.
    private void accepterPaiement(Commande commande) {
        if (commande.getMontantTotal() == null) {
            throw new IllegalArgumentException("Le montant de la commande est invalide.");
        }
        if (commande.getMontantTotal().signum() == 0) {
            return;
        }
        if (commande.getMontantTotal().signum() < 0) {
            throw new IllegalArgumentException("Le montant de la commande est invalide.");
        }
        Paiement paiement = paiementRepo.findFirstByCommande_IdOrderByDatePaiementDesc(commande.getId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Aucun mode de paiement n'a été enregistré pour cette commande."));
        // Déjà payé par le client : conserver la date d'encaissement.
        if (paiement.getEtat() == EtatPaiement.ACCEPTE) {
            return;
        }
        if (paiement.getEtat() != EtatPaiement.EN_ATTENTE) {
            throw new IllegalArgumentException("Le paiement enregistré ne peut pas être accepté.");
        }
        paiement.setEtat(EtatPaiement.ACCEPTE);
        paiement.setDatePaiement(LocalDateTime.now());
        paiementRepo.save(paiement);
    }

    private void attribuerPointFidelite(Commande commande) {
        if (commande.getMontantTotal() == null || commande.getMontantTotal().signum() <= 0
                || commande.getClient() == null) {
            return;
        }
        Client client = clientRepo.findByIdForUpdate(commande.getClient().getId())
                .orElseThrow(() -> new RousourceNNotFound("Client non trouvé pour la commande : " + commande.getId()));
        client.setPoint_achat(client.getPoint_achat() + 1);
        clientRepo.save(client);
    }

    private void rembourserPointsFidelite(Commande commande) {
        int pointsUtilises = commande.getPointsFideliteUtilises() == null
                ? 0
                : commande.getPointsFideliteUtilises();
        if (pointsUtilises <= 0 || commande.getClient() == null) {
            return;
        }
        Client client = clientRepo.findByIdForUpdate(commande.getClient().getId())
                .orElseThrow(() -> new RousourceNNotFound("Client non trouvé pour la commande : " + commande.getId()));
        client.setPoint_achat(client.getPoint_achat() + pointsUtilises);
        clientRepo.save(client);
        commande.setPointsFideliteUtilises(0);
    }

    private GerantCommandeDTO toDTO(Commande commande) {
        GerantCommandeDTO dto = new GerantCommandeDTO();
        dto.setId(commande.getId());
        dto.setDateCreation(commande.getDateCreation());
        dto.setEtat(commande.getEtat());
        dto.setMontantTotal(commande.getMontantTotal());
        dto.setCommentaire(commande.getCommentaire());
        dto.setModeCommande(commande.getModeCommande());
        dto.setAdresseLivraison(commande.getAdresseLivraison());

        if (commande.getClient() != null) {
            dto.setNomClient(commande.getClient().getNom() + " " + commande.getClient().getPrenom());
        }

        if (commande.getTableRestaurant() != null) {
            dto.setNumeroTable(commande.getTableRestaurant().getNumero());
        }

        if (commande.getLigneCommandes() != null) {
            dto.setLignes(commande.getLigneCommandes().stream()
                    .map(lc -> {
                        GerantCommandeDTO.LigneCommandeDTO lcDto = new GerantCommandeDTO.LigneCommandeDTO();
                        lcDto.setId(lc.getId());
                        lcDto.setNomPlat(lc.getPlat() != null ? lc.getPlat().getNom() : "Plat inconnu");
                        lcDto.setQuantite(lc.getQuantite());
                        lcDto.setPrixUnitaire(lc.getPrixUnitaire());
                        lcDto.setSousTotal(lc.getSousTotal());
                        lcDto.setGratuite(lc.getGratuite());
                        return lcDto;
                    })
                    .toList());
        }

        return dto;
    }
}
