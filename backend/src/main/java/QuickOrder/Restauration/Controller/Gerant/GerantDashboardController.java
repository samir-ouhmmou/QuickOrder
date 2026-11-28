package QuickOrder.Restauration.Controller.Gerant;

import QuickOrder.Restauration.Dto.Gerant.GerantDashboardDTO;
import QuickOrder.Restauration.Services.Gerant.GerantDashboardService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/gerant/dashboard")
@RequiredArgsConstructor
public class GerantDashboardController {

    private final GerantDashboardService gerantDashboardService;

    @GetMapping
    public GerantDashboardDTO getDashboardStats() {
        return gerantDashboardService.getDashboardStats();
    }
}
