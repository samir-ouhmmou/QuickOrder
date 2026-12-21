package QuickOrder.Restauration.Services.Admin;

import QuickOrder.Restauration.Dto.Client.ClientDetailDTO;
import QuickOrder.Restauration.Dto.Client.ClientResponseDTO;
import QuickOrder.Restauration.Dto.PageResponseDto;
import QuickOrder.Restauration.Exceptions.RousourceNNotFound;
import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Repository.ClientRepo;
import lombok.AllArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
@Service
@AllArgsConstructor
@Transactional(readOnly = true)
public class AdminClientServiceImpl implements AdminClientService {
    private static final int MAX_PAGE_SIZE = 100;

    private final ClientRepo clientRepo;
    @Override
    public List<ClientResponseDTO> getAllClients() {
        return clientRepo.findByRole(Role.CLIENT)
                .stream()
                .map(this::convertirEnDTO)
                .toList();
    }

    @Override
    public PageResponseDto<ClientResponseDTO> getClientsPage(int page, int size, String keyword, Boolean actif) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(Math.max(1, size), MAX_PAGE_SIZE);
        String safeKeyword = keyword == null ? "" : keyword.trim();

        Page<Client> clients = clientRepo.searchClientsPage(
                Role.CLIENT,
                actif,
                safeKeyword,
                PageRequest.of(safePage, safeSize, Sort.by(Sort.Order.asc("nom"), Sort.Order.asc("prenom")))
        );
        return PageResponseDto.from(clients, this::convertirEnDTO);
    }

    @Override
    public ClientDetailDTO getClientById(Long id) {
        Client client= clientRepo.findById(id)
                .filter(c->c.getRole()==Role.CLIENT)
                .orElseThrow(()->new RousourceNNotFound("Client introuvable"));
        return new ClientDetailDTO(client.getId(),
                client.getNom(),
                client.getPrenom(),
                client.getEmail(),
                client.getActif(),
                client.getPoint_achat(),
                client.getCommandes().size());
    }

    @Override
    public List<ClientResponseDTO> rechercherClient(String keyword) {
        if (keyword == null || keyword.isBlank()) {
            return getAllClients();
        }

        return clientRepo.rechercherClients(Role.CLIENT,keyword.trim())
                .stream()
                .map(this::convertirEnDTO)
                .toList();
    }
    private ClientResponseDTO convertirEnDTO(Client client) {

        return new ClientResponseDTO(
                client.getId(),
                client.getNom(),
                client.getPrenom(),
                client.getEmail(),
                client.getActif(),
                client.getPoint_achat()
        );
    }
}
