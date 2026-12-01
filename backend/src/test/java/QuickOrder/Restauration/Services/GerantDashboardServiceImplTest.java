//package QuickOrder.Restauration.Services;
//
//import QuickOrder.Restauration.Dto.Gerant.AlerteStockDTO;
//import QuickOrder.Restauration.Dto.Gerant.GerantDashboardDTO;
//import QuickOrder.Restauration.Model.Etat;
//import QuickOrder.Restauration.Model.EtatCommande;
//import QuickOrder.Restauration.Model.EtatPaiement;
//import QuickOrder.Restauration.Model.Ingredient;
//import QuickOrder.Restauration.Repository.CommandeRepo;
//import QuickOrder.Restauration.Repository.IngrediantRepositoryRepo;
//import QuickOrder.Restauration.Repository.PaiementRepo;
//import QuickOrder.Restauration.Repository.TableRestaurantRepo;
//import QuickOrder.Restauration.Services.Gerant.GerantDashboardServiceImpl;
//import org.junit.jupiter.api.Test;
//import org.junit.jupiter.api.extension.ExtendWith;
//import org.mockito.InjectMocks;
//import org.mockito.Mock;
//import org.mockito.junit.jupiter.MockitoExtension;
//
//import java.math.BigDecimal;
//import java.time.LocalDate;
//import java.time.LocalDateTime;
//import java.util.List;
//
//import static org.junit.jupiter.api.Assertions.assertEquals;
//import static org.mockito.Mockito.verify;
//import static org.mockito.Mockito.when;
//
//@ExtendWith(MockitoExtension.class)
//class GerantDashboardServiceImplTest {
//
//    @Mock
//    private CommandeRepo commandeRepo;
//    @Mock
//    private PaiementRepo paiementRepo;
//    @Mock
//    private TableRestaurantRepo tableRestaurantRepo;
//    @Mock
//    private IngrediantRepositoryRepo ingredientRepo;
//
//    @InjectMocks
//    private GerantDashboardServiceImpl service;
//
//    @Test
//    void aggregatesDailyActivityAndStockAlerts() {
//        LocalDate today = LocalDate.now();
//        LocalDateTime debut = today.atStartOfDay();
//        LocalDateTime fin = today.plusDays(1).atStartOfDay();
//
//        Ingredient ingredient = new Ingredient();
//        ingredient.setId(8L);
//        ingredient.setNom("Tomates");
//        ingredient.setQuantiteStock(2);
//        ingredient.setUnit("kg");
//        ingredient.setSeuilAlert(5);
//
//        when(commandeRepo.countByDateCreationGreaterThanEqualAndDateCreationLessThan(debut, fin))
//                .thenReturn(7L);
//        when(commandeRepo.countByEtat(EtatCommande.EN_ATTENTE)).thenReturn(3L);
//        when(paiementRepo.sumAcceptedAmountBetween(debut, fin, EtatPaiement.ACCEPTE))
//                .thenReturn(new BigDecimal("420.50"));
//        when(tableRestaurantRepo.countByEtat(Etat.OCCUPEE)).thenReturn(4L);
//        when(ingredientRepo.findStockAlerts()).thenReturn(List.of(ingredient));
//
//        GerantDashboardDTO result = service.getDashboardStats();
//
//        assertEquals(7L, result.getCommandesDuJour());
//        assertEquals(3L, result.getCommandesEnAttente());
//        assertEquals(new BigDecimal("420.50"), result.getChiffreAffairesDuJour());
//        assertEquals(4L, result.getTablesOccupees());
//        assertEquals(List.of(new AlerteStockDTO(8L, "Tomates", 2, "kg", 5)), result.getAlertesStock());
//        verify(commandeRepo).countByDateCreationGreaterThanEqualAndDateCreationLessThan(debut, fin);
//    }
//}
