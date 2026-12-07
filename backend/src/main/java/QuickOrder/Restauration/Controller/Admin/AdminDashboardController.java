package QuickOrder.Restauration.Controller.Admin;

import QuickOrder.Restauration.Dto.Admin.*;
import QuickOrder.Restauration.Services.Admin.AdminDashboardServiceInter;
import lombok.AllArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/dashboard")
@AllArgsConstructor
public class AdminDashboardController {

    private final AdminDashboardServiceInter adminDashboardServiceInter;

    @GetMapping("/stats")
    public DashboardStatsDTO getDashboardStats() {
        return adminDashboardServiceInter.getDashboardStats();
    }

    @GetMapping("/commandes-recentes")
    public List<CommandeRecenteDTO> getCommandesRecentes() {
        return adminDashboardServiceInter.getCommandesRecentes();
    }

    @GetMapping("/plats-populaires")
    public List<PlatPopulaireDTO> getPlatsPopulaires() {
        return adminDashboardServiceInter.getPlatsPopulaires();
    }

    @GetMapping("/evolution-commandes")
    public List<EvolutionCommandesDTO> getEvolutionCommandes(
            @RequestParam(defaultValue = "30") int jours) {

        return adminDashboardServiceInter.getEvolutionCommandes(jours);
    }
}