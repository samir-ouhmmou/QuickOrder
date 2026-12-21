package QuickOrder.Restauration.Services.Admin;

import QuickOrder.Restauration.Dto.Client.ClientDetailDTO;
import QuickOrder.Restauration.Dto.Client.ClientResponseDTO;
import QuickOrder.Restauration.Dto.PageResponseDto;

import java.util.List;

public interface AdminClientService {
    List<ClientResponseDTO> getAllClients();
    PageResponseDto<ClientResponseDTO> getClientsPage(int page, int size, String keyword, Boolean actif);
    ClientDetailDTO getClientById(Long id);
    List<ClientResponseDTO> rechercherClient(String keyword);
}
