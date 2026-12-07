package QuickOrder.Restauration.Services.Gerant;

import QuickOrder.Restauration.Dto.TableRestaurantDto;
import QuickOrder.Restauration.Exceptions.RousourceNNotFound;
import QuickOrder.Restauration.Model.Etat;
import QuickOrder.Restauration.Model.TableRestaurant;
import QuickOrder.Restauration.Repository.TableRestaurantRepo;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class GerantTableServiceImpl implements GerantTableService {
    private final TableRestaurantRepo tableRestaurantRepo;

    public GerantTableServiceImpl(TableRestaurantRepo tableRestaurantRepo) {
        this.tableRestaurantRepo = tableRestaurantRepo;
    }

    @Override
    @Transactional(readOnly = true)
    public List<TableRestaurantDto> getTables() {
        return tableRestaurantRepo.findAll().stream()
                .map(this::toDto)
                .sorted(java.util.Comparator.comparingInt(TableRestaurantDto::numero))
                .toList();
    }

    @Override
    @Transactional
    public TableRestaurantDto updateEtat(Long id, Etat etat) {
        if (etat == null) {
            throw new IllegalArgumentException("L'état de la table est obligatoire.");
        }

        TableRestaurant table = tableRestaurantRepo.findById(id)
                .orElseThrow(() -> new RousourceNNotFound("Table introuvable avec l'id : " + id));
        table.setEtat(etat);
        return toDto(tableRestaurantRepo.save(table));
    }

    private TableRestaurantDto toDto(TableRestaurant table) {
        return new TableRestaurantDto(
                table.getId(),
                table.getNumero(),
                table.getCapacite(),
                table.getEtat() == null ? Etat.LIBRE : table.getEtat()
        );
    }
}
