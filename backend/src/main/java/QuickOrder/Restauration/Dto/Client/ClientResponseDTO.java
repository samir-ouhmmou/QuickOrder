package QuickOrder.Restauration.Dto.Client;

public record ClientResponseDTO( Long id,
                                 String nom,
                                 String prenom,
                                 String email,
                                 Boolean actif,
                                 int pointAchat) {
}
