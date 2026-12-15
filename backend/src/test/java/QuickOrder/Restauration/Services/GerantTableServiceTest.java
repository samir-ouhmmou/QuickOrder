package QuickOrder.Restauration.Services;

import QuickOrder.Restauration.Dto.TableRestaurantDto;
import QuickOrder.Restauration.Dto.CreateTableRequest;
import QuickOrder.Restauration.Exceptions.RousourceNNotFound;
import QuickOrder.Restauration.Model.Etat;
import QuickOrder.Restauration.Model.TableRestaurant;
import QuickOrder.Restauration.Repository.TableRestaurantRepo;
import QuickOrder.Restauration.Services.Gerant.GerantTableServiceImpl;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GerantTableServiceTest {
    @Mock
    private TableRestaurantRepo tableRestaurantRepo;

    @InjectMocks
    private GerantTableServiceImpl gerantTableService;

    @Test
    void getTablesReturnsTablesSortedByNumber() {
        TableRestaurant tableTen = table(10L, 10, 6, Etat.RESERVEE);
        TableRestaurant tableTwo = table(2L, 2, 2, Etat.LIBRE);
        when(tableRestaurantRepo.findAll()).thenReturn(List.of(tableTen, tableTwo));

        List<TableRestaurantDto> result = gerantTableService.getTables();

        assertEquals(2, result.size());
        assertEquals(2, result.get(0).numero());
        assertEquals(10, result.get(1).numero());
    }

    @Test
    void updateEtatChangesAndReturnsTable() {
        TableRestaurant table = table(5L, 5, 4, Etat.LIBRE);
        when(tableRestaurantRepo.findById(5L)).thenReturn(Optional.of(table));
        when(tableRestaurantRepo.save(table)).thenReturn(table);

        TableRestaurantDto result = gerantTableService.updateEtat(5L, Etat.OCCUPEE);

        assertEquals(Etat.OCCUPEE, result.etat());
        verify(tableRestaurantRepo).save(table);
    }

    @Test
    void updateEtatRejectsUnknownTable() {
        when(tableRestaurantRepo.findById(404L)).thenReturn(Optional.empty());

        assertThrows(RousourceNNotFound.class,
                () -> gerantTableService.updateEtat(404L, Etat.LIBRE));
    }

    @Test
    void createTableStartsAsFreeAndPersists() {
        when(tableRestaurantRepo.existsByNumero(11)).thenReturn(false);
        when(tableRestaurantRepo.save(org.mockito.ArgumentMatchers.any(TableRestaurant.class)))
                .thenAnswer(invocation -> {
                    TableRestaurant saved = invocation.getArgument(0);
                    saved.setId(11L);
                    return saved;
                });

        TableRestaurantDto result = gerantTableService.createTable(new CreateTableRequest(11, 4));

        assertEquals(11, result.numero());
        assertEquals(4, result.capacite());
        assertEquals(Etat.LIBRE, result.etat());
    }

    @Test
    void createTableRejectsDuplicateNumber() {
        when(tableRestaurantRepo.existsByNumero(1)).thenReturn(true);

        assertThrows(IllegalArgumentException.class,
                () -> gerantTableService.createTable(new CreateTableRequest(1, 4)));
        verify(tableRestaurantRepo, never()).save(org.mockito.ArgumentMatchers.any(TableRestaurant.class));
    }

    private TableRestaurant table(Long id, int numero, int capacite, Etat etat) {
        TableRestaurant table = new TableRestaurant();
        table.setId(id);
        table.setNumero(numero);
        table.setCapacite(capacite);
        table.setEtat(etat);
        return table;
    }
}
