package QuickOrder.Restauration.Dto.Admin;

import QuickOrder.Restauration.Model.Role;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record PersonnelRequestDTO(
        @NotBlank(message = "Le nom est obligatoire.")
        @Size(max = 100, message = "Le nom est trop long.")
        String nom,

        @NotBlank(message = "Le prénom est obligatoire.")
        @Size(max = 100, message = "Le prénom est trop long.")
        String prenom,

        @NotBlank(message = "L'adresse email est obligatoire.")
        @Email(message = "L'adresse email est invalide.")
        @Size(max = 180, message = "L'adresse email est trop longue.")
        String email,

        @Size(max = 128, message = "Le mot de passe est trop long.")
        String motDePasse,

        @NotNull(message = "Le rôle est obligatoire.")
        Role role
) {
}
