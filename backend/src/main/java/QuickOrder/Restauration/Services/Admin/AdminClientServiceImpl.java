package QuickOrder.Restauration.Services.Admin;

import QuickOrder.Restauration.Dto.Client.ClientDetailDTO;
import QuickOrder.Restauration.Dto.Client.ClientResponseDTO;
import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Repository.ClientRepo;
import lombok.AllArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
@Service
@AllArgsConstructor
@Transactional(readOnly = true)
public class AdminClientServiceImpl implements AdminClientService {
    private final ClientRepo clientRepo;
    @Override
    public List<ClientResponseDTO> getAllClients() {
        return clientRepo.findByRole(Role.CLIENT)
                .stream()
                .map(this::convertirEnDTO)
                .toList();
    }

    @Override
    public ClientDetailDTO getClientById(Long id) {
        Client client= clientRepo.findById(id).filter(c->c.getRole()==Role.CLIENT).orElseThrow(()->new RuntimeException("Client introuvable"));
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
        if(keyword.isBlank()||keyword==null){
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
