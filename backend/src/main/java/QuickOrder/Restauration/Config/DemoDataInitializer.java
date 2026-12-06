package QuickOrder.Restauration.Config;

import QuickOrder.Restauration.Model.Client;
import QuickOrder.Restauration.Model.Etat;
import QuickOrder.Restauration.Model.Role;
import QuickOrder.Restauration.Model.TableRestaurant;
import QuickOrder.Restauration.Model.Utilisateur;
import QuickOrder.Restauration.Repository.ClientRepo;
import QuickOrder.Restauration.Repository.TableRestaurantRepo;
import QuickOrder.Restauration.Repository.UtilisateurRepo;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Configuration
@Profile("dev")
public class DemoDataInitializer {
    private static final String DEMO_PASSWORD = "prenom@123";
    private static final List<ClientInitial> CLIENTS = List.of(
            new ClientInitial("Amine", "El Amrani", "amine.elamrani@quickorder.test"),
            new ClientInitial("Youssef", "Bennani", "youssef.bennani@quickorder.test"),
            new ClientInitial("Salma", "Alaoui", "salma.alaoui@quickorder.test"),
            new ClientInitial("Imane", "Berrada", "imane.berrada@quickorder.test"),
            new ClientInitial("Hamza", "Idrissi", "hamza.idrissi@quickorder.test"),
            new ClientInitial("Fatima", "Zahra", "fatima.zahra@quickorder.test"),
            new ClientInitial("Omar", "Mansouri", "omar.mansouri@quickorder.test"),
            new ClientInitial("Sara", "Chraibi", "sara.chraibi@quickorder.test"),
            new ClientInitial("Mehdi", "Lahlou", "mehdi.lahlou@quickorder.test"),
            new ClientInitial("Ghita", "Tazi", "ghita.tazi@quickorder.test")
    );

    private record ClientInitial(String prenom, String nom, String email) {}

    @Bean
    CommandLineRunner initializeDemoData(
            PasswordEncoder passwordEncoder,
            UtilisateurRepo utilisateurRepo,
            ClientRepo clientRepo,
            TableRestaurantRepo tableRestaurantRepo
    ) {
        return args -> {
            int clientsCreated = seedClients(passwordEncoder, utilisateurRepo, clientRepo);
            int tablesCreated = seedTables(tableRestaurantRepo);
            System.out.printf(
                    "Données de démonstration vérifiées : %d clients créés, %d tables créées.%n",
                    clientsCreated,
                    tablesCreated
            );
        };
    }

    private int seedClients(
            PasswordEncoder passwordEncoder,
            UtilisateurRepo utilisateurRepo,
            ClientRepo clientRepo
    ) {
        int created = 0;
        for (ClientInitial initial : CLIENTS) {
            String email = initial.email().toLowerCase(Locale.ROOT);
            var existing = utilisateurRepo.findByEmail(email);
            if (existing.isPresent()) {
                Utilisateur utilisateur = existing.get();
                if (!(utilisateur instanceof Client) || utilisateur.getRole() != Role.CLIENT) {
                    throw new IllegalStateException("L'adresse de démonstration est déjà utilisée : " + email);
                }
                continue;
            }

            Client client = new Client();
            client.setPrenom(initial.prenom());
            client.setNom(initial.nom());
            client.setEmail(email);
            client.setMotDePass(passwordEncoder.encode(DEMO_PASSWORD));
            client.setRole(Role.CLIENT);
            client.setActif(true);
            client.setPoint_achat(0);
            clientRepo.save(client);
            created++;
        }
        return created;
    }

    private int seedTables(TableRestaurantRepo tableRestaurantRepo) {
        Set<Integer> numerosExistants = new HashSet<>();
        tableRestaurantRepo.findAll().forEach(table -> numerosExistants.add(table.getNumero()));

        int created = 0;
        for (int numero = 1; numero <= 15; numero++) {
            if (!numerosExistants.add(numero)) {
                continue;
            }

            TableRestaurant table = new TableRestaurant();
            table.setNumero(numero);
            table.setCapacite(numero <= 10 ? 2 : 6);
            table.setEtat(Etat.LIBRE);
            tableRestaurantRepo.save(table);
            created++;
        }
        return created;
    }
}
