package QuickOrder.Restauration.Controller.Admin;

import QuickOrder.Restauration.Dto.Client.ClientDetailDTO;
import QuickOrder.Restauration.Dto.Client.ClientResponseDTO;
import QuickOrder.Restauration.Dto.PageResponseDto;
import QuickOrder.Restauration.Services.Admin.AdminClientServiceImpl;
import lombok.AllArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/clients")
@AllArgsConstructor
public class AdminClientController {
    private final AdminClientServiceImpl adminClientService;
    @GetMapping
    public ResponseEntity<List<ClientResponseDTO>> getAllClients(){
        List<ClientResponseDTO> clients=adminClientService.getAllClients();
        return ResponseEntity.ok(clients);

    }

    @GetMapping("/page")
    public ResponseEntity<PageResponseDto<ClientResponseDTO>> getClientsPage(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Boolean actif
    ) {
        return ResponseEntity.ok(adminClientService.getClientsPage(page, size, keyword, actif));
    }
    @GetMapping("/{id}")
    public ResponseEntity<ClientDetailDTO> getClientById(@PathVariable Long id){
        ClientDetailDTO clientDetailDTO=adminClientService.getClientById(id);
        return ResponseEntity.ok(clientDetailDTO);
    }
    @GetMapping("/search")
    public ResponseEntity<List<ClientResponseDTO>>  rechercherCleint(@RequestParam String keyword){
        List<ClientResponseDTO> clients =
                adminClientService.rechercherClient(keyword);

        return ResponseEntity.ok(clients);
    }
}
