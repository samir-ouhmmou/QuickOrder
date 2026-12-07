package QuickOrder.Restauration.Services.Admin;

import QuickOrder.Restauration.Dto.Client.ClientDetailDTO;
import QuickOrder.Restauration.Dto.Client.ClientResponseDTO;

import java.util.List;

public interface AdminClientService {
    List<ClientResponseDTO> getAllClients();
    ClientDetailDTO getClientById(Long id);
    List<ClientResponseDTO> rechercherClient(String keyword);
}
