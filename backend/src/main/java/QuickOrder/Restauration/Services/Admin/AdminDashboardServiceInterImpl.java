package QuickOrder.Restauration.Services.Admin;

import QuickOrder.Restauration.Dto.Admin.*;
import QuickOrder.Restauration.Model.Commande;
import QuickOrder.Restauration.Model.EtatCommande;
import QuickOrder.Restauration.Repository.ClientRepo;
import QuickOrder.Restauration.Repository.CommandeRepo;
import QuickOrder.Restauration.Repository.PLatRepo;

import lombok.AllArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Service
@AllArgsConstructor
public class AdminDashboardServiceInterImpl implements AdminDashboardServiceInter {

    private final CommandeRepo commandeRepo;
    private final ClientRepo clientRepo;
    private final PLatRepo pLatRepo;

    // 1. Statistiques générales
    @Override
    public DashboardStatsDTO getDashboardStats() {

        long totalCommandes = commandeRepo.count();

        long commandesEnAttente =
                commandeRepo.countByEtat(EtatCommande.EN_ATTENTE);

        long totalClients = clientRepo.count();

        long totalPlats = pLatRepo.count();

        BigDecimal chiffreAffaires =
                commandeRepo.calculerChiffreAffaires(EtatCommande.PAYEE);

        return new DashboardStatsDTO(
                totalCommandes,
                commandesEnAttente,
                totalClients,
                totalPlats,
                chiffreAffaires
        );
    }

    // 2. Dernières commandes
    @Override
    public List<CommandeRecenteDTO> getCommandesRecentes() {

        return commandeRepo.findCommandesRecentes(
                PageRequest.of(0, 5)
        );
    }

    // 3. Plats populaires
    @Override
    public List<PlatPopulaireDTO> getPlatsPopulaires() {

        return commandeRepo.findPlatsPopulaires(
                PageRequest.of(0, 5)
        );
    }

    // 4. Évolution des commandes
    @Override
    public List<EvolutionCommandesDTO> getEvolutionCommandes(int jours) {

        if (jours < 1 || jours > 365) {
            throw new IllegalArgumentException(
                    "Le nombre de jours doit être compris entre 1 et 365"
            );
        }

        LocalDate aujourdHui = LocalDate.now();

        LocalDate debut = aujourdHui.minusDays(jours - 1);

        LocalDateTime debutPeriode = debut.atStartOfDay();

        LocalDateTime finPeriode = aujourdHui.plusDays(1).atStartOfDay();

        List<Commande> commandes =
                commandeRepo.findByDateCreationGreaterThanEqualAndDateCreationLessThan(
                        debutPeriode,
                        finPeriode
                );

        // Regrouper les commandes par jour
        Map<LocalDate, Long> commandesParJour =
                commandes.stream()
                        .collect(Collectors.groupingBy(
                                c -> c.getDateCreation().toLocalDate(),
                                Collectors.counting()
                        ));

        // Générer les résultats, y compris les jours sans commande
        return java.util.stream.IntStream.range(0, jours)
                .mapToObj(i -> {
                    LocalDate date = debut.plusDays(i);

                    return new EvolutionCommandesDTO(
                            date,
                            commandesParJour.getOrDefault(date, 0L)
                    );
                })
                .toList();
    }
}