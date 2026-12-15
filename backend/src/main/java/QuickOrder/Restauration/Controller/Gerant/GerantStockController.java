package QuickOrder.Restauration.Controller.Gerant;

import QuickOrder.Restauration.Dto.StockAddRequest;
import QuickOrder.Restauration.Dto.StockIngredientDto;
import QuickOrder.Restauration.Dto.StockMouvementDto;
import QuickOrder.Restauration.Dto.CreateStockIngredientRequest;
import QuickOrder.Restauration.Services.Gerant.GerantStockService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/gerant/stock")
public class GerantStockController {
    private final GerantStockService gerantStockService;

    public GerantStockController(GerantStockService gerantStockService) {
        this.gerantStockService = gerantStockService;
    }

    @GetMapping
    public List<StockIngredientDto> getIngredients() {
        return gerantStockService.getIngredients();
    }

    @PostMapping
    public StockIngredientDto createIngredient(@Valid @RequestBody CreateStockIngredientRequest request) {
        return gerantStockService.createIngredient(request);
    }

    @GetMapping("/faibles")
    public List<StockIngredientDto> getStocksFaibles() {
        return gerantStockService.getStocksFaibles();
    }

    @GetMapping("/mouvements")
    public List<StockMouvementDto> getMouvements() {
        return gerantStockService.getMouvements();
    }

    @PostMapping("/{id}/ajouter")
    public StockIngredientDto ajouterQuantite(
            @PathVariable Long id,
            @Valid @RequestBody StockAddRequest request
    ) {
        return gerantStockService.ajouterQuantite(id, request);
    }
}
