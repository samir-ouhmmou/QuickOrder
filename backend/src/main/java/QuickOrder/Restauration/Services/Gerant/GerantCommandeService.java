package QuickOrder.Restauration.Services.Gerant;

import QuickOrder.Restauration.Dto.Gerant.GerantCommandeDTO;
import QuickOrder.Restauration.Model.EtatCommande;

import java.util.List;

public interface GerantCommandeService {

    List<GerantCommandeDTO> getAllCommandes();

    GerantCommandeDTO getCommandeById(Long id);

    GerantCommandeDTO confirmerCommande(Long id);

    GerantCommandeDTO annulerCommande(Long id);

    GerantCommandeDTO changerStatut(Long id, EtatCommande nouveauStatut);
}
