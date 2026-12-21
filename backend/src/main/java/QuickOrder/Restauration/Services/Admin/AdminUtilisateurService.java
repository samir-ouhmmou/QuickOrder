package QuickOrder.Restauration.Services.Admin;

import QuickOrder.Restauration.Dto.Admin.PersonnelRequestDTO;
import QuickOrder.Restauration.Dto.Admin.PersonnelResponseDTO;
import QuickOrder.Restauration.Dto.PageResponseDto;
import QuickOrder.Restauration.Model.Role;

import java.util.List;

public interface AdminUtilisateurService {
    List<PersonnelResponseDTO> getAllPersonnel();

    PageResponseDto<PersonnelResponseDTO> getPersonnelPage(int page, int size, String keyword, Role role);

    PersonnelResponseDTO getPersonnelById(Long id);

    PersonnelResponseDTO ajouterPersonnel(PersonnelRequestDTO request);

    PersonnelResponseDTO modifierPersonnel(Long id, PersonnelRequestDTO request);

    PersonnelResponseDTO changerStatut(Long id, Boolean actif);

    void supprimerPersonnel(Long id);
}
