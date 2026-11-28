package QuickOrder.Restauration.Services.Gerant;

import QuickOrder.Restauration.Dto.Gerant.AlerteStockDTO;
import QuickOrder.Restauration.Dto.Gerant.GerantDashboardDTO;
import QuickOrder.Restauration.Model.Etat;
import QuickOrder.Restauration.Model.EtatCommande;
import QuickOrder.Restauration.Model.EtatPaiement;
import QuickOrder.Restauration.Repository.CommandeRepo;
import QuickOrder.Restauration.Repository.IngrediantRepositoryRepo;
import QuickOrder.Restauration.Repository.PaiementRepo;
import QuickOrder.Restauration.Repository.TableRestaurantRepo;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class GerantDashboardServiceImpl implements GerantDashboardService {

    private final CommandeRepo commandeRepo;
    private final PaiementRepo paiementRepo;
    private final TableRestaurantRepo tableRestaurantRepo;
    private final IngrediantRepositoryRepo ingredientRepo;

    @Override
    public GerantDashboardDTO getDashboardStats() {
        LocalDate today = LocalDate.now();
        LocalDateTime debut = today.atStartOfDay();
        LocalDateTime fin = today.plusDays(1).atStartOfDay();

        var alertesStock = ingredientRepo.findStockAlerts().stream()
                .map(ingredient -> new AlerteStockDTO(
                        ingredient.getId(),
                        ingredient.getNom(),
                        ingredient.getQuantiteStock(),
                        ingredient.getUnit(),
                        ingredient.getSeuilAlert()
                ))
                .toList();

        return new GerantDashboardDTO(
                commandeRepo.countByDateCreationGreaterThanEqualAndDateCreationLessThan(debut, fin),
                commandeRepo.countByEtat(EtatCommande.EN_ATTENTE),
                paiementRepo.sumAcceptedAmountBetween(debut, fin, EtatPaiement.ACCEPTE),
                tableRestaurantRepo.countByEtat(Etat.OCCUPEE),
                alertesStock
        );
    }
}
