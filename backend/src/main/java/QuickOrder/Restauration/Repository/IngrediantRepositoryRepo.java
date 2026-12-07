package QuickOrder.Restauration.Repository;

import QuickOrder.Restauration.Model.Ingredient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface IngrediantRepositoryRepo extends JpaRepository< Ingredient,Long> {

    @Query("select i from Ingredient i where i.quantiteStock <= i.seuilAlert "
            + "order by i.quantiteStock asc")
    List<Ingredient> findStockAlerts();
}
