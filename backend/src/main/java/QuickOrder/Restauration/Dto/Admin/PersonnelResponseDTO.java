package QuickOrder.Restauration.Dto.Admin;

import QuickOrder.Restauration.Model.Role;

public record PersonnelResponseDTO(
        Long id,
        String nom,
        String prenom,
        String email,
        Role role,
        Boolean actif
) {
}
