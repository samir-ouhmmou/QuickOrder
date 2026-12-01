package QuickOrder.Restauration.Services.Admin;

import QuickOrder.Restauration.Dto.Admin.CommandeRecenteDTO;
import QuickOrder.Restauration.Dto.Admin.DashboardStatsDTO;
import QuickOrder.Restauration.Dto.Admin.EvolutionCommandesDTO;
import QuickOrder.Restauration.Dto.Admin.PlatPopulaireDTO;

import java.util.List;

public interface AdminDashboardServiceInter {

    DashboardStatsDTO getDashboardStats();

    List<CommandeRecenteDTO> getCommandesRecentes();

    List<PlatPopulaireDTO> getPlatsPopulaires();

    List<EvolutionCommandesDTO> getEvolutionCommandes(int jours);
}
