package QuickOrder.Restauration.Services;

import QuickOrder.Restauration.Dto.StockAddRequest;
import QuickOrder.Restauration.Dto.StockIngredientDto;
import QuickOrder.Restauration.Dto.CreateStockIngredientRequest;
import QuickOrder.Restauration.Exceptions.RousourceNNotFound;
import QuickOrder.Restauration.Model.Ingredient;
import QuickOrder.Restauration.Repository.IngrediantRepositoryRepo;
import QuickOrder.Restauration.Repository.MouvementStockRepo;
import QuickOrder.Restauration.Services.Gerant.GerantStockServiceImpl;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GerantStockServiceTest {
    @Mock
    private IngrediantRepositoryRepo ingredientRepository;
    @Mock
    private MouvementStockRepo mouvementStockRepository;

    @InjectMocks
    private GerantStockServiceImpl stockService;

    @Test
    void getIngredientsDetectsLowStock() {
        Ingredient flour = ingredient(1L, "Farine", "kg", 3, 5);
        when(ingredientRepository.findAll()).thenReturn(List.of(flour));

        StockIngredientDto result = stockService.getIngredients().get(0);

        assertTrue(result.stockFaible());
    }

    @Test
    void addQuantityUpdatesStockAndCreatesMovement() {
        Ingredient rice = ingredient(2L, "Riz", "kg", 10, 4);
        when(ingredientRepository.findById(2L)).thenReturn(Optional.of(rice));
        when(ingredientRepository.save(rice)).thenReturn(rice);

        StockIngredientDto result = stockService.ajouterQuantite(
                2L,
                new StockAddRequest(5, "Livraison")
        );

        assertEquals(15, result.quantiteStock());
        verify(mouvementStockRepository).save(any());
    }

    @Test
    void addQuantityRejectsUnknownIngredient() {
        when(ingredientRepository.findById(404L)).thenReturn(Optional.empty());

        assertThrows(RousourceNNotFound.class,
                () -> stockService.ajouterQuantite(404L, new StockAddRequest(2, "Test")));
    }

    @Test
    void createIngredientPersistsAndRecordsInitialStockMovement() {
        when(ingredientRepository.save(any(Ingredient.class))).thenAnswer(invocation -> {
            Ingredient saved = invocation.getArgument(0);
            saved.setId(3L);
            return saved;
        });

        StockIngredientDto result = stockService.createIngredient(
                new CreateStockIngredientRequest("  Pois chiches ", "kg", 6, 2)
        );

        assertEquals("Pois chiches", result.nom());
        assertEquals(6, result.quantiteStock());
        verify(mouvementStockRepository).save(any());
    }

    private Ingredient ingredient(Long id, String nom, String unit, int stock, int seuil) {
        Ingredient ingredient = new Ingredient();
        ingredient.setId(id);
        ingredient.setNom(nom);
        ingredient.setUnit(unit);
        ingredient.setQuantiteStock(stock);
        ingredient.setSeuilAlert(seuil);
        return ingredient;
    }
}
