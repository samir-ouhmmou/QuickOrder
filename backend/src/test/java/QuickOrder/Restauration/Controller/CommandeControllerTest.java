package QuickOrder.Restauration.Controller;

import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Commande;
import QuickOrder.Restauration.Model.EtatCommande;
import QuickOrder.Restauration.Model.ModeCommande;
import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Repository.UtilisateurRepo;
import QuickOrder.Restauration.Services.CommandeService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.Authentication;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CommandeControllerTest {
    @Mock
    private CommandeService commandeService;

    @Mock
    private UtilisateurRepo utilisateurRepo;

    @Mock
    private Authentication authentication;

    private CommandeController controller;

    @BeforeEach
    void setUp() {
        controller = new CommandeController(commandeService, utilisateurRepo);
    }

    @Test
    void returnsOnlyTheAuthenticatedClientsOrderHistory() {
        Client client = new Client();
        client.setId(5L);
        client.setRole(Role.CLIENT);
        when(authentication.isAuthenticated()).thenReturn(true);
        when(authentication.getName()).thenReturn("client@example.com");
        when(utilisateurRepo.findByEmail("client@example.com")).thenReturn(Optional.of(client));

        Commande commande = new Commande();
        commande.setId(18L);
        commande.setDateCreation(LocalDateTime.parse("2026-12-01T10:30:00"));
        commande.setEtat(EtatCommande.EN_PREPARATION);
        commande.setModeCommande(ModeCommande.A_EMPORTER);
        commande.setMontantTotal(new BigDecimal("84.00"));
        when(commandeService.consulterCommandesParUtilisateur(5L)).thenReturn(List.of(commande));

        var response = controller.consulterHistorique(authentication);

        assertEquals(200, response.getStatusCode().value());
        assertEquals(1, response.getBody().size());
        assertEquals(18L, response.getBody().get(0).id());
        assertEquals(EtatCommande.EN_PREPARATION, response.getBody().get(0).etat());
        assertEquals(ModeCommande.A_EMPORTER, response.getBody().get(0).modeCommande());
        verify(commandeService).consulterCommandesParUtilisateur(5L);
    }
}
