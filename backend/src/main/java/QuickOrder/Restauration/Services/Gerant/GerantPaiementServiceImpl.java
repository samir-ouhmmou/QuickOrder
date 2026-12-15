package QuickOrder.Restauration.Services.Gerant;

import QuickOrder.Restauration.Dto.GerantPaiementDto;
import QuickOrder.Restauration.Model.EtatPaiement;
import QuickOrder.Restauration.Model.Paiement;
import QuickOrder.Restauration.Repository.PaiementRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.function.Predicate;

@Service
public class GerantPaiementServiceImpl implements GerantPaiementService {
    private final PaiementRepo paiementRepo;

    public GerantPaiementServiceImpl(PaiementRepo paiementRepo) {
        this.paiementRepo = paiementRepo;
    }

    @Override
    @Transactional(readOnly = true)
    public List<GerantPaiementDto> getPaiements() {
        return getPaiementsMatching(paiement -> true);
    }

    @Override
    @Transactional(readOnly = true)
    public List<GerantPaiementDto> getPaiementsValides() {
        return getPaiementsMatching(paiement -> paiement.getEtat() == EtatPaiement.ACCEPTE);
    }

    @Override
    @Transactional(readOnly = true)
    public List<GerantPaiementDto> getPaiementsEnAttente() {
        return getPaiementsMatching(paiement -> paiement.getEtat() == EtatPaiement.EN_ATTENTE);
    }

    private List<GerantPaiementDto> getPaiementsMatching(Predicate<Paiement> predicate) {
        return paiementRepo.findAll().stream()
                .filter(predicate)
                .sorted(Comparator.comparing(
                        Paiement::getDatePaiement,
                        Comparator.nullsLast(Comparator.reverseOrder())
                ))
                .map(this::toDto)
                .toList();
    }

    private GerantPaiementDto toDto(Paiement paiement) {
        var commande = paiement.getCommande();
        var client = commande == null ? null : commande.getClient();
        String clientNom = client == null
                ? null
                : (client.getPrenom() == null ? "" : client.getPrenom() + " ")
                + (client.getNom() == null ? "" : client.getNom());

        return new GerantPaiementDto(
                paiement.getId(),
                paiement.getDatePaiement(),
                paiement.getMontant(),
                paiement.getMode(),
                paiement.getEtat(),
                paiement.getReference(),
                commande == null ? null : commande.getId(),
                clientNom == null || clientNom.isBlank() ? null : clientNom.trim()
        );
    }
}
