package QuickOrder.Restauration.Services.Gerant;

import QuickOrder.Restauration.Dto.Gerant.GerantCommandeDTO;
import QuickOrder.Restauration.Exceptions.RousourceNNotFound;
import QuickOrder.Restauration.Model.Commande;
import QuickOrder.Restauration.Model.EtatCommande;
import QuickOrder.Restauration.Model.EtatPaiement;
import QuickOrder.Restauration.Model.Paiement;
import QuickOrder.Restauration.Repository.PaiementRepo;
import org.springframework.transaction.annotation.Transactional;
import java.time.LocalDateTime;
import QuickOrder.Restauration.Repository.CommandeRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class GerantCommandeServiceImpl implements GerantCommandeService {

    private final CommandeRepo commandeRepo;
    private final PaiementRepo paiementRepo;

    @Override
    public List<GerantCommandeDTO> getAllCommandes() {
        return commandeRepo.findAll()
                .stream()
                .map(this::toDTO)
                .toList();
    }

    @Override
    public GerantCommandeDTO getCommandeById(Long id) {
        Commande commande = commandeRepo.findById(id)
                .orElseThrow(() -> new RousourceNNotFound("Commande non trouvée avec l'id : " + id));
        return toDTO(commande);
    }

    @Override
    public GerantCommandeDTO confirmerCommande(Long id) {
        Commande commande = commandeRepo.findById(id)
                .orElseThrow(() -> new RousourceNNotFound("Commande non trouvée avec l'id : " + id));

        if (commande.getEtat() != EtatCommande.EN_ATTENTE) {
            throw new IllegalArgumentException(
                    "Seule une commande en attente peut être confirmée. État actuel : " + commande.getEtat());
        }

        commande.changerEtat(EtatCommande.EN_PREPARATION);
        return toDTO(commandeRepo.save(commande));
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
        return toDTO(commandeRepo.save(commande));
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
        if (nouveauStatut == EtatCommande.ANNULEE) {
            return annulerCommande(id);
        }
        if (nouveauStatut == EtatCommande.PAYEE) {
            accepterPaiement(commande);
        }

        commande.changerEtat(nouveauStatut);
        return toDTO(commandeRepo.save(commande));
    }

    // Une commande payée doit avoir un paiement accepté : la page client et les chiffres d'affaires en dépendent.
    private void accepterPaiement(Commande commande) {
        Paiement paiement = paiementRepo.findFirstByCommande_IdOrderByDatePaiementDesc(commande.getId())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Aucun mode de paiement n'a été enregistré pour cette commande."));
        // Déjà payé par le client : conserver la date d'encaissement.
        if (paiement.getEtat() == EtatPaiement.ACCEPTE) {
            return;
        }
        paiement.setEtat(EtatPaiement.ACCEPTE);
        paiement.setDatePaiement(LocalDateTime.now());
        paiementRepo.save(paiement);
    }

    private GerantCommandeDTO toDTO(Commande commande) {
        GerantCommandeDTO dto = new GerantCommandeDTO();
        dto.setId(commande.getId());
        dto.setDateCreation(commande.getDateCreation());
        dto.setEtat(commande.getEtat());
        dto.setMontantTotal(commande.getMontantTotal());
        dto.setCommentaire(commande.getCommentaire());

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
                        return lcDto;
                    })
                    .toList());
        }

        return dto;
    }
}
