package QuickOrder.Restauration.Services.Gerant;

import QuickOrder.Restauration.Dto.GerantPaiementDto;

import java.util.List;

public interface GerantPaiementService {
    List<GerantPaiementDto> getPaiements();

    List<GerantPaiementDto> getPaiementsValides();

    List<GerantPaiementDto> getPaiementsEnAttente();
}
