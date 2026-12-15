package QuickOrder.Restauration.Controller.Gerant;

import QuickOrder.Restauration.Dto.GerantPaiementDto;
import QuickOrder.Restauration.Services.Gerant.GerantPaiementService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/gerant/paiements")
public class GerantPaiementController {
    private final GerantPaiementService gerantPaiementService;

    public GerantPaiementController(GerantPaiementService gerantPaiementService) {
        this.gerantPaiementService = gerantPaiementService;
    }

    @GetMapping
    public List<GerantPaiementDto> getPaiements() {
        return gerantPaiementService.getPaiements();
    }

    @GetMapping("/valides")
    public List<GerantPaiementDto> getPaiementsValides() {
        return gerantPaiementService.getPaiementsValides();
    }

    @GetMapping("/attente")
    public List<GerantPaiementDto> getPaiementsEnAttente() {
        return gerantPaiementService.getPaiementsEnAttente();
    }
}
