package QuickOrder.Restauration.Dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Inscription publique : crée toujours un compte CLIENT (le rôle n'est jamais lu dans la requête). */
public record InscriptionRequestDto(
        @NotBlank(message = "Le prénom est obligatoire.")
        @Size(max = 100, message = "Le prénom est trop long.")
        String prenom,

        @NotBlank(message = "Le nom est obligatoire.")
        @Size(max = 100, message = "Le nom est trop long.")
        String nom,

        @NotBlank(message = "L'email est obligatoire.")
        @Email(message = "Le format de l'email est invalide.")
        @Size(max = 255, message = "L'email est trop long.")
        String email,

        // 72 : au-delà, BCrypt ignore les caractères suivants.
        @NotBlank(message = "Le mot de passe est obligatoire.")
        @Size(min = 8, max = 72, message = "Le mot de passe doit contenir entre 8 et 72 caractères.")
        String motDePasse
) {
}
