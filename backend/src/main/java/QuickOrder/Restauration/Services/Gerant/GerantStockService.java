package QuickOrder.Restauration.Services.Gerant;

import QuickOrder.Restauration.Dto.StockAddRequest;
import QuickOrder.Restauration.Dto.StockIngredientDto;
import QuickOrder.Restauration.Dto.StockMouvementDto;
import QuickOrder.Restauration.Dto.CreateStockIngredientRequest;

import java.util.List;

public interface GerantStockService {
    List<StockIngredientDto> getIngredients();

    List<StockIngredientDto> getStocksFaibles();

    StockIngredientDto createIngredient(CreateStockIngredientRequest request);

    StockIngredientDto ajouterQuantite(Long ingredientId, StockAddRequest request);

    List<StockMouvementDto> getMouvements();
}
