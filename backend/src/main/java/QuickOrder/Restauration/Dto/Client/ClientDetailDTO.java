package QuickOrder.Restauration.Dto.Client;

public record ClientDetailDTO(  Long id,
                                String nom,
                                String prenom,
                                String email,
                                Boolean actif,
                                int pointAchat,
                                long nombreCommandes) {
}
