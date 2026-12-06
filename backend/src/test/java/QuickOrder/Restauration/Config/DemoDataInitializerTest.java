package QuickOrder.Restauration.Config;

import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Etat;
import QuickOrder.Restauration.Model.TableRestaurant;
import QuickOrder.Restauration.Model.Utilisateur;
import QuickOrder.Restauration.Repository.ClientRepo;
import QuickOrder.Restauration.Repository.TableRestaurantRepo;
import QuickOrder.Restauration.Repository.UtilisateurRepo;
import org.junit.jupiter.api.Test;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class DemoDataInitializerTest {
    @Test
    void createsTenHashedTestClientsAndFifteenTablesOnlyOnce() throws Exception {
        PasswordEncoder passwordEncoder = mock(PasswordEncoder.class);
        UtilisateurRepo utilisateurRepo = mock(UtilisateurRepo.class);
        ClientRepo clientRepo = mock(ClientRepo.class);
        TableRestaurantRepo tableRepo = mock(TableRestaurantRepo.class);
        List<Client> clients = new ArrayList<>();
        List<TableRestaurant> tables = new ArrayList<>();

        when(passwordEncoder.encode("prenom@123")).thenReturn("$2a$test-hash");
        when(utilisateurRepo.findByEmail(anyString())).thenAnswer(invocation -> {
            String email = invocation.getArgument(0);
            return clients.stream()
                    .filter(client -> email.equals(client.getEmail()))
                    .map(client -> (Utilisateur) client)
                    .findFirst();
        });
        when(clientRepo.save(any(Client.class))).thenAnswer(invocation -> {
            Client client = invocation.getArgument(0);
            clients.add(client);
            return client;
        });
        when(tableRepo.findAll()).thenAnswer(invocation -> new ArrayList<>(tables));
        when(tableRepo.save(any(TableRestaurant.class))).thenAnswer(invocation -> {
            TableRestaurant table = invocation.getArgument(0);
            tables.add(table);
            return table;
        });

        CommandLineRunner initializer = new DemoDataInitializer()
                .initializeDemoData(passwordEncoder, utilisateurRepo, clientRepo, tableRepo);
        initializer.run();
        initializer.run();

        assertEquals(10, clients.size());
        assertEquals(15, tables.size());
        assertEquals(10, tables.stream().filter(table -> table.getCapacite() == 2).count());
        assertEquals(5, tables.stream().filter(table -> table.getCapacite() == 6).count());
        assertEquals(15, tables.stream().filter(table -> table.getEtat() == Etat.LIBRE).count());
        assertEquals(10, clients.stream().map(Client::getEmail).distinct().count());
        assertEquals(10, clients.stream().filter(client -> "$2a$test-hash".equals(client.getMotDePass())).count());
        assertNotEquals("prenom@123", clients.get(0).getMotDePass());
    }
}
