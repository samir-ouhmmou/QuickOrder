package QuickOrder.Restauration.Controller.Gerant;

import QuickOrder.Restauration.Dto.Gerant.GerantCommandeDTO;
import QuickOrder.Restauration.Dto.PageResponseDto;
import QuickOrder.Restauration.Model.EtatCommande;
import QuickOrder.Restauration.Services.Gerant.GerantCommandeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/gerant/commandes")
@RequiredArgsConstructor
public class GerantCommandeController {

    private final GerantCommandeService gerantCommandeService;

    @GetMapping
    public ResponseEntity<List<GerantCommandeDTO>> getAllCommandes() {
        return ResponseEntity.ok(gerantCommandeService.getAllCommandes());
    }

    @GetMapping("/page")
    public ResponseEntity<PageResponseDto<GerantCommandeDTO>> getCommandesPage(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) EtatCommande etat,
            @RequestParam(required = false) String keyword
    ) {
        return ResponseEntity.ok(gerantCommandeService.getCommandesPage(page, size, etat, keyword));
    }

    @GetMapping("/{id}")
    public ResponseEntity<GerantCommandeDTO> getCommandeById(@PathVariable Long id) {
        return ResponseEntity.ok(gerantCommandeService.getCommandeById(id));
    }

    @PatchMapping("/{id}/confirmer")
    public ResponseEntity<GerantCommandeDTO> confirmerCommande(@PathVariable Long id) {
        return ResponseEntity.ok(gerantCommandeService.confirmerCommande(id));
    }

    @PatchMapping("/{id}/annuler")
    public ResponseEntity<GerantCommandeDTO> annulerCommande(@PathVariable Long id) {
        return ResponseEntity.ok(gerantCommandeService.annulerCommande(id));
    }

    @PatchMapping("/{id}/statut")
    public ResponseEntity<GerantCommandeDTO> changerStatut(
            @PathVariable Long id,
            @RequestBody Map<String, String> body) {
        EtatCommande nouveauStatut = EtatCommande.valueOf(body.get("statut"));
        return ResponseEntity.ok(gerantCommandeService.changerStatut(id, nouveauStatut));
    }
}
