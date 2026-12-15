package QuickOrder.Restauration.Services.Gerant;

import QuickOrder.Restauration.Dto.StockAddRequest;
import QuickOrder.Restauration.Dto.StockIngredientDto;
import QuickOrder.Restauration.Dto.StockMouvementDto;
import QuickOrder.Restauration.Dto.CreateStockIngredientRequest;
import QuickOrder.Restauration.Exceptions.RousourceNNotFound;
import QuickOrder.Restauration.Model.Ingredient;
import QuickOrder.Restauration.Model.MouvementStock;
import QuickOrder.Restauration.Model.TypeMouvement;
import QuickOrder.Restauration.Repository.IngrediantRepositoryRepo;
import QuickOrder.Restauration.Repository.MouvementStockRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;

@Service
public class GerantStockServiceImpl implements GerantStockService {
    private final IngrediantRepositoryRepo ingredientRepository;
    private final MouvementStockRepo mouvementStockRepository;

    public GerantStockServiceImpl(
            IngrediantRepositoryRepo ingredientRepository,
            MouvementStockRepo mouvementStockRepository
    ) {
        this.ingredientRepository = ingredientRepository;
        this.mouvementStockRepository = mouvementStockRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public List<StockIngredientDto> getIngredients() {
        return ingredientRepository.findAll().stream()
                .sorted(Comparator.comparing(Ingredient::getNom, String.CASE_INSENSITIVE_ORDER))
                .map(this::toIngredientDto)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public List<StockIngredientDto> getStocksFaibles() {
        return ingredientRepository.findAll().stream()
                .filter(this::isStockFaible)
                .sorted(Comparator.comparing(Ingredient::getNom, String.CASE_INSENSITIVE_ORDER))
                .map(this::toIngredientDto)
                .toList();
    }

    @Override
    @Transactional
    public StockIngredientDto createIngredient(CreateStockIngredientRequest request) {
        if (request == null || request.nom() == null || request.nom().isBlank()
                || request.unit() == null || request.unit().isBlank()
                || request.quantiteStock() == null || request.quantiteStock() < 0
                || request.seuilAlert() == null || request.seuilAlert() < 0) {
            throw new IllegalArgumentException("Le nom, l'unité, le stock et le seuil doivent être renseignés correctement.");
        }

        Ingredient ingredient = new Ingredient();
        ingredient.setNom(request.nom().trim());
        ingredient.setUnit(request.unit().trim());
        ingredient.setQuantiteStock(request.quantiteStock());
        ingredient.setSeuilAlert(request.seuilAlert());
        Ingredient savedIngredient = ingredientRepository.save(ingredient);

        if (request.quantiteStock() > 0) {
            MouvementStock mouvement = new MouvementStock();
            mouvement.setType(TypeMouvement.ENTREE);
            mouvement.setQuantite(BigDecimal.valueOf(request.quantiteStock()));
            mouvement.setMotif("Stock initial");
            mouvement.setIngredient(savedIngredient);
            mouvementStockRepository.save(mouvement);
        }

        return toIngredientDto(savedIngredient);
    }

    @Override
    @Transactional
    public StockIngredientDto ajouterQuantite(Long ingredientId, StockAddRequest request) {
        Ingredient ingredient = ingredientRepository.findById(ingredientId)
                .orElseThrow(() -> new RousourceNNotFound("Ingrédient introuvable avec l'id : " + ingredientId));
        if (request == null || request.quantite() == null || request.quantite() < 1) {
            throw new IllegalArgumentException("La quantité ajoutée doit être supérieure à zéro.");
        }

        ingredient.setQuantiteStock(ingredient.getQuantiteStock() + request.quantite());
        Ingredient savedIngredient = ingredientRepository.save(ingredient);

        MouvementStock mouvement = new MouvementStock();
        mouvement.setType(TypeMouvement.ENTREE);
        mouvement.setQuantite(BigDecimal.valueOf(request.quantite()));
        mouvement.setMotif(request.motif() == null || request.motif().isBlank()
                ? "Approvisionnement"
                : request.motif().trim());
        mouvement.setIngredient(savedIngredient);
        mouvementStockRepository.save(mouvement);

        return toIngredientDto(savedIngredient);
    }

    @Override
    @Transactional(readOnly = true)
    public List<StockMouvementDto> getMouvements() {
        return mouvementStockRepository.findAll().stream()
                .sorted(Comparator.comparing(MouvementStock::getDateMouvement,
                        Comparator.nullsLast(Comparator.reverseOrder())))
                .map(this::toMouvementDto)
                .toList();
    }

    private boolean isStockFaible(Ingredient ingredient) {
        return ingredient.getQuantiteStock() <= ingredient.getSeuilAlert();
    }

    private StockIngredientDto toIngredientDto(Ingredient ingredient) {
        return new StockIngredientDto(
                ingredient.getId(),
                ingredient.getNom(),
                ingredient.getUnit(),
                ingredient.getQuantiteStock(),
                ingredient.getSeuilAlert(),
                isStockFaible(ingredient)
        );
    }

    private StockMouvementDto toMouvementDto(MouvementStock mouvement) {
        Ingredient ingredient = mouvement.getIngredient();
        return new StockMouvementDto(
                mouvement.getId(),
                mouvement.getDateMouvement(),
                mouvement.getType(),
                mouvement.getQuantite(),
                mouvement.getMotif(),
                ingredient == null ? null : ingredient.getId(),
                ingredient == null ? null : ingredient.getNom()
        );
    }
}
