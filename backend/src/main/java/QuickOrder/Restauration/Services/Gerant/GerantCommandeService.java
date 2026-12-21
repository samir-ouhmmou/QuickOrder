package QuickOrder.Restauration.Services.Gerant;

import QuickOrder.Restauration.Dto.Gerant.GerantCommandeDTO;
import QuickOrder.Restauration.Dto.PageResponseDto;
import QuickOrder.Restauration.Model.EtatCommande;

import java.util.List;

public interface GerantCommandeService {

    List<GerantCommandeDTO> getAllCommandes();

    PageResponseDto<GerantCommandeDTO> getCommandesPage(int page, int size, EtatCommande etat, String keyword);

    GerantCommandeDTO getCommandeById(Long id);

    GerantCommandeDTO confirmerCommande(Long id);

    GerantCommandeDTO annulerCommande(Long id);

    GerantCommandeDTO changerStatut(Long id, EtatCommande nouveauStatut);
}
