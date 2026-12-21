package QuickOrder.Restauration.Services.Admin;

import QuickOrder.Restauration.Dto.Client.ClientResponseDTO;
import QuickOrder.Restauration.Dto.PageResponseDto;
import QuickOrder.Restauration.Exceptions.RousourceNNotFound;
import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Repository.ClientRepo;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminClientServiceImplTest {

    @Mock
    private ClientRepo clientRepo;

    @InjectMocks
    private AdminClientServiceImpl service;

    @Test
    void returnsPaginatedClientsFilteredByStatusAndKeyword() {
        Client client = new Client();
        client.setId(3L);
        client.setNom("El Amrani");
        client.setPrenom("Amine");
        client.setEmail("amine@quickorder.test");
        client.setRole(Role.CLIENT);
        client.setActif(true);
        client.setPoint_achat(7);
        when(clientRepo.searchClientsPage(eq(Role.CLIENT), eq(Boolean.TRUE), eq("amine"), any(PageRequest.class)))
                .thenReturn(new PageImpl<>(List.of(client)));

        PageResponseDto<ClientResponseDTO> page = service.getClientsPage(0, 10, " amine ", Boolean.TRUE);

        assertEquals(1, page.totalElements());
        assertEquals("Amine", page.content().get(0).prenom());
        assertEquals(7, page.content().get(0).pointAchat());
    }

    @Test
    void handlesNullKeywordInSearchSafely() {
        when(clientRepo.findByRole(Role.CLIENT)).thenReturn(List.of());

        assertEquals(0, service.rechercherClient(null).size());
    }

    @Test
    void throwsNotFoundForMissingClient() {
        when(clientRepo.findById(99L)).thenReturn(Optional.empty());

        assertThrows(RousourceNNotFound.class, () -> service.getClientById(99L));
    }
}
