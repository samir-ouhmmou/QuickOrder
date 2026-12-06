package QuickOrder.Restauration.Controller;

import QuickOrder.Restauration.Dto.ModifierClientProfilDto;
import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Repository.UtilisateurRepo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UtilisateurControllerTest {
    @Mock
    private UtilisateurRepo utilisateurRepo;

    @Mock
    private Authentication authentication;

    private UtilisateurController controller;

    @BeforeEach
    void setUp() {
        controller = new UtilisateurController(utilisateurRepo);
    }

    @Test
    void updatesOnlyTheClientsNameAndFirstName() {
        Client client = new Client();
        client.setId(7L);
        client.setNom("Ancien");
        client.setPrenom("Nom");
        client.setEmail("client@example.com");
        client.setMotDePass("hashed-password");
        client.setRole(Role.CLIENT);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("client@example.com");
        when(utilisateurRepo.findByEmail("client@example.com")).thenReturn(Optional.of(client));
        when(utilisateurRepo.save(client)).thenReturn(client);

        var response = controller.modifierProfil(
                authentication,
                new ModifierClientProfilDto("  Nouveau  ", "  Prénom  ")
        );

        assertEquals(200, response.getStatusCode().value());
        assertEquals("Nouveau", response.getBody().nom());
        assertEquals("Prénom", response.getBody().prenom());
        assertEquals("client@example.com", response.getBody().email());
        assertEquals("hashed-password", client.getMotDePass());
        assertEquals(Role.CLIENT, client.getRole());
    }
}
