package QuickOrder.Restauration.Controller.Admin;

import QuickOrder.Restauration.Dto.Admin.PersonnelRequestDTO;
import QuickOrder.Restauration.Dto.Admin.PersonnelResponseDTO;
import QuickOrder.Restauration.Dto.PageResponseDto;
import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Services.Admin.AdminUtilisateurService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/utilisateurs")
@RequiredArgsConstructor
public class AdminUtilisateurController {

    private final AdminUtilisateurService adminUtilisateurService;

    @GetMapping
    public ResponseEntity<List<PersonnelResponseDTO>> getAllPersonnel() {
        return ResponseEntity.ok(adminUtilisateurService.getAllPersonnel());
    }

    @GetMapping("/page")
    public ResponseEntity<PageResponseDto<PersonnelResponseDTO>> getPersonnelPage(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Role role
    ) {
        return ResponseEntity.ok(adminUtilisateurService.getPersonnelPage(page, size, keyword, role));
    }

    @GetMapping("/{id}")
    public ResponseEntity<PersonnelResponseDTO> getPersonnelById(@PathVariable Long id) {
        return ResponseEntity.ok(adminUtilisateurService.getPersonnelById(id));
    }

    @PostMapping
    public ResponseEntity<PersonnelResponseDTO> ajouterPersonnel(
            @Valid @RequestBody PersonnelRequestDTO request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(adminUtilisateurService.ajouterPersonnel(request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<PersonnelResponseDTO> modifierPersonnel(
            @PathVariable Long id,
            @Valid @RequestBody PersonnelRequestDTO request
    ) {
        return ResponseEntity.ok(adminUtilisateurService.modifierPersonnel(id, request));
    }

    @PatchMapping("/{id}/statut")
    public ResponseEntity<PersonnelResponseDTO> changerStatut(
            @PathVariable Long id,
            @RequestParam Boolean actif
    ) {
        return ResponseEntity.ok(adminUtilisateurService.changerStatut(id, actif));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimerPersonnel(@PathVariable Long id) {
        adminUtilisateurService.supprimerPersonnel(id);
        return ResponseEntity.noContent().build();
    }
}
