package QuickOrder.Restauration.Services;

import QuickOrder.Restauration.Model.Commande;
import QuickOrder.Restauration.Model.LigneCommande;
import QuickOrder.Restauration.Model.ModeCommande;
import QuickOrder.Restauration.Repository.ClientRepo;
import QuickOrder.Restauration.Repository.CommandeRepo;
import QuickOrder.Restauration.Repository.TableRestaurantRepo;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.verifyNoInteractions;

@ExtendWith(MockitoExtension.class)
class CommandeServiceImplTest {
    @Mock
    private CommandeRepo commandeRepo;

    @Mock
    private ClientRepo clientRepo;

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
        verifyNoInteractions(commandeRepo, clientRepo, tableRestaurantRepo, ligneCommandeService);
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
        verifyNoInteractions(commandeRepo, clientRepo, tableRestaurantRepo, ligneCommandeService);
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
        verifyNoInteractions(commandeRepo, clientRepo, tableRestaurantRepo, ligneCommandeService);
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
        verifyNoInteractions(commandeRepo, clientRepo, tableRestaurantRepo, ligneCommandeService);
    }
}
