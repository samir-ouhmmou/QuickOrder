package QuickOrder.Restauration.Services.Gerant;

import QuickOrder.Restauration.Dto.TableRestaurantDto;
import QuickOrder.Restauration.Dto.CreateTableRequest;
import QuickOrder.Restauration.Model.Etat;

import java.util.List;

public interface GerantTableService {
    List<TableRestaurantDto> getTables();

    TableRestaurantDto createTable(CreateTableRequest request);

    TableRestaurantDto updateEtat(Long id, Etat etat);
}
