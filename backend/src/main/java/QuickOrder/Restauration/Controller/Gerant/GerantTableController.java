package QuickOrder.Restauration.Controller.Gerant;

import QuickOrder.Restauration.Dto.TableRestaurantDto;
import QuickOrder.Restauration.Dto.CreateTableRequest;
import QuickOrder.Restauration.Model.Etat;
import QuickOrder.Restauration.Services.Gerant.GerantTableService;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/gerant/tables")
public class GerantTableController {
    private final GerantTableService gerantTableService;

    public GerantTableController(GerantTableService gerantTableService) {
        this.gerantTableService = gerantTableService;
    }

    @GetMapping
    public List<TableRestaurantDto> getTables() {
        return gerantTableService.getTables();
    }

    @PostMapping
    public TableRestaurantDto createTable(@Valid @RequestBody CreateTableRequest request) {
        return gerantTableService.createTable(request);
    }

    @PatchMapping("/{id}/etat")
    public TableRestaurantDto updateEtat(@PathVariable Long id, @RequestParam Etat etat) {
        return gerantTableService.updateEtat(id, etat);
    }
}
