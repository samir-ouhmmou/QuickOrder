package QuickOrder.Restauration.Services;

import QuickOrder.Restauration.Model.Commande;
import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.LigneCommande;
import QuickOrder.Restauration.Model.ModeCommande;
import QuickOrder.Restauration.Model.Plat;
import QuickOrder.Restauration.Repository.ClientRepo;
import QuickOrder.Restauration.Repository.CommandeRepo;
import QuickOrder.Restauration.Repository.PLatRepo;
import QuickOrder.Restauration.Repository.TableRestaurantRepo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class CommandeServiceImplTest {
    @Mock
    private CommandeRepo commandeRepo;

    @Mock
    private ClientRepo clientRepo;

    @Mock
    private PLatRepo pLatRepo;

    @Mock
    private TableRestaurantRepo tableRestaurantRepo;

    @Mock
    private LigneCommandeService ligneCommandeService;

    private CommandeServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new CommandeServiceImpl(
                commandeRepo,
                clientRepo,
                pLatRepo,
                tableRestaurantRepo,
                ligneCommandeService
        );
    }

    @Test
    void rejectsCommandsWithoutAnOrderMode() {
        Commande commande = new Commande();
        commande.setLigneCommandes(List.of(new LigneCommande()));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.creerCommande(commande)
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(commandeRepo, clientRepo, pLatRepo, tableRestaurantRepo, ligneCommandeService);
    }

    @Test
    void rejectsEmptyOrdersBeforeSaving() {
        Commande commande = new Commande();
        commande.setModeCommande(ModeCommande.A_EMPORTER);
        commande.setLigneCommandes(List.of());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.creerCommande(commande)
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(commandeRepo, clientRepo, pLatRepo, tableRestaurantRepo, ligneCommandeService);
    }

    @Test
    void requiresATableForDineInOrders() {
        Commande commande = new Commande();
        commande.setModeCommande(ModeCommande.SUR_PLACE);
        commande.setLigneCommandes(List.of(new LigneCommande()));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.creerCommande(commande)
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(commandeRepo, clientRepo, pLatRepo, tableRestaurantRepo, ligneCommandeService);
    }

    @Test
    void rejectsTablesForTakeawayOrders() {
        Commande commande = new Commande();
        commande.setModeCommande(ModeCommande.A_EMPORTER);
        commande.setLigneCommandes(List.of(new LigneCommande()));
        commande.setTableRestaurant(new QuickOrder.Restauration.Model.TableRestaurant());

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.creerCommande(commande)
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(commandeRepo, clientRepo, pLatRepo, tableRestaurantRepo, ligneCommandeService);
    }

    @Test
    void requiresAnAddressForHomeDelivery() {
        Commande commande = new Commande();
        commande.setModeCommande(ModeCommande.A_DOMICILE);
        commande.setLigneCommandes(List.of(new LigneCommande()));

        ResponseStatusException exception = assertThrows(
                ResponseStatusException.class,
                () -> service.creerCommande(commande)
        );

        assertEquals(HttpStatus.BAD_REQUEST, exception.getStatusCode());
        verifyNoInteractions(commandeRepo, clientRepo, pLatRepo, tableRestaurantRepo, ligneCommandeService);
    }

    @Test
    @SuppressWarnings("unchecked")
    void redeemsTenPointsForOneServerPricedFreeDishOnDelivery() {
        Client client = new Client();
        client.setId(8L);
        client.setPoint_achat(10);
        Plat platOffert = new Plat();
        platOffert.setId(12L);
        platOffert.setDisponible(true);
        platOffert.setPrix(new java.math.BigDecimal("35.00"));
        Commande commande = new Commande();
        commande.setClient(client);
        commande.setModeCommande(ModeCommande.A_DOMICILE);
        commande.setAdresseLivraison("  10 rue Atlas  ");
        commande.setPlatOffertId(12L);
        commande.setLigneCommandes(List.of(new LigneCommande()));
        when(clientRepo.findById(8L)).thenReturn(Optional.of(client));
        when(clientRepo.findByIdForUpdate(8L)).thenReturn(Optional.of(client));
        when(pLatRepo.findById(12L)).thenReturn(Optional.of(platOffert));
        when(commandeRepo.save(commande)).thenAnswer(invocation -> {
            commande.setId(5L);
            return commande;
        });
        when(ligneCommandeService.ajouterPlatsACommande(
                org.mockito.ArgumentMatchers.eq(5L),
                org.mockito.ArgumentMatchers.anyList()
        )).thenReturn(commande);

        service.creerCommande(commande);

        assertEquals(0, client.getPoint_achat());
        assertEquals(10, commande.getPointsFideliteUtilises());
        assertEquals("10 rue Atlas", commande.getAdresseLivraison());
        org.mockito.ArgumentCaptor<List<LigneCommande>> captor =
                org.mockito.ArgumentCaptor.forClass(List.class);
        org.mockito.Mockito.verify(ligneCommandeService)
                .ajouterPlatsACommande(org.mockito.ArgumentMatchers.any(), captor.capture());
        assertEquals(2, captor.getValue().size());
        assertEquals(Boolean.FALSE, captor.getValue().get(0).getGratuite());
        assertEquals(Boolean.TRUE, captor.getValue().get(1).getGratuite());
    }

    @Test
    void returnsExistingOrderWhenIdempotencyKeyAlreadyExists() {
        Client client = new Client();
        client.setId(8L);
        Commande existing = new Commande();
        existing.setId(77L);
        existing.setClient(client);
        existing.setIdempotencyKey("cmd-abc-123");

        Commande incoming = new Commande();
        incoming.setClient(client);
        incoming.setModeCommande(ModeCommande.A_EMPORTER);
        incoming.setLigneCommandes(List.of(new LigneCommande()));

        when(commandeRepo.findByIdempotencyKeyAndClient_Id("cmd-abc-123", 8L))
                .thenReturn(Optional.of(existing));

        Commande result = service.creerCommande(incoming, "cmd-abc-123");

        assertEquals(77L, result.getId());
        org.mockito.Mockito.verify(commandeRepo, org.mockito.Mockito.never()).save(org.mockito.ArgumentMatchers.any());
        verifyNoInteractions(ligneCommandeService);
    }
}
