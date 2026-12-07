package QuickOrder.Restauration.Services.Gerant;

import QuickOrder.Restauration.Dto.TableRestaurantDto;
import QuickOrder.Restauration.Model.Etat;

import java.util.List;

public interface GerantTableService {
    List<TableRestaurantDto> getTables();

    TableRestaurantDto updateEtat(Long id, Etat etat);
}
